import types

from unittest.mock import patch

from django.db import connection
from django.test import TestCase

from plugins.snt_malaria.models.swisstph_impact import SwissTPHImpactData
from plugins.snt_malaria.providers.impact.base import InterventionMappingError
from plugins.snt_malaria.providers.impact.swisstph import (
    KNOWN_DEPLOYED_COLUMNS,
    SwissTPHImpactProvider,
)


_PROVIDER_KWARGS = {"config_id": 0, "config": {}, "secret": ""}
_CMR_CONFIG = {
    "admin_field": "admin_2",
    "eir_ci_mean": "middle",
    "eir_ci_lower": "low",
    "eir_ci_upper": "high",
}
_CMR_PROVIDER_KWARGS = {"config_id": 0, "config": _CMR_CONFIG, "secret": ""}


class MockIntervention:
    """Minimal mock for Intervention model instances used in SwissTPH tests."""

    def __init__(self, impact_ref=""):
        self.impact_ref = impact_ref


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


class SwissTPHMapInterventionTests(TestCase):
    def setUp(self):
        with patch("plugins.snt_malaria.providers.impact.swisstph.ensure_db_connection", return_value="default"):
            self.provider = SwissTPHImpactProvider(**_PROVIDER_KWARGS)

    def test_valid_impact_ref_returns_matching_column(self):
        """Each known deployed_int_* column name should be accepted as a valid impact_ref."""
        test_cases = [
            ("deployed_int_iccm", {"deployed_int_iccm"}),
            ("deployed_int_iptsc", {"deployed_int_iptsc"}),
            ("deployed_int_smc", {"deployed_int_smc"}),
            ("deployed_int_pmc", {"deployed_int_pmc"}),
            ("deployed_int_vaccine", {"deployed_int_vaccine"}),
            ("deployed_int_irs", {"deployed_int_irs"}),
            ("deployed_int_std", {"deployed_int_std"}),
            ("deployed_int_rtss", {"deployed_int_rtss"}),
            ("deployed_int_pbo", {"deployed_int_pbo"}),
            ("deployed_int_ig2", {"deployed_int_ig2"}),
        ]
        for impact_ref, expected_columns in test_cases:
            with self.subTest(impact_ref=impact_ref):
                intervention = MockIntervention(impact_ref=impact_ref)
                result = self.provider._map_intervention(intervention)
                self.assertEqual(result, expected_columns)

    def test_empty_impact_ref_raises_mapping_error(self):
        intervention = MockIntervention(impact_ref="")
        with self.assertRaises(InterventionMappingError) as context:
            self.provider._map_intervention(intervention)
        self.assertIn("no impact_ref", str(context.exception))

    def test_unrecognised_impact_ref_raises_mapping_error(self):
        intervention = MockIntervention(impact_ref="unknown_column")
        with self.assertRaises(InterventionMappingError) as context:
            self.provider._map_intervention(intervention)
        self.assertIn("Unknown SwissTPH column", str(context.exception))

    def test_whitespace_is_stripped_from_impact_ref(self):
        intervention = MockIntervention(impact_ref="  deployed_int_smc  ")
        result = self.provider._map_intervention(intervention)
        self.assertEqual(result, {"deployed_int_smc"})

    def test_comma_separated_impact_ref_raises_mapping_error(self):
        intervention = MockIntervention(impact_ref="deployed_int_pbo,deployed_int_std")
        with self.assertRaises(InterventionMappingError):
            self.provider._map_intervention(intervention)


class SwissTPHAvailableImpactRefsTests(TestCase):
    def setUp(self):
        with patch("plugins.snt_malaria.providers.impact.swisstph.ensure_db_connection", return_value="default"):
            self.provider = SwissTPHImpactProvider(**_PROVIDER_KWARGS)

    def test_available_impact_refs_list_every_deployed_column_labelled_by_db_column(self):
        options = self.provider.get_available_impact_refs()
        self.assertEqual({option.ref for option in options}, KNOWN_DEPLOYED_COLUMNS)
        labels_by_ref = {option.ref: option.label for option in options}
        self.assertEqual(labels_by_ref["deployed_int_iccm"], "iCCM")
        self.assertEqual(labels_by_ref["deployed_int_smc"], "SMC")
        labels = [option.label for option in options]
        self.assertEqual(labels, sorted(labels, key=str.lower))

    def test_is_known_impact_ref_accepts_known_columns(self):
        self.assertTrue(self.provider.is_known_impact_ref("deployed_int_smc"))

    def test_is_known_impact_ref_rejects_unknown_columns(self):
        self.assertFalse(self.provider.is_known_impact_ref("deployed_int_unknown"))
        self.assertFalse(self.provider.is_known_impact_ref("deployed_int_pbo,deployed_int_std"))
        self.assertFalse(self.provider.is_known_impact_ref(""))


