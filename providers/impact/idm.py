from collections import Counter
from typing import Optional

from django.db.models import Max, Min

from iaso.models import OrgUnit
from plugins.snt_malaria.models import ImpactProviderConfig, Intervention
from plugins.snt_malaria.models.idm_impact import IDMAdminInfo, IDMAgeGroup, IDMInterventionPackage, IDMModelOutput
from plugins.snt_malaria.providers.impact.base import (
    INCIDENCE_POPULATION_UNIT,
    PER_1000_PEOPLE,
    BulkMatchResult,
    DataIntegrityError,
    ImpactMetric,
    ImpactMetricWithConfidenceInterval,
    ImpactProvider,
    ImpactProviderMeta,
    ImpactRefOption,
    ImpactResult,
    InterventionMappingError,
    MatchResult,
    MatchWarnings,
    OrgUnitRef,
)
from plugins.snt_malaria.providers.impact.db import ensure_db_connection


# Baseline intervention_package ID (none = no intervention deployed)
IDM_NONE_PACKAGE_ID = 1

# Hard-coded coverage ID used when an intervention is deployed.
# 1 = "current" coverage. TODO: implement coverage selection.
IDM_DEPLOYED_COVERAGE_ID = 1

# Age group label matching the seed row in IDM's age_group table
IDM_UNDER5_LABEL = "under5"

# All intervention columns in model_output that need to be set when building filters.
IDM_ALL_INTERVENTION_COLUMNS = [
    "cm",
    "cm_subsidy",
    "smc",
    "itn_c",
    "itn_r",
    "irs",
    "vacc",
    "iptp",
    "lsm",
]


