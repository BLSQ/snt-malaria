from collections import defaultdict
from collections.abc import Iterator
from dataclasses import dataclass, field
from enum import Enum
from typing import Optional

from iaso.models import OrgUnit
from plugins.snt_malaria.models import Intervention, InterventionAssignment, Scenario
from plugins.snt_malaria.providers.impact.base import (
    ImpactMetricWithConfidenceInterval,
    ImpactProvider,
    ImpactResult,
    MatchWarnings,
    OrgUnitRef,
)


@dataclass
class ImpactMetrics:
    """Shared impact metrics used at every aggregation level."""

    number_cases: ImpactMetricWithConfidenceInterval = field(default_factory=ImpactMetricWithConfidenceInterval)
    number_severe_cases: ImpactMetricWithConfidenceInterval = field(default_factory=ImpactMetricWithConfidenceInterval)
    prevalence_rate: ImpactMetricWithConfidenceInterval = field(default_factory=ImpactMetricWithConfidenceInterval)
    direct_deaths: ImpactMetricWithConfidenceInterval = field(default_factory=ImpactMetricWithConfidenceInterval)
    number_uncomplicated_cases: ImpactMetricWithConfidenceInterval = field(
        default_factory=ImpactMetricWithConfidenceInterval
    )
    incidence: ImpactMetricWithConfidenceInterval = field(default_factory=ImpactMetricWithConfidenceInterval)
    uncomplicated_incidence: ImpactMetricWithConfidenceInterval = field(
        default_factory=ImpactMetricWithConfidenceInterval
    )
    severe_incidence: ImpactMetricWithConfidenceInterval = field(default_factory=ImpactMetricWithConfidenceInterval)


@dataclass
class OrgUnitImpactMetrics(ImpactMetrics):
    """Impact metrics for a single org unit, used both per-year and across years."""

    org_unit_id: int = 0
    org_unit_name: str = ""
    population: Optional[float] = None

    @classmethod
    def from_impact_result(
        cls,
        result: ImpactResult,
        org_unit: OrgUnit,
    ) -> "OrgUnitImpactMetrics":
        return cls(
            org_unit_id=org_unit.id,
            org_unit_name=org_unit.name,
            population=result.population,
            number_cases=result.number_cases,
            number_severe_cases=result.number_severe_cases,
            prevalence_rate=result.prevalence_rate,
            direct_deaths=result.direct_deaths,
            number_uncomplicated_cases=result.number_uncomplicated_cases,
            incidence=result.incidence,
            uncomplicated_incidence=result.uncomplicated_incidence,
            severe_incidence=result.severe_incidence,
        )


@dataclass
class YearImpactMetrics(ImpactMetrics):
    """Aggregated impact metrics for a single year across all org units."""

    year: int = 0
    org_units: list[OrgUnitImpactMetrics] = field(default_factory=list)


@dataclass(frozen=True)
class InterventionRef:
    """Lightweight reference to an intervention (id + display name)."""

    id: int
    name: str

    @classmethod
    def from_intervention(cls, intervention: Intervention) -> "InterventionRef":
        return cls(id=intervention.id, name=intervention.short_name or intervention.name)


class ImpactIssueKind(str, Enum):
    YEARS_NOT_COVERED = "years_not_covered"
    ORG_UNITS_NOT_FOUND = "org_units_not_found"
    UNMATCHED_INTERVENTION_MIX = "unmatched_intervention_mix"
    INTERVENTION_WITHOUT_IMPACT_REF = "intervention_without_impact_ref"


@dataclass
class ImpactIssue:
    """A problem with a scenario's impact. The fields set depend on the kind:

    - org_units_not_found: org_units the provider does not know.
    - unmatched_intervention_mix: the interventions of a mix the provider has no data for, and its org_units.
    - intervention_without_impact_ref: the intervention left out of the mix, and the org_units it is assigned to.
    - years_not_covered: the years the provider covers, min_year to max_year (both None when it has no data), when
      some requested years fall outside them.
    """

    kind: ImpactIssueKind
    org_units: Optional[list[OrgUnitRef]] = None
    interventions: Optional[list[InterventionRef]] = None
    min_year: Optional[int] = None
    max_year: Optional[int] = None