class SwissTPHBuildQueryFiltersTests(TestCase):
    def setUp(self):
        with patch("plugins.snt_malaria.providers.impact.swisstph.ensure_db_connection", return_value="default"):
            self.provider = SwissTPHImpactProvider(**_PROVIDER_KWARGS)

    def test_no_deployed_columns_all_false(self):
        filters = self.provider._build_query_filters(set())
        for column in KNOWN_DEPLOYED_COLUMNS:
            self.assertFalse(filters[column])

    def test_single_deployed_column(self):
        filters = self.provider._build_query_filters({"deployed_int_smc"})
        self.assertTrue(filters["deployed_int_smc"])
        self.assertFalse(filters["deployed_int_irs"])
        self.assertFalse(filters["deployed_int_std"])

    def test_multiple_deployed_columns(self):
        deployed = {"deployed_int_smc", "deployed_int_irs", "deployed_int_vaccine"}
        filters = self.provider._build_query_filters(deployed)
        self.assertTrue(filters["deployed_int_smc"])
        self.assertTrue(filters["deployed_int_irs"])
        self.assertTrue(filters["deployed_int_vaccine"])
        self.assertFalse(filters["deployed_int_iccm"])
        self.assertFalse(filters["deployed_int_std"])

    def test_each_column_is_independent(self):
        """Deploying one net type (e.g. PBO) should not affect other columns."""
        filters = self.provider._build_query_filters({"deployed_int_pbo"})
        self.assertTrue(filters["deployed_int_pbo"])
        self.assertFalse(filters["deployed_int_std"])
        self.assertFalse(filters["deployed_int_ig2"])


# ---------------------------------------------------------------------------
# Database-backed integration tests for match_impact_bulk
# ---------------------------------------------------------------------------

_SWISSTPH_MODELS = [SwissTPHImpactData]


def _baseline_deployed_fields():
    """Return SwissTPHImpactData kwargs with all deployed_int_* columns set to False."""
    return {col: False for col in KNOWN_DEPLOYED_COLUMNS}


def _deploy_fields(deployed_columns: set[str]) -> dict:
    """Return deployed_int_* kwargs with the given columns set to True."""
    fields = _baseline_deployed_fields()
    for col in deployed_columns:
        fields[col] = True
    return fields