class IDMImpactProvider(ImpactProvider):
    """Impact data provider for IDM database.

    Connects to the IDM impact database via a dynamically registered
    database alias derived from the provider configuration.
    Matches org units to IDM admin_2_name values using ImpactOrgUnitMapping
    when available, falling back to org_unit.name otherwise.
    Uses intervention_package IDs to filter model_output rows by
    intervention deployment status.
    """

    meta = ImpactProviderMeta(
        provider_key=ImpactProviderConfig.ProviderKey.IDM,
        metric_annotations={
            "incidence": PER_1000_PEOPLE,
            "severe_incidence": PER_1000_PEOPLE,
        },
        countable_metrics=(ImpactMetric.NUMBER_CASES, ImpactMetric.NUMBER_SEVERE_CASES),
    )

    def __init__(self, config_id: int, config: dict, secret: str):
        super().__init__(config_id, config, secret)
        self._db_alias = ensure_db_connection(config_id, config, secret)
        self._cached_intervention_packages = None

    def _intervention_packages(self) -> dict[tuple[str, str], IDMInterventionPackage]:
        """Return IDMInterventionPackages keyed by (type, option), lazy-loading the cache on first call."""
        if self._cached_intervention_packages is None:
            self._cached_intervention_packages = {
                (pkg.type, pkg.option): pkg for pkg in IDMInterventionPackage.objects.using(self._db_alias).all()
            }
        return self._cached_intervention_packages

    def _resolve_intervention_package(self, type_value, option_value):
        """Look up an IDMInterventionPackage by (type, option)."""
        return self._intervention_packages().get((type_value, option_value))

    @property
    def supports_bulk(self) -> bool:
        return True

    @staticmethod
    def _incidence_to_count(
        incidence: ImpactMetricWithConfidenceInterval, population: float
    ) -> ImpactMetricWithConfidenceInterval:
        """Convert an incidence (per 1,000 people) to an absolute count.

        This is a temporary workaround. IDM should provide absolute counts
        directly so we don't carry the responsibility of potentially incorrect
        rate-to-count conversions.
        """
        if not population:
            return ImpactMetricWithConfidenceInterval()
        return incidence / (INCIDENCE_POPULATION_UNIT / population)

    @staticmethod
    def _rate_metric(row: dict, field: str) -> ImpactMetricWithConfidenceInterval:
        def to_float(value):
            return float(value) if value is not None else None

        return ImpactMetricWithConfidenceInterval(
            to_float(row[field]), to_float(row[f"{field}_lower"]), to_float(row[f"{field}_higher"])
        )

    def match_impact(self, org_unit, interventions, age_group, year_from=None, year_to=None):
        bulk = self.match_impact_bulk([org_unit], interventions, age_group, year_from, year_to)
        return MatchResult(
            results=bulk.results.get(org_unit.id, []),
            warnings=bulk.warnings,
        )

    def match_impact_bulk(
        self,
        org_units: list[OrgUnit],
        interventions: list[Intervention],
        age_group: str,
        year_from: Optional[int] = None,
        year_to: Optional[int] = None,
    ) -> BulkMatchResult:
        if not org_units:
            return BulkMatchResult()

        age_group_id = self._resolve_age_group_id(age_group)
        if age_group_id is None:
            return BulkMatchResult()

        filter_keys: set[str] = set()
        for intervention in interventions:
            filter_keys.update(self._map_intervention(intervention))

        reference_to_org_unit: dict[str, OrgUnit] = {self._impact_reference(ou): ou for ou in org_units}

        filters = {
            "admin_info_ref__admin_2_name__in": list(reference_to_org_unit.keys()),
            "age_group_ref_id": age_group_id,
        }
        if year_from:
            filters["year__gte"] = int(year_from)
        if year_to:
            filters["year__lte"] = int(year_to)

        filters.update(self._build_query_filters(filter_keys))

        # Use .values().distinct() to collapse exact duplicate rows (same
        # metric data, different IDs) at the DB level.
        metric_fields = [
            "admin_info_ref__admin_2_name",
            "year",
            "admin_info_ref__population",
            "admin_info_ref__population_u5",
            "clinical_incidence",
            "clinical_incidence_lower",
            "clinical_incidence_higher",
            "severe_incidence",
            "severe_incidence_lower",
            "severe_incidence_higher",
            "prevalence",
            "prevalence_lower",
            "prevalence_higher",
        ]
        impact_rows = (
            IDMModelOutput.objects.using(self._db_alias)
            .filter(**filters)
            .values(*metric_fields)
            .distinct()
            .order_by("admin_info_ref__admin_2_name", "year")
        )

        results: dict[int, list[ImpactResult]] = {}
        seen_years_by_ou: dict[int, set[int]] = {}
        matched_references: set[str] = set()

        for row in impact_rows:
            admin_name = row["admin_info_ref__admin_2_name"]
            org_unit = reference_to_org_unit.get(admin_name)
            if org_unit is None:
                continue

            matched_references.add(admin_name)
            ou_id = org_unit.id

            if ou_id not in seen_years_by_ou:
                seen_years_by_ou[ou_id] = set()
                results[ou_id] = []

            if row["year"] in seen_years_by_ou[ou_id]:
                raise DataIntegrityError(
                    f"IDM: conflicting rows for year {row['year']} "
                    f"(admin_2_name={admin_name!r}, age_group_id={age_group_id}). "
                    f"Expected identical metric data per year."
                )
            seen_years_by_ou[ou_id].add(row["year"])

            if age_group == IDM_UNDER5_LABEL:
                pop = row["admin_info_ref__population_u5"] or 0
            else:
                pop = row["admin_info_ref__population"] or 0

            incidence = self._rate_metric(row, "clinical_incidence")
            severe_incidence = self._rate_metric(row, "severe_incidence")
            results[ou_id].append(
                ImpactResult(
                    year=row["year"],
                    number_cases=self._incidence_to_count(incidence, pop),
                    number_severe_cases=self._incidence_to_count(severe_incidence, pop),
                    incidence=incidence,
                    severe_incidence=severe_incidence,
                    prevalence_rate=self._rate_metric(row, "prevalence"),
                    population=pop,
                    direct_deaths=ImpactMetricWithConfidenceInterval(),
                )
            )

        warnings = self._check_unmatched_org_units(reference_to_org_unit, matched_references)
        return BulkMatchResult(results=results, warnings=warnings)

    def get_year_range(self) -> tuple[Optional[int], Optional[int]]:
        result = IDMModelOutput.objects.using(self._db_alias).aggregate(
            min_year=Min("year"),
            max_year=Max("year"),
        )
        return result["min_year"], result["max_year"]

    def get_age_groups(self) -> list[str]:
        return list(IDMAgeGroup.objects.using(self._db_alias).values_list("option", flat=True).order_by("option"))

    def get_available_impact_refs(self) -> list[ImpactRefOption]:
        """Label each package with its description, adding the option where several packages share one."""
        packages = [
            pkg
            for pkg in self._intervention_packages().values()
            if pkg.id != IDM_NONE_PACKAGE_ID and pkg.type and pkg.option
        ]
        description_counts = Counter(pkg.description for pkg in packages if pkg.description)

        def label(pkg: IDMInterventionPackage) -> str:
            if not pkg.description:
                return f"{pkg.type}:{pkg.option}"
            if description_counts[pkg.description] > 1:
                return f"{pkg.description} ({pkg.option})"
            return pkg.description

        options = [ImpactRefOption(ref=f"{pkg.type}:{pkg.option}", label=label(pkg)) for pkg in packages]
        return sorted(options, key=lambda option: option.label.lower())

    def _check_unmatched_org_units(self, reference_to_org_unit, matched_references) -> MatchWarnings:
        """Classify unmatched org units into 'not found' vs 'unmatched interventions'.

        Only runs an extra query when some org units got no results.
        Returns MatchWarnings with the two categories populated.
        """
        warnings = MatchWarnings()
        unmatched = set(reference_to_org_unit.keys()) - matched_references
        if not unmatched:
            return warnings
        known = set(
            IDMAdminInfo.objects.using(self._db_alias)
            .filter(admin_2_name__in=unmatched)
            .values_list("admin_2_name", flat=True)
            .distinct()
        )
        not_found = unmatched - known
        known_but_unmatched = unmatched & known
        warnings.org_units_not_found = [
            OrgUnitRef(id=reference_to_org_unit[ref].id, name=reference_to_org_unit[ref].name)
            for ref in sorted(not_found)
        ]
        warnings.org_units_with_unmatched_interventions = [
            OrgUnitRef(id=reference_to_org_unit[ref].id, name=reference_to_org_unit[ref].name)
            for ref in sorted(known_but_unmatched)
        ]
        return warnings

    def _map_intervention(self, intervention: Intervention) -> set[str]:
        """Resolve an Intervention's impact_ref to an IDM filter key ('column_name=package_id').

        The impact_ref is expected to be in 'type:option' format, where type
        and option correspond to the columns of the IDM intervention_package table.
        Intervention resolution uses cached intervention packages to avoid repeated database queries.

        Raises InterventionMappingError if the intervention is None, has no impact_ref,
        the format is invalid, or no matching intervention_package row exists.
        """
        if intervention is None:
            raise InterventionMappingError("intervention cannot be None")

        impact_reference = (intervention.impact_ref or "").strip()
        if not impact_reference:
            raise InterventionMappingError(f"Intervention '{intervention}' has no impact_ref")

        parts = impact_reference.split(":")
        if len(parts) != 2:
            raise InterventionMappingError(
                f"Invalid impact_ref format {impact_reference!r}. Expected 'type:option' (e.g. 'smc:pmc')."
            )

        type_value, option_value = parts
        package = self._resolve_intervention_package(type_value, option_value)
        if package is None:
            raise InterventionMappingError(
                f"IDM intervention_package not found for option={option_value!r}, type={type_value!r}."
            )

        return {f"{package.type}={package.id}"}

    def _build_query_filters(self, filter_keys: set[str]) -> dict:
        """Build ORM filter kwargs for IDM model_output.

        Each filter key has the format 'column_name=package_id'. For every
        intervention column in model_output, the filter is set to the deployed
        package ID if the intervention is active, or to IDM_NONE_PACKAGE_ID (1)
        if not deployed.
        """
        deployed_interventions: dict[str, int] = {}
        for key in filter_keys:
            column_name, package_id = key.split("=")
            deployed_interventions[column_name] = int(package_id)

        filters: dict = {}
        for column_name in IDM_ALL_INTERVENTION_COLUMNS:
            if column_name in deployed_interventions:
                filters[column_name] = deployed_interventions[column_name]
                filters[f"{column_name}_coverage"] = IDM_DEPLOYED_COVERAGE_ID
            else:
                filters[column_name] = IDM_NONE_PACKAGE_ID
                filters[f"{column_name}_coverage__isnull"] = True

        return filters

    def _resolve_age_group_id(self, age_group_label):
        """Resolve an age group label (e.g. 'under5') to its IDM database ID."""
        try:
            age_group = IDMAgeGroup.objects.using(self._db_alias).get(option=age_group_label)
            return age_group.id
        except IDMAgeGroup.DoesNotExist:
            return None
