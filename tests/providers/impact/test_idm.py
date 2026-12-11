import types

from decimal import Decimal
from unittest.mock import patch

from django.db import connection
from django.test import TestCase

from plugins.snt_malaria.models.idm_impact import (
    IDMAdminInfo,
    IDMAgeGroup,
    IDMCoverage,
    IDMInterventionPackage,
    IDMModelOutput,
)
from plugins.snt_malaria.providers.impact.base import DataIntegrityError, InterventionMappingError
from plugins.snt_malaria.providers.impact.idm import (
    IDM_ALL_INTERVENTION_COLUMNS,
    IDM_DEPLOYED_COVERAGE_ID,
    IDM_NONE_PACKAGE_ID,
    IDMImpactProvider,
)


_PROVIDER_KWARGS = {"config_id": 0, "config": {}, "secret": ""}


class MockIntervention:
    """Minimal mock for Intervention model instances used in IDM tests."""

    def __init__(self, impact_ref=""):
        self.impact_ref = impact_ref

    def __str__(self):
        return f"MockIntervention(impact_ref={self.impact_ref!r})"


class MockOrgUnit:
    """Minimal mock for OrgUnit model instances.

    When impact_reference is provided, a mock impact_mapping relation is
    attached so that ImpactProvider._impact_reference picks it up.
    """

    def __init__(self, id, name, impact_reference=None):
        self.id = id
        self.name = name
        if impact_reference is not None:
            self.impact_mapping = types.SimpleNamespace(reference=impact_reference)


# ---------------------------------------------------------------------------
# Intervention package reference data (mirrors the IDM intervention_package table).
# Used both for seeding IDMInterventionPackage rows and for building
# IDMModelOutput test fixtures.
# ---------------------------------------------------------------------------

INTERVENTION_PACKAGES = [
    {"id": 1, "option": "none", "type": "none"},
    {"id": 2, "option": "cm", "type": "cm"},
    {"id": 3, "option": "cm_subsidy", "type": "cm_subsidy"},
    {"id": 4, "option": "smc", "type": "smc"},
    {"id": 5, "option": "pmc", "type": "smc"},
    {"id": 6, "option": "itn_c", "type": "itn_c"},
    {"id": 7, "option": "itn_r", "type": "itn_r"},
    {"id": 8, "option": "irs", "type": "irs"},
    {"id": 9, "option": "vacc", "type": "vacc"},
    {"id": 10, "option": "iptp", "type": "iptp"},
    {"id": 11, "option": "lsm", "type": "lsm"},
]

# Lookup by option for building model_output fixtures: option -> (type/column, package_id)
_PACKAGE_BY_OPTION = {package["option"]: (package["type"], package["id"]) for package in INTERVENTION_PACKAGES}


# ---------------------------------------------------------------------------
# Helpers for building IDMModelOutput test fixtures
# ---------------------------------------------------------------------------


def _baseline_intervention_fields():
    """Return IDMModelOutput kwargs with all interventions set to 'none' (not deployed)."""
    fields = {}
    for column_name in IDM_ALL_INTERVENTION_COLUMNS:
        fields[column_name] = IDM_NONE_PACKAGE_ID
        fields[f"{column_name}_coverage"] = None
    return fields


def _deploy_intervention_fields(deployed_options: list[str]) -> dict:
    """Return IDMModelOutput kwargs with the given interventions deployed.

    Starts from baseline (all fields = none) then activates each listed
    intervention by setting its column to the package ID and its coverage
    to IDM_DEPLOYED_COVERAGE_ID.
    """
    fields = _baseline_intervention_fields()
    for option in deployed_options:
        column_name, package_id = _PACKAGE_BY_OPTION[option]
        fields[column_name] = package_id
        fields[f"{column_name}_coverage"] = IDM_DEPLOYED_COVERAGE_ID
    return fields


# ---------------------------------------------------------------------------
# Build query filter tests (no DB needed -- operates on parsed filter keys)
# ---------------------------------------------------------------------------