class SwissTPHMatchImpactBulkTests(TestCase):
    """Integration tests for match_impact_bulk: org unit matching, EIR_CI-based
    confidence intervals, and edge cases.

    SwissTPHImpactData is unmanaged; we create the table in the default test
    database and patch ensure_db_connection to return 'default'.
    """

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        with connection.schema_editor() as schema_editor:
            for model in _SWISSTPH_MODELS:
                model._meta.managed = True
                schema_editor.create_model(model)

    @classmethod
    def tearDownClass(cls):
        with connection.schema_editor() as schema_editor:
            for model in reversed(_SWISSTPH_MODELS):
                schema_editor.delete_model(model)
        for model in _SWISSTPH_MODELS:
            model._meta.managed = False
        super().tearDownClass()

    def setUp(self):
        with patch(
            "plugins.snt_malaria.providers.impact.swisstph.ensure_db_connection",
            return_value="default",
        ):
            self.provider = SwissTPHImpactProvider(**_PROVIDER_KWARGS)

        deploy = _deploy_fields({"deployed_int_smc"})
        base = dict(admin_1="Bern", year=2025, age_group="allAges", n_host=50000.0, **deploy)

        # Seed 1 — three EIR_CI categories
        SwissTPHImpactData.objects.using("default").create(
            impact_index=1,
            seed=1,
            eir_ci="EIR_mean",
            n_uncomp=100.0,
            n_severe=10.0,
            t_uncomp=60.0,
            t_severe=6.0,
            prevalence_rate=0.05,
            expected_direct_deaths=1.0,
            **base,
        )
        SwissTPHImpactData.objects.using("default").create(
            impact_index=2,
            seed=1,
            eir_ci="EIR_lci",
            n_uncomp=80.0,
            n_severe=8.0,
            t_uncomp=50.0,
            t_severe=5.0,
            prevalence_rate=0.04,
            expected_direct_deaths=0.8,
            **base,
        )
        SwissTPHImpactData.objects.using("default").create(
            impact_index=3,
            seed=1,
            eir_ci="EIR_uci",
            n_uncomp=120.0,
            n_severe=12.0,
            t_uncomp=70.0,
            t_severe=7.0,
            prevalence_rate=0.06,
            expected_direct_deaths=1.2,
            **base,
        )
        # Seed 2 — three EIR_CI categories
        SwissTPHImpactData.objects.using("default").create(
            impact_index=4,
            seed=2,
            eir_ci="EIR_mean",
            n_uncomp=110.0,
            n_severe=12.0,
            t_uncomp=70.0,
            t_severe=8.0,
            prevalence_rate=0.06,
            expected_direct_deaths=1.5,
            **base,
        )
        SwissTPHImpactData.objects.using("default").create(
            impact_index=5,
            seed=2,
            eir_ci="EIR_lci",
            n_uncomp=90.0,
            n_severe=9.0,
            t_uncomp=60.0,
            t_severe=6.0,
            prevalence_rate=0.045,
            expected_direct_deaths=1.0,
            **base,
        )
        SwissTPHImpactData.objects.using("default").create(
            impact_index=6,
            seed=2,
            eir_ci="EIR_uci",
            n_uncomp=130.0,
            n_severe=14.0,
            t_uncomp=80.0,
            t_severe=9.0,
            prevalence_rate=0.07,
            expected_direct_deaths=2.0,
            **base,
        )

    def test_impact_mapping_used_for_matching(self):
        """When an impact mapping exists, its reference is used to match against admin_1."""
        org_unit = MockOrgUnit(id=1, name="Different Name", impact_reference="Bern")
        intervention = MockIntervention(impact_ref="deployed_int_smc")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[intervention],
            age_group="allAges",
        )

        self.assertIn(1, bulk.results)
        self.assertEqual(len(bulk.results[1]), 1)
        self.assertEqual(bulk.results[1][0].year, 2025)

    def test_name_fallback_when_no_mapping(self):
        """When no impact mapping exists, the org unit name is used."""
        org_unit = MockOrgUnit(id=1, name="Bern")
        intervention = MockIntervention(impact_ref="deployed_int_smc")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[intervention],
            age_group="allAges",
        )

        self.assertIn(1, bulk.results)
        self.assertEqual(len(bulk.results[1]), 1)

    def test_wrong_mapping_reports_org_unit_not_found(self):
        """A mapping reference that doesn't exist in the impact DB should appear in org_units_not_found."""
        org_unit = MockOrgUnit(id=1, name="Bern", impact_reference="Zurich")
        intervention = MockIntervention(impact_ref="deployed_int_smc")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[intervention],
            age_group="allAges",
        )

        self.assertEqual(len(bulk.warnings.org_units_not_found), 1)
        self.assertEqual(bulk.warnings.org_units_not_found[0].id, 1)
        self.assertEqual(bulk.results, {})

    def test_nonexistent_org_unit_reports_org_unit_not_found(self):
        """An org unit whose name doesn't exist in the impact DB should appear in org_units_not_found."""
        org_unit = MockOrgUnit(id=1, name="Nonexistent Canton")
        intervention = MockIntervention(impact_ref="deployed_int_smc")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[intervention],
            age_group="allAges",
        )

        self.assertEqual(len(bulk.warnings.org_units_not_found), 1)
        self.assertEqual(bulk.warnings.org_units_not_found[0].name, "Nonexistent Canton")
        self.assertEqual(bulk.results, {})

    def test_org_unit_exists_but_intervention_mix_unmatched(self):
        """An org unit that exists but has no data for the queried interventions appears in warnings."""
        org_unit = MockOrgUnit(id=1, name="Bern")
        intervention = MockIntervention(impact_ref="deployed_int_irs")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[intervention],
            age_group="allAges",
        )

        self.assertEqual(bulk.results, {})
        self.assertEqual(len(bulk.warnings.org_units_with_unmatched_interventions), 1)
        self.assertEqual(bulk.warnings.org_units_with_unmatched_interventions[0].name, "Bern")
        self.assertEqual(bulk.warnings.org_units_not_found, [])

    def test_ci_values_derived_from_eir_ci_column(self):
        """value/lower/upper come from averaging EIR_mean/EIR_lci/EIR_uci rows over seeds."""
        org_unit = MockOrgUnit(id=1, name="Bern")
        intervention = MockIntervention(impact_ref="deployed_int_smc")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[intervention],
            age_group="allAges",
        )

        self.assertEqual(len(bulk.results[1]), 1)
        result = bulk.results[1][0]

        # value = avg of EIR_mean seeds: (100+110)/2, (10+12)/2, ...
        self.assertAlmostEqual(result.number_uncomplicated_cases.value, 105.0)
        self.assertAlmostEqual(result.number_severe_cases.value, 11.0)
        self.assertAlmostEqual(result.prevalence_rate.value, 0.055)
        self.assertAlmostEqual(result.direct_deaths.value, 1.25)

        # lower = avg of EIR_lci seeds: (80+90)/2, (8+9)/2, ...
        self.assertAlmostEqual(result.number_uncomplicated_cases.lower, 85.0)
        self.assertAlmostEqual(result.number_severe_cases.lower, 8.5)
        self.assertAlmostEqual(result.prevalence_rate.lower, 0.0425)
        self.assertAlmostEqual(result.direct_deaths.lower, 0.9)

        # upper = avg of EIR_uci seeds: (120+130)/2, (12+14)/2, ...
        self.assertAlmostEqual(result.number_uncomplicated_cases.upper, 125.0)
        self.assertAlmostEqual(result.number_severe_cases.upper, 13.0)
        self.assertAlmostEqual(result.prevalence_rate.upper, 0.065)
        self.assertAlmostEqual(result.direct_deaths.upper, 1.6)

        self.assertAlmostEqual(result.population, 50000.0)

        # incidences per 1,000 people: cases / 50
        self.assertAlmostEqual(result.incidence.value, (105.0 + 11.0) / 50)
        self.assertAlmostEqual(result.uncomplicated_incidence.lower, 85.0 / 50)
        self.assertAlmostEqual(result.severe_incidence.upper, 13.0 / 50)

    def _match_bern(self, provider):
        bulk = provider.match_impact_bulk(
            [MockOrgUnit(id=1, name="Bern")],
            interventions=[MockIntervention(impact_ref="deployed_int_smc")],
            age_group="allAges",
        )
        return bulk.results[1][0]

    def _treated_cases_provider(self):
        with patch(
            "plugins.snt_malaria.providers.impact.swisstph.ensure_db_connection",
            return_value="default",
        ):
            return SwissTPHImpactProvider(**{**_PROVIDER_KWARGS, "config": {"use_treated_cases": True}})

    def test_number_cases_sums_all_uncomplicated_and_severe_episodes_by_default(self):
        result = self._match_bern(self.provider)

        self.assertAlmostEqual(result.number_cases.value, (100 + 110) / 2 + (10 + 12) / 2)
        self.assertAlmostEqual(result.number_cases.lower, (80 + 90) / 2 + (8 + 9) / 2)
        self.assertAlmostEqual(result.number_cases.upper, (120 + 130) / 2 + (12 + 14) / 2)

    def test_use_treated_cases_counts_treated_episodes_for_case_metrics(self):
        """Uncomplicated, severe and total cases switch to tUncomp/tSevere; other metrics are unchanged."""
        default_result = self._match_bern(self.provider)
        result = self._match_bern(self._treated_cases_provider())

        self.assertAlmostEqual(result.number_uncomplicated_cases.value, (60 + 70) / 2)
        self.assertAlmostEqual(result.number_uncomplicated_cases.lower, (50 + 60) / 2)
        self.assertAlmostEqual(result.number_uncomplicated_cases.upper, (70 + 80) / 2)
        self.assertAlmostEqual(result.number_severe_cases.value, (6 + 8) / 2)
        self.assertAlmostEqual(result.number_severe_cases.lower, (5 + 6) / 2)
        self.assertAlmostEqual(result.number_severe_cases.upper, (7 + 9) / 2)
        self.assertAlmostEqual(result.number_cases.value, (60 + 70) / 2 + (6 + 8) / 2)
        self.assertAlmostEqual(result.number_cases.lower, (50 + 60) / 2 + (5 + 6) / 2)
        self.assertAlmostEqual(result.number_cases.upper, (70 + 80) / 2 + (7 + 9) / 2)
        self.assertEqual(result.prevalence_rate, default_result.prevalence_rate)
        self.assertEqual(result.direct_deaths, default_result.direct_deaths)

    def test_meta_annotates_case_metrics_for_the_configured_case_counting(self):
        annotated_metrics = {"number_cases", "incidence", "severe_incidence"}
        default_meta = self.provider.get_meta()
        treated_meta = self._treated_cases_provider().get_meta()

        self.assertEqual(default_meta, SwissTPHImpactProvider.meta)
        self.assertEqual(treated_meta, SwissTPHImpactProvider.treated_cases_meta)
        self.assertEqual(set(default_meta.metric_annotations), annotated_metrics)
        self.assertEqual(set(treated_meta.metric_annotations), annotated_metrics | {"number_severe_cases"})
        self.assertEqual(treated_meta.provider_key, "swisstph")

    def test_duplicate_rows_are_averaged_transparently(self):
        """Identical duplicate rows (e.g. from different scenario_names) are absorbed by Avg."""
        deploy = _deploy_fields({"deployed_int_smc"})
        base = dict(admin_1="Geneva", year=2025, age_group="allAges", n_host=50000.0, **deploy)

        SwissTPHImpactData.objects.using("default").create(
            impact_index=100,
            seed=1,
            eir_ci="EIR_mean",
            scenario_name="bau",
            n_uncomp=100.0,
            n_severe=10.0,
            prevalence_rate=0.05,
            expected_direct_deaths=1.0,
            **base,
        )
        SwissTPHImpactData.objects.using("default").create(
            impact_index=101,
            seed=1,
            eir_ci="EIR_mean",
            scenario_name="nsp",
            n_uncomp=100.0,
            n_severe=10.0,
            prevalence_rate=0.05,
            expected_direct_deaths=1.0,
            **base,
        )

        org_unit = MockOrgUnit(id=1, name="Geneva")
        intervention = MockIntervention(impact_ref="deployed_int_smc")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[intervention],
            age_group="allAges",
        )

        result = bulk.results[1][0]
        self.assertAlmostEqual(result.number_uncomplicated_cases.value, 100.0)
        self.assertAlmostEqual(result.number_severe_cases.value, 10.0)

    def test_missing_eir_ci_categories_yield_none_bounds(self):
        """When only EIR_mean rows exist, lower and upper should be None."""
        deploy = _deploy_fields({"deployed_int_smc"})
        base = dict(admin_1="Geneva", year=2025, age_group="allAges", n_host=50000.0, **deploy)

        SwissTPHImpactData.objects.using("default").create(
            impact_index=200,
            seed=1,
            eir_ci="EIR_mean",
            n_uncomp=100.0,
            n_severe=10.0,
            prevalence_rate=0.05,
            expected_direct_deaths=1.0,
            **base,
        )

        org_unit = MockOrgUnit(id=1, name="Geneva")
        intervention = MockIntervention(impact_ref="deployed_int_smc")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[intervention],
            age_group="allAges",
        )

        result = bulk.results[1][0]
        self.assertAlmostEqual(result.number_uncomplicated_cases.value, 100.0)
        self.assertIsNone(result.number_uncomplicated_cases.lower)
        self.assertIsNone(result.number_uncomplicated_cases.upper)
        self.assertAlmostEqual(result.number_severe_cases.value, 10.0)
        self.assertIsNone(result.number_severe_cases.lower)
        self.assertIsNone(result.number_severe_cases.upper)

    def test_rows_without_eir_ci_are_excluded(self):
        """Rows with eir_ci=NULL or an unrecognised value are not included."""
        deploy = _deploy_fields({"deployed_int_smc"})
        base = dict(admin_1="Geneva", year=2025, age_group="allAges", n_host=50000.0, **deploy)

        SwissTPHImpactData.objects.using("default").create(
            impact_index=300,
            seed=1,
            eir_ci=None,
            n_uncomp=999.0,
            n_severe=999.0,
            prevalence_rate=0.99,
            expected_direct_deaths=99.0,
            **base,
        )
        SwissTPHImpactData.objects.using("default").create(
            impact_index=301,
            seed=1,
            eir_ci="EIR_mean",
            n_uncomp=100.0,
            n_severe=10.0,
            prevalence_rate=0.05,
            expected_direct_deaths=1.0,
            **base,
        )

        org_unit = MockOrgUnit(id=1, name="Geneva")
        intervention = MockIntervention(impact_ref="deployed_int_smc")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[intervention],
            age_group="allAges",
        )

        result = bulk.results[1][0]
        self.assertAlmostEqual(result.number_uncomplicated_cases.value, 100.0)
        self.assertIsNone(result.number_uncomplicated_cases.lower)
        self.assertIsNone(result.number_uncomplicated_cases.upper)