@dataclass
class ScenarioImpactMetrics(ImpactMetrics):
    """Top-level impact result for a scenario, with breakdowns by year and org unit."""

    scenario_id: int = 0
    by_year: list[YearImpactMetrics] = field(default_factory=list)
    org_units: list[OrgUnitImpactMetrics] = field(default_factory=list)
    issues: list[ImpactIssue] = field(default_factory=list)


def _aggregate_metrics(metrics: list[OrgUnitImpactMetrics]) -> ImpactMetrics:
    """Aggregate a list of OrgUnitImpactMetrics.

    Sums cases, uncomplicated cases, severe cases, and direct deaths. Averages prevalence and incidences, each
    weighted by population when every entry with a value has one.
    """
    sum_cases = ImpactMetricWithConfidenceInterval()
    sum_uncomplicated = ImpactMetricWithConfidenceInterval()
    sum_severe = ImpactMetricWithConfidenceInterval()
    sum_deaths = ImpactMetricWithConfidenceInterval()

    for m in metrics:
        sum_cases = sum_cases + m.number_cases
        sum_uncomplicated = sum_uncomplicated + m.number_uncomplicated_cases
        sum_severe = sum_severe + m.number_severe_cases
        sum_deaths = sum_deaths + m.direct_deaths

    return ImpactMetrics(
        number_cases=sum_cases,
        number_severe_cases=sum_severe,
        prevalence_rate=_average_rate(metrics, "prevalence_rate"),
        direct_deaths=sum_deaths,
        number_uncomplicated_cases=sum_uncomplicated,
        incidence=_average_rate(metrics, "incidence"),
        uncomplicated_incidence=_average_rate(metrics, "uncomplicated_incidence"),
        severe_incidence=_average_rate(metrics, "severe_incidence"),
    )


def _average_rate(metrics: list[OrgUnitImpactMetrics], field_name: str) -> ImpactMetricWithConfidenceInterval:
    with_rate = [m for m in metrics if getattr(m, field_name).value is not None]
    rates = [getattr(m, field_name) for m in with_rate]
    weights = [m.population for m in with_rate]
    if not all(weights):
        weights = [1.0] * len(with_rate)
    return ImpactMetricWithConfidenceInterval(
        value=_weighted_mean([rate.value for rate in rates], weights),
        lower=_weighted_mean([rate.lower for rate in rates], weights),
        upper=_weighted_mean([rate.upper for rate in rates], weights),
    )


def _weighted_mean(values: list[Optional[float]], weights: list[float]) -> Optional[float]:
    weighted = [(value, weight) for value, weight in zip(values, weights) if value is not None]
    total_weight = sum(weight for _, weight in weighted)
    if not total_weight:
        return None
    return sum(value * weight for value, weight in weighted) / total_weight