class IDMBuildQueryFiltersTests(TestCase):
    def setUp(self):
        with patch("plugins.snt_malaria.providers.impact.idm.ensure_db_connection", return_value="default"):
            self.provider = IDMImpactProvider(**_PROVIDER_KWARGS)

    def test_no_interventions_all_baseline(self):
        filters = self.provider._build_query_filters(set())
        for column_name in IDM_ALL_INTERVENTION_COLUMNS:
            self.assertEqual(
                filters[column_name],
                IDM_NONE_PACKAGE_ID,
                f"{column_name} should be baseline ({IDM_NONE_PACKAGE_ID})",
            )

    def test_single_intervention_deployed(self):
        filters = self.provider._build_query_filters({"cm=2"})
        self.assertEqual(filters["cm"], 2)
        self.assertEqual(filters["cm_coverage"], IDM_DEPLOYED_COVERAGE_ID)
        self.assertEqual(filters["smc"], IDM_NONE_PACKAGE_ID)
        self.assertEqual(filters["itn_c"], IDM_NONE_PACKAGE_ID)

    def test_multiple_interventions_deployed(self):
        filters = self.provider._build_query_filters({"cm=2", "smc=4", "vacc=9"})
        self.assertEqual(filters["cm"], 2)
        self.assertEqual(filters["smc"], 4)
        self.assertEqual(filters["vacc"], 9)
        self.assertEqual(filters["irs"], IDM_NONE_PACKAGE_ID)
        self.assertEqual(filters["itn_c"], IDM_NONE_PACKAGE_ID)
        self.assertEqual(filters["lsm"], IDM_NONE_PACKAGE_ID)

    def test_pmc_uses_smc_column(self):
        """PMC (id=5) uses the smc column in model_output."""
        filters = self.provider._build_query_filters({"smc=5"})
        self.assertEqual(filters["smc"], 5)
        self.assertEqual(filters["smc_coverage"], IDM_DEPLOYED_COVERAGE_ID)


# ---------------------------------------------------------------------------
# Database-backed tests (intervention mapping + integration)
# ---------------------------------------------------------------------------

# Order matters: parent/referenced tables must be created before IDMModelOutput,
# which has FKs to all of them.
_IDM_MODELS = [IDMAdminInfo, IDMAgeGroup, IDMInterventionPackage, IDMCoverage, IDMModelOutput]