class SwissTPHCustomConfigTests(TestCase):
    """Tests for configurable EIR_CI values and admin_field (e.g. CMR-style config)."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        with connection.schema_editor() as schema_editor:
            for model in _SWISSTPH_MODELS:
                model._meta.managed = True
                schema_editor.create_model(model)

    @classmethod
    def tearDownClass(cls):
        with connection.schema_editor() as schema_editor:
            for model in reversed(_SWISSTPH_MODELS):
                schema_editor.delete_model(model)
        for model in _SWISSTPH_MODELS:
            model._meta.managed = False
        super().tearDownClass()

    def setUp(self):
        with patch(
            "plugins.snt_malaria.providers.impact.swisstph.ensure_db_connection",
            return_value="default",
        ):
            self.provider = SwissTPHImpactProvider(**_CMR_PROVIDER_KWARGS)

        deploy = _deploy_fields({"deployed_int_smc"})
        base = dict(admin_2="Douala", year=2025, age_group="allAges", n_host=40000.0, **deploy)

        SwissTPHImpactData.objects.using("default").create(
            impact_index=1,
            seed=1,
            eir_ci="middle",
            n_uncomp=200.0,
            n_severe=20.0,
            prevalence_rate=0.10,
            expected_direct_deaths=2.0,
            **base,
        )
        SwissTPHImpactData.objects.using("default").create(
            impact_index=2,
            seed=1,
            eir_ci="low",
            n_uncomp=160.0,
            n_severe=16.0,
            prevalence_rate=0.08,
            expected_direct_deaths=1.6,
            **base,
        )
        SwissTPHImpactData.objects.using("default").create(
            impact_index=3,
            seed=1,
            eir_ci="high",
            n_uncomp=240.0,
            n_severe=24.0,
            prevalence_rate=0.12,
            expected_direct_deaths=2.4,
            **base,
        )

    def test_custom_eir_ci_values_and_admin_field(self):
        """Provider respects eir_ci_mean/lower/upper and admin_field from config."""
        org_unit = MockOrgUnit(id=1, name="Douala")
        intervention = MockIntervention(impact_ref="deployed_int_smc")

        bulk = self.provider.match_impact_bulk(
            [org_unit],
            interventions=[intervention],
            age_group="allAges",
        )

        self.assertIn(1, bulk.results)
        result = bulk.results[1][0]
        self.assertAlmostEqual(result.number_uncomplicated_cases.value, 200.0)
        self.assertAlmostEqual(result.number_uncomplicated_cases.lower, 160.0)
        self.assertAlmostEqual(result.number_uncomplicated_cases.upper, 240.0)
        self.assertAlmostEqual(result.population, 40000.0)

    def test_default_eir_ci_values_are_original_swisstph(self):
        """Without config overrides, the defaults match the original SwissTPH values."""
        with patch(
            "plugins.snt_malaria.providers.impact.swisstph.ensure_db_connection",
            return_value="default",
        ):
            provider = SwissTPHImpactProvider(**_PROVIDER_KWARGS)

        self.assertEqual(provider._admin_field, "admin_1")
        self.assertEqual(provider._eir_ci_mean, "EIR_mean")
        self.assertEqual(provider._eir_ci_lower, "EIR_lci")
        self.assertEqual(provider._eir_ci_upper, "EIR_uci")