class ImpactService:
    """Orchestrates impact analysis for a scenario.

    Fetches epidemiological data from an ImpactProvider (cases, prevalence,
    deaths) and aggregates results per org unit, per year, and overall.
    """

    def __init__(self, provider: ImpactProvider):
        self._provider = provider

    def get_scenario_impact(
        self,
        scenario: Scenario,
        age_group: str,
        year_from: Optional[int] = None,
        year_to: Optional[int] = None,
        org_unit_ids: Optional[list[int]] = None,
    ) -> ScenarioImpactMetrics:
        """Return the impact result for a scenario, restricted to `org_unit_ids` when given."""
        org_unit_interventions = self._get_org_unit_interventions(scenario, org_unit_ids)
        matchable_interventions, left_out_issues = self._split_by_impact_ref(org_unit_interventions)
        year_data, match_issues = self._collect_metrics(matchable_interventions, age_group, year_from, year_to)
        issues = [*match_issues, *left_out_issues, *self._years_not_covered_issues(scenario, year_from, year_to)]
        return self._build_response(scenario, year_data, issues)

    def _years_not_covered_issues(
        self, scenario: Scenario, year_from: Optional[int], year_to: Optional[int]
    ) -> list[ImpactIssue]:
        """An issue when some scenario years within `year_from`..`year_to` fall outside the provider's years."""
        first_year = scenario.start_year if year_from is None else max(year_from, scenario.start_year)
        last_year = scenario.end_year if year_to is None else min(year_to, scenario.end_year)
        min_year, max_year = self._provider.get_year_range()
        if min_year is not None and max_year is not None and min_year <= first_year and last_year <= max_year:
            return []
        if min_year is None or max_year is None:
            min_year = max_year = None
        return [ImpactIssue(kind=ImpactIssueKind.YEARS_NOT_COVERED, min_year=min_year, max_year=max_year)]

    @staticmethod
    def _get_org_unit_interventions(
        scenario: Scenario, org_unit_ids: Optional[list[int]] = None
    ) -> dict[OrgUnit, list[Intervention]]:
        default_version = scenario.account.default_version
        assignments = (
            InterventionAssignment.objects.select_related("org_unit", "org_unit__impact_mapping", "intervention")
            .filter(scenario=scenario, org_unit__version=default_version)
            .order_by("org_unit__id", "intervention__id")
        )
        if org_unit_ids:
            assignments = assignments.filter(org_unit_id__in=org_unit_ids)
        result: dict[OrgUnit, list[Intervention]] = defaultdict(list)
        for assignment in assignments:
            result[assignment.org_unit].append(assignment.intervention)
        return dict(result)

    def _split_by_impact_ref(
        self,
        org_unit_interventions: dict[OrgUnit, list[Intervention]],
    ) -> tuple[dict[OrgUnit, list[Intervention]], list[ImpactIssue]]:
        """Separate interventions the provider can match from those with an empty or unknown impact_ref.

        Org units keep their entry even when none of their interventions can be matched, so they are
        still looked up with an empty intervention mix.
        """
        is_known_by_ref: dict[str, bool] = {}

        def has_usable_impact_ref(intervention: Intervention) -> bool:
            impact_ref = (intervention.impact_ref or "").strip()
            if not impact_ref:
                return False
            if impact_ref not in is_known_by_ref:
                is_known_by_ref[impact_ref] = self._provider.is_known_impact_ref(impact_ref)
            return is_known_by_ref[impact_ref]

        matchable: dict[OrgUnit, list[Intervention]] = {}
        left_out: dict[int, ImpactIssue] = {}
        for org_unit, interventions in org_unit_interventions.items():
            matchable[org_unit] = []
            for intervention in interventions:
                if has_usable_impact_ref(intervention):
                    matchable[org_unit].append(intervention)
                    continue
                issue = left_out.setdefault(
                    intervention.id,
                    ImpactIssue(
                        kind=ImpactIssueKind.INTERVENTION_WITHOUT_IMPACT_REF,
                        interventions=[InterventionRef.from_intervention(intervention)],
                        org_units=[],
                    ),
                )
                issue.org_units.append(OrgUnitRef(id=org_unit.id, name=org_unit.name))

        for issue in left_out.values():
            issue.org_units.sort(key=lambda ou: ou.name)
        return matchable, sorted(left_out.values(), key=lambda issue: issue.interventions[0].name)

    def _collect_metrics(
        self,
        org_unit_interventions: dict[OrgUnit, list[Intervention]],
        age_group: str,
        year_from: Optional[int],
        year_to: Optional[int],
    ) -> tuple[dict[int, list[OrgUnitImpactMetrics]], list[ImpactIssue]]:
        ou_by_id: dict[int, OrgUnit] = {ou.id: ou for ou in org_unit_interventions}
        year_data: dict[int, list[OrgUnitImpactMetrics]] = defaultdict(list)
        org_units_not_found: list[OrgUnitRef] = []
        unmatched_mixes: dict[frozenset[int], ImpactIssue] = {}

        for interventions, results, warnings in self._match_by_mix(
            org_unit_interventions, age_group, year_from, year_to
        ):
            org_units_not_found.extend(warnings.org_units_not_found)
            if interventions and warnings.org_units_with_unmatched_interventions:
                mix = unmatched_mixes.setdefault(
                    frozenset(i.id for i in interventions),
                    ImpactIssue(
                        kind=ImpactIssueKind.UNMATCHED_INTERVENTION_MIX,
                        interventions=sorted(
                            (InterventionRef.from_intervention(i) for i in interventions), key=lambda i: i.name
                        ),
                        org_units=[],
                    ),
                )
                mix.org_units.extend(warnings.org_units_with_unmatched_interventions)

            for ou_id, impact_results in results.items():
                org_unit = ou_by_id[ou_id]
                for result in impact_results:
                    year_data[result.year].append(OrgUnitImpactMetrics.from_impact_result(result, org_unit))

        issues = []
        if org_units_not_found:
            issues.append(
                ImpactIssue(
                    kind=ImpactIssueKind.ORG_UNITS_NOT_FOUND,
                    org_units=self._deduplicate_org_units(org_units_not_found),
                )
            )
        issues.extend(self._sort_unmatched_mixes(list(unmatched_mixes.values())))
        return dict(year_data), issues

    def _match_by_mix(
        self,
        org_unit_interventions: dict[OrgUnit, list[Intervention]],
        age_group: str,
        year_from: Optional[int],
        year_to: Optional[int],
    ) -> Iterator[tuple[list[Intervention], dict[int, list[ImpactResult]], MatchWarnings]]:
        """Yield one provider match per intervention mix, batched when the provider supports it."""
        if not self._provider.supports_bulk:
            for org_unit, interventions in org_unit_interventions.items():
                match = self._provider.match_impact(
                    org_unit=org_unit,
                    interventions=interventions,
                    age_group=age_group,
                    year_from=year_from,
                    year_to=year_to,
                )
                yield interventions, {org_unit.id: match.results}, match.warnings
            return

        groups: dict[frozenset[int], tuple[list[OrgUnit], list[Intervention]]] = {}
        for org_unit, interventions in org_unit_interventions.items():
            key = frozenset(i.id for i in interventions)
            if key not in groups:
                groups[key] = ([], interventions)
            groups[key][0].append(org_unit)

        for org_units, interventions in groups.values():
            bulk = self._provider.match_impact_bulk(
                org_units=org_units,
                interventions=interventions,
                age_group=age_group,
                year_from=year_from,
                year_to=year_to,
            )
            yield interventions, bulk.results, bulk.warnings

    def _aggregate_org_units(
        self,
        year_data: dict[int, list[OrgUnitImpactMetrics]],
    ) -> list[OrgUnitImpactMetrics]:
        per_org_unit: dict[int, list[OrgUnitImpactMetrics]] = defaultdict(list)
        for year_metrics in year_data.values():
            for m in year_metrics:
                per_org_unit[m.org_unit_id].append(m)

        results = []
        for ou_id, ou_metrics in per_org_unit.items():
            totals = _aggregate_metrics(ou_metrics)
            populations = [m.population for m in ou_metrics]
            results.append(
                OrgUnitImpactMetrics(
                    org_unit_id=ou_id,
                    org_unit_name=ou_metrics[0].org_unit_name,
                    population=sum(populations) / len(populations) if all(populations) else None,
                    **{f.name: getattr(totals, f.name) for f in ImpactMetrics.__dataclass_fields__.values()},
                )
            )
        return results

    @staticmethod
    def _deduplicate_org_units(org_units: list[OrgUnitRef]) -> list[OrgUnitRef]:
        """Deduplicate by id and sort by name."""
        seen: dict[int, OrgUnitRef] = {}
        for ou in org_units:
            if ou.id not in seen:
                seen[ou.id] = ou
        return sorted(seen.values(), key=lambda ou: ou.name)

    def _sort_unmatched_mixes(self, unmatched_mixes: list[ImpactIssue]) -> list[ImpactIssue]:
        """Deduplicate each mix's org units and order mixes by number of org units, largest first."""
        for mix in unmatched_mixes:
            mix.org_units = self._deduplicate_org_units(mix.org_units)
        return sorted(
            unmatched_mixes,
            key=lambda mix: (-len(mix.org_units), [intervention.name for intervention in mix.interventions]),
        )

    def _build_response(
        self,
        scenario: Scenario,
        year_data: dict[int, list[OrgUnitImpactMetrics]],
        issues: list[ImpactIssue],
    ) -> ScenarioImpactMetrics:
        by_year = []
        all_metrics: list[OrgUnitImpactMetrics] = []

        for year in sorted(year_data.keys()):
            metrics = year_data[year]
            if not metrics:
                continue

            totals = _aggregate_metrics(metrics)
            by_year.append(
                YearImpactMetrics(
                    year=year,
                    org_units=metrics,
                    **{f.name: getattr(totals, f.name) for f in ImpactMetrics.__dataclass_fields__.values()},
                )
            )
            all_metrics.extend(metrics)

        overall = _aggregate_metrics(all_metrics) if all_metrics else ImpactMetrics()
        return ScenarioImpactMetrics(
            scenario_id=scenario.id,
            by_year=by_year,
            org_units=self._aggregate_org_units(year_data),
            issues=issues,
            **{f.name: getattr(overall, f.name) for f in ImpactMetrics.__dataclass_fields__.values()},
        )