class IDMMapInterventionTests(TestCase):
    """Tests for _map_intervention which queries the IDMInterventionPackage table."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        with connection.schema_editor() as schema_editor:
            for model in _IDM_MODELS:
                model._meta.managed = True
                schema_editor.create_model(model)

    @classmethod
    def tearDownClass(cls):
        with connection.schema_editor() as schema_editor:
            for model in reversed(_IDM_MODELS):
                schema_editor.delete_model(model)
        for model in _IDM_MODELS:
            model._meta.managed = False
        super().tearDownClass()

    def setUp(self):
        with patch(
            "plugins.snt_malaria.providers.impact.idm.ensure_db_connection",
            return_value="default",
        ):
            self.provider = IDMImpactProvider(**_PROVIDER_KWARGS)

        for package in INTERVENTION_PACKAGES:
            IDMInterventionPackage.objects.using("default").create(**package)

    def test_valid_impact_ref_resolves_to_filter_key(self):
        """Each 'type:option' impact_ref should resolve to the correct 'column=package_id' filter key."""
        test_cases = [
            ("cm:cm", {"cm=2"}),
            ("cm_subsidy:cm_subsidy", {"cm_subsidy=3"}),
            ("smc:smc", {"smc=4"}),
            ("smc:pmc", {"smc=5"}),
            ("itn_c:itn_c", {"itn_c=6"}),
            ("itn_r:itn_r", {"itn_r=7"}),
            ("irs:irs", {"irs=8"}),
            ("vacc:vacc", {"vacc=9"}),
            ("iptp:iptp", {"iptp=10"}),
            ("lsm:lsm", {"lsm=11"}),
        ]
        for impact_ref, expected_filter_keys in test_cases:
            with self.subTest(impact_ref=impact_ref):
                intervention = MockIntervention(impact_ref=impact_ref)
                result = self.provider._map_intervention(intervention)
                self.assertEqual(result, expected_filter_keys)

    def test_none_intervention_raises_mapping_error(self):
        with self.assertRaises(InterventionMappingError) as context:
            self.provider._map_intervention(None)
        self.assertIn("cannot be None", str(context.exception))

    def test_empty_impact_ref_raises_mapping_error(self):
        intervention = MockIntervention(impact_ref="")
        with self.assertRaises(InterventionMappingError) as context:
            self.provider._map_intervention(intervention)
        self.assertIn("no impact_ref", str(context.exception))

    def test_missing_colon_delimiter_raises_mapping_error(self):
        intervention = MockIntervention(impact_ref="cm_only_no_colon")
        with self.assertRaises(InterventionMappingError) as context:
            self.provider._map_intervention(intervention)
        self.assertIn("Invalid impact_ref format", str(context.exception))
        self.assertIn("type:option", str(context.exception))

    def test_nonexistent_package_raises_mapping_error(self):
        intervention = MockIntervention(impact_ref="nonexistent:nonexistent")
        with self.assertRaises(InterventionMappingError) as context:
            self.provider._map_intervention(intervention)
        self.assertIn("intervention_package not found", str(context.exception))

    def test_mismatched_option_and_type_raises_mapping_error(self):
        """An option that exists but with the wrong type should not match."""
        intervention = MockIntervention(impact_ref="smc:cm")
        with self.assertRaises(InterventionMappingError) as context:
            self.provider._map_intervention(intervention)
        self.assertIn("intervention_package not found", str(context.exception))

    def test_available_impact_refs_are_built_from_packages_without_baseline(self):
        refs = {option.ref for option in self.provider.get_available_impact_refs()}
        expected = {f"{package['type']}:{package['option']}" for package in INTERVENTION_PACKAGES if package["id"] != 1}
        self.assertEqual(refs, expected)

    def test_available_impact_refs_use_description_as_label(self):
        IDMInterventionPackage.objects.using("default").filter(id=5).update(
            description="Perennial malaria chemoprevention"
        )
        labels_by_ref = {option.ref: option.label for option in self.provider.get_available_impact_refs()}
        self.assertEqual(labels_by_ref["smc:pmc"], "Perennial malaria chemoprevention")
        self.assertEqual(labels_by_ref["smc:smc"], "smc:smc")

    def test_available_impact_refs_add_the_option_to_shared_descriptions(self):
        IDMInterventionPackage.objects.using("default").filter(id__in=[4, 5]).update(description="SMC or PMC")
        labels_by_ref = {option.ref: option.label for option in self.provider.get_available_impact_refs()}
        self.assertEqual(labels_by_ref["smc:smc"], "SMC or PMC (smc)")
        self.assertEqual(labels_by_ref["smc:pmc"], "SMC or PMC (pmc)")

    def test_is_known_impact_ref(self):
        self.assertTrue(self.provider.is_known_impact_ref("smc:pmc"))
        self.assertFalse(self.provider.is_known_impact_ref("smc:cm"))
        self.assertFalse(self.provider.is_known_impact_ref("none:none"))


class IDMDatabaseIntegrationTests(TestCase):
    """Integration tests that query actual IDM tables seeded with test data.

    The IDM models are unmanaged (managed=False) and normally live in a
    separate database. For testing, we create the tables in the default test
    database and patch ensure_db_connection to return "default" so the
    provider's ORM queries hit that same database.
    """

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        with connection.schema_editor() as schema_editor:
            for model in _IDM_MODELS:
                model._meta.managed = True
                schema_editor.create_model(model)

    @classmethod
    def tearDownClass(cls):
        with connection.schema_editor() as schema_editor:
            for model in reversed(_IDM_MODELS):
                schema_editor.delete_model(model)
        for model in _IDM_MODELS:
            model._meta.managed = False
        super().tearDownClass()

    def setUp(self):
        with patch(
            "plugins.snt_malaria.providers.impact.idm.ensure_db_connection",
            return_value="default",
        ):
            self.provider = IDMImpactProvider(**_PROVIDER_KWARGS)
        using = "default"

        # -- Seed intervention packages --
        for package in INTERVENTION_PACKAGES:
            IDMInterventionPackage.objects.using(using).create(**package)

        # -- Seed coverage rows referenced by IDMModelOutput.*_coverage FKs. Only id=1
        # (IDM_DEPLOYED_COVERAGE_ID) is needed for fixtures; non-deployed coverage is NULL.
        IDMCoverage.objects.using(using).create(id=1, option="deployed", key="deployed")

        # -- Reference data --
        self.admin_kano = IDMAdminInfo.objects.using(using).create(
            admin_2_name="Kano Municipal",
            state="Kano",
            population=500_000,
            population_u5=75_000,
        )
        self.admin_ikeja = IDMAdminInfo.objects.using(using).create(
            admin_2_name="Ikeja",
            state="Lagos",
            population=800_000,
            population_u5=130_000,
        )
        self.admin_aboh = IDMAdminInfo.objects.using(using).create(
            admin_2_name="Aboh-Mbaise",
            state="Imo",
            population=300_000,
            population_u5=45_000,
        )
        self.age_under5 = IDMAgeGroup.objects.using(using).create(id=1, option="under5")
        self.age_all = IDMAgeGroup.objects.using(using).create(id=2, option="allAges")

        # -- Kano: CM deployed (cm=2), 2025 + 2026, allAges --
        IDMModelOutput.objects.using(using).create(
            admin_info_ref=self.admin_kano,
            year=2025,
            age_group_ref=self.age_all,
            clinical_incidence=Decimal("150.5"),
            clinical_incidence_lower=Decimal("140.0"),
            clinical_incidence_higher=Decimal("161.0"),
            severe_incidence=Decimal("15.2"),
            severe_incidence_lower=Decimal("12.0"),
            severe_incidence_higher=Decimal("18.4"),
            prevalence=Decimal("0.35"),
            prevalence_lower=Decimal("0.30"),
            prevalence_higher=Decimal("0.40"),
            **_deploy_intervention_fields(["cm"]),
        )
        IDMModelOutput.objects.using(using).create(
            admin_info_ref=self.admin_kano,
            year=2026,
            age_group_ref=self.age_all,
            clinical_incidence=Decimal("145.2"),
            clinical_incidence_lower=Decimal("135.0"),
            clinical_incidence_higher=Decimal("155.4"),
            severe_incidence=Decimal("14.8"),
            severe_incidence_lower=Decimal("11.5"),
            severe_incidence_higher=Decimal("18.1"),
            prevalence=Decimal("0.33"),
            prevalence_lower=Decimal("0.28"),
            prevalence_higher=Decimal("0.38"),
            **_deploy_intervention_fields(["cm"]),
        )

        # -- Ikeja: CM + SMC deployed, 2025, allAges --
        IDMModelOutput.objects.using(using).create(
            admin_info_ref=self.admin_ikeja,
            year=2025,
            age_group_ref=self.age_all,
            clinical_incidence=Decimal("200.1"),
            clinical_incidence_lower=Decimal("185.0"),
            clinical_incidence_higher=Decimal("215.2"),
            severe_incidence=Decimal("20.5"),
            severe_incidence_lower=Decimal("17.0"),
            severe_incidence_higher=Decimal("24.0"),
            prevalence=Decimal("0.42"),
            prevalence_lower=Decimal("0.37"),
            prevalence_higher=Decimal("0.47"),
            **_deploy_intervention_fields(["cm", "smc"]),
        )

        # -- Kano: CM + SMC deployed, 2025, allAges --
        IDMModelOutput.objects.using(using).create(
            admin_info_ref=self.admin_kano,
            year=2025,
            age_group_ref=self.age_all,
            clinical_incidence=Decimal("120.3"),
            clinical_incidence_lower=Decimal("110.0"),
            clinical_incidence_higher=Decimal("130.6"),
            severe_incidence=Decimal("12.1"),
            severe_incidence_lower=Decimal("9.5"),
            severe_incidence_higher=Decimal("14.7"),
            prevalence=Decimal("0.28"),
            prevalence_lower=Decimal("0.23"),
            prevalence_higher=Decimal("0.33"),
            **_deploy_intervention_fields(["cm", "smc"]),
        )

        # -- Aboh-Mbaise: CM deployed, 2025, allAges (name mapping test) --
        IDMModelOutput.objects.using(using).create(
            admin_info_ref=self.admin_aboh,
            year=2025,
            age_group_ref=self.age_all,
            clinical_incidence=Decimal("180.3"),
            clinical_incidence_lower=Decimal("170.0"),
            clinical_incidence_higher=Decimal("190.6"),
            severe_incidence=Decimal("18.1"),
            severe_incidence_lower=Decimal("15.0"),
            severe_incidence_higher=Decimal("21.2"),
            prevalence=Decimal("0.38"),
            prevalence_lower=Decimal("0.33"),
            prevalence_higher=Decimal("0.43"),
            **_deploy_intervention_fields(["cm"]),
        )

        # -- Kano: CM deployed, 2025, under5 (age group filtering test) --
        IDMModelOutput.objects.using(using).create(
            admin_info_ref=self.admin_kano,
            year=2025,
            age_group_ref=self.age_under5,
            clinical_incidence=Decimal("95.0"),
            clinical_incidence_lower=Decimal("88.0"),
            clinical_incidence_higher=Decimal("102.0"),
            severe_incidence=Decimal("9.5"),
            severe_incidence_lower=Decimal("7.5"),
            severe_incidence_higher=Decimal("11.5"),
            prevalence=Decimal("0.22"),
            prevalence_lower=Decimal("0.18"),
            prevalence_higher=Decimal("0.26"),
            **_deploy_intervention_fields(["cm"]),
        )

    def test_match_with_single_intervention(self):
        """CM deployed: returns matching rows for two districts across years."""
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        org_unit_aboh = MockOrgUnit(id=103, name="Aboh Mbaise", impact_reference="Aboh-Mbaise")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_kano, org_unit_aboh],
            interventions=[case_management],
            age_group="allAges",
        )

        self.assertIn(101, bulk.results)
        self.assertIn(103, bulk.results)
        self.assertEqual(len(bulk.results[101]), 2)
        self.assertEqual(len(bulk.results[103]), 1)

        # Verify incidence-to-count conversion: 150.5 * 500_000 / 1000 = 75_250
        kano_2025 = bulk.results[101][0]
        self.assertEqual(kano_2025.year, 2025)
        self.assertEqual(kano_2025.population, 500_000)
        self.assertAlmostEqual(kano_2025.number_cases.value, 75_250.0, places=1)
        self.assertAlmostEqual(kano_2025.number_cases.lower, 70_000.0, places=1)
        self.assertAlmostEqual(kano_2025.number_cases.upper, 80_500.0, places=1)
        self.assertAlmostEqual(kano_2025.prevalence_rate.value, 0.35, places=2)

        kano_2026 = bulk.results[101][1]
        self.assertEqual(kano_2026.year, 2026)

    def test_match_with_multiple_interventions(self):
        """CM + SMC deployed: only rows with that exact package combo are returned."""
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        org_unit_ikeja = MockOrgUnit(id=102, name="Ikeja")
        case_management = MockIntervention(impact_ref="cm:cm")
        seasonal_malaria_chemoprevention = MockIntervention(impact_ref="smc:smc")

        bulk = self.provider.match_impact_bulk(
            [org_unit_kano, org_unit_ikeja],
            interventions=[case_management, seasonal_malaria_chemoprevention],
            age_group="allAges",
        )

        # Kano has a CM+SMC row for 2025 only (not the CM-only rows)
        self.assertEqual(len(bulk.results[101]), 1)
        self.assertAlmostEqual(bulk.results[101][0].number_cases.value, 60_150.0, places=1)

        # Ikeja has a CM+SMC row for 2025
        self.assertEqual(len(bulk.results[102]), 1)
        self.assertAlmostEqual(bulk.results[102][0].number_cases.value, 160_080.0, places=1)

    def test_different_intervention_packages_do_not_mix(self):
        """CM-only query should NOT return CM+SMC rows."""
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_kano],
            interventions=[case_management],
            age_group="allAges",
            year_from=2025,
            year_to=2025,
        )

        # Should get the CM-only row (incidence 150.5), not the CM+SMC row (120.3)
        self.assertEqual(len(bulk.results[101]), 1)
        self.assertAlmostEqual(bulk.results[101][0].number_cases.value, 75_250.0, places=1)

    def test_match_impact_delegates_to_bulk(self):
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        case_management = MockIntervention(impact_ref="cm:cm")

        match = self.provider.match_impact(
            org_unit_kano,
            interventions=[case_management],
            age_group="allAges",
        )

        self.assertEqual(len(match.results), 2)
        self.assertEqual(match.results[0].year, 2025)
        self.assertEqual(match.results[1].year, 2026)

    def test_filters_by_year_range(self):
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_kano],
            interventions=[case_management],
            age_group="allAges",
            year_from=2026,
            year_to=2026,
        )

        self.assertEqual(len(bulk.results[101]), 1)
        self.assertEqual(bulk.results[101][0].year, 2026)

    def test_filters_by_age_group(self):
        """under5 age group only returns the under5 row, not the allAges rows."""
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_kano],
            interventions=[case_management],
            age_group="under5",
        )

        self.assertEqual(len(bulk.results[101]), 1)
        # 95.0 * 75_000 / 1000 = 7_125 (uses admin_kano.population_u5, not population)
        self.assertAlmostEqual(bulk.results[101][0].number_cases.value, 7_125.0, places=1)

    def test_under5_uses_population_u5(self):
        """For age_group='under5', ImpactResult.population and rate-to-count
        conversions must use admin_info.population_u5, not the total population."""
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_kano],
            interventions=[case_management],
            age_group="under5",
        )

        result = bulk.results[101][0]
        self.assertEqual(result.population, self.admin_kano.population_u5)
        # Rate-to-count uses population_u5 (75_000), not population (500_000).
        self.assertAlmostEqual(result.number_cases.value, 95.0 * 75_000 / 1000, places=1)
        self.assertAlmostEqual(result.number_severe_cases.value, 9.5 * 75_000 / 1000, places=1)
        self.assertAlmostEqual(result.incidence.value, 95.0)
        self.assertAlmostEqual(result.severe_incidence.value, 9.5)

    def test_name_fallback_when_no_mapping(self):
        """Without an impact mapping, the org unit name is used directly to match admin_2_name."""
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_kano],
            interventions=[case_management],
            age_group="allAges",
        )

        self.assertIn(101, bulk.results)
        self.assertEqual(len(bulk.results[101]), 2)

    def test_name_fallback_no_match_reports_org_unit_not_found(self):
        """Without an impact mapping, a name that doesn't exist in admin_info appears in org_units_not_found."""
        org_unit_aboh = MockOrgUnit(id=103, name="Aboh Mbaise")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_aboh],
            interventions=[case_management],
            age_group="allAges",
        )

        self.assertEqual(len(bulk.warnings.org_units_not_found), 1)
        self.assertEqual(bulk.warnings.org_units_not_found[0].name, "Aboh Mbaise")
        self.assertEqual(bulk.results, {})

    def test_impact_mapping_used_for_matching(self):
        """When an impact mapping exists, its reference is used to match against admin_2_name."""
        org_unit = MockOrgUnit(id=103, name="Wrong Name", impact_reference="Aboh-Mbaise")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[case_management],
            age_group="allAges",
        )

        self.assertIn(103, bulk.results)
        self.assertEqual(len(bulk.results[103]), 1)
        self.assertEqual(bulk.results[103][0].year, 2025)

    def test_impact_mapping_takes_precedence_over_name(self):
        """The impact mapping reference should be used instead of the org unit name."""
        org_unit = MockOrgUnit(id=103, name="Ikeja", impact_reference="Kano Municipal")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[case_management],
            age_group="allAges",
        )

        self.assertIn(103, bulk.results)
        self.assertEqual(len(bulk.results[103]), 2)
        self.assertEqual(bulk.results[103][0].year, 2025)
        self.assertEqual(bulk.results[103][1].year, 2026)

    def test_wrong_mapping_reports_org_unit_not_found(self):
        """A mapping reference that doesn't exist in admin_info appears in org_units_not_found."""
        org_unit = MockOrgUnit(id=103, name="Kano Municipal", impact_reference="Nonexistent")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[case_management],
            age_group="allAges",
        )

        self.assertEqual(len(bulk.warnings.org_units_not_found), 1)
        self.assertEqual(bulk.warnings.org_units_not_found[0].id, 103)
        self.assertEqual(bulk.results, {})

    def test_nonexistent_org_unit_reports_org_unit_not_found(self):
        org_unit_unknown = MockOrgUnit(id=999, name="Nonexistent District")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_unknown],
            interventions=[case_management],
            age_group="allAges",
        )

        self.assertEqual(len(bulk.warnings.org_units_not_found), 1)
        self.assertEqual(bulk.warnings.org_units_not_found[0].name, "Nonexistent District")
        self.assertEqual(bulk.results, {})

    def test_org_unit_exists_but_intervention_mix_unmatched(self):
        """An org unit that exists in admin_info but has no data for the queried interventions."""
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        lsm = MockIntervention(impact_ref="lsm:lsm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_kano],
            interventions=[lsm],
            age_group="allAges",
        )

        self.assertEqual(bulk.results, {})
        self.assertEqual(len(bulk.warnings.org_units_with_unmatched_interventions), 1)
        self.assertEqual(bulk.warnings.org_units_with_unmatched_interventions[0].name, "Kano Municipal")
        self.assertEqual(bulk.warnings.org_units_not_found, [])

    def test_unknown_age_group_returns_empty(self):
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_kano],
            interventions=[case_management],
            age_group="nonexistent",
        )

        self.assertEqual(bulk.results, {})

    def test_duplicate_year_raises_data_integrity_error(self):
        """Conflicting rows for the same (admin, year, intervention combo) raise DataIntegrityError."""
        IDMModelOutput.objects.using("default").create(
            admin_info_ref=self.admin_kano,
            year=2025,
            age_group_ref=self.age_all,
            clinical_incidence=Decimal("999.0"),
            clinical_incidence_lower=Decimal("990.0"),
            clinical_incidence_higher=Decimal("1010.0"),
            severe_incidence=Decimal("99.0"),
            severe_incidence_lower=Decimal("90.0"),
            severe_incidence_higher=Decimal("110.0"),
            prevalence=Decimal("0.99"),
            prevalence_lower=Decimal("0.95"),
            prevalence_higher=Decimal("1.00"),
            **_deploy_intervention_fields(["cm"]),
        )

        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        case_management = MockIntervention(impact_ref="cm:cm")
        with self.assertRaises(DataIntegrityError) as context:
            self.provider.match_impact_bulk(
                [org_unit_kano],
                interventions=[case_management],
                age_group="allAges",
            )
        self.assertIn("conflicting rows", str(context.exception))

    def test_get_year_range(self):
        min_year, max_year = self.provider.get_year_range()
        self.assertEqual(min_year, 2025)
        self.assertEqual(max_year, 2026)

    def test_get_age_groups(self):
        age_groups = self.provider.get_age_groups()
        self.assertEqual(age_groups, ["allAges", "under5"])

    def test_happy_path_has_empty_warnings(self):
        """Matched org units should produce no warnings."""
        org_unit_kano = MockOrgUnit(id=101, name="Kano Municipal")
        case_management = MockIntervention(impact_ref="cm:cm")

        bulk = self.provider.match_impact_bulk(
            [org_unit_kano],
            interventions=[case_management],
            age_group="allAges",
        )

        self.assertIn(101, bulk.results)
        self.assertEqual(bulk.warnings.org_units_not_found, [])
        self.assertEqual(bulk.warnings.org_units_with_unmatched_interventions, [])
