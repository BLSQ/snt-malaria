from unittest import mock
from unittest.mock import Mock

from iaso.models import OrgUnit, OrgUnitType
from plugins.snt_malaria.providers.impact.base import (
    BulkMatchResult,
    ImpactMetricWithConfidenceInterval,
    ImpactResult,
    MatchResult,
    MatchWarnings,
    OrgUnitRef,
)
from plugins.snt_malaria.services.impact import (
    ImpactIssue,
    ImpactIssueKind,
    ImpactService,
    InterventionRef,
    OrgUnitImpactMetrics,
    _aggregate_metrics,
)
from plugins.snt_malaria.tests.common_base import SNTMalariaTestCase


def _metric(value=None, lower=None, upper=None):
    return ImpactMetricWithConfidenceInterval(value=value, lower=lower, upper=upper)


class AggregateMetricsTestCase(SNTMalariaTestCase):
    """Tests for _aggregate_metrics module-level function."""

    def test_sums_number_cases_number_severe_cases_and_direct_deaths(self):
        metrics = [
            OrgUnitImpactMetrics(
                org_unit_id=1,
                org_unit_name="OU1",
                number_cases=_metric(100.0),
                number_severe_cases=_metric(10.0),
                direct_deaths=_metric(2.0),
            ),
            OrgUnitImpactMetrics(
                org_unit_id=2,
                org_unit_name="OU2",
                number_cases=_metric(50.0),
                number_severe_cases=_metric(5.0),
                direct_deaths=_metric(1.0),
            ),
        ]
        result = _aggregate_metrics(metrics)
        self.assertEqual(result.number_cases.value, 150.0)
        self.assertEqual(result.number_severe_cases.value, 15.0)
        self.assertEqual(result.direct_deaths.value, 3.0)

    def test_sums_number_uncomplicated_cases_and_keeps_missing_values_empty(self):
        """Uncomplicated cases are summed; entries from providers without the metric don't contribute."""
        metrics = [
            OrgUnitImpactMetrics(org_unit_id=1, number_uncomplicated_cases=_metric(80.0, 70.0, 90.0)),
            OrgUnitImpactMetrics(org_unit_id=2, number_uncomplicated_cases=_metric(20.0, 15.0, 25.0)),
            OrgUnitImpactMetrics(org_unit_id=3),
        ]
        result = _aggregate_metrics(metrics)
        self.assertEqual(result.number_uncomplicated_cases.value, 100.0)
        self.assertEqual(result.number_uncomplicated_cases.lower, 85.0)
        self.assertEqual(result.number_uncomplicated_cases.upper, 115.0)

    def test_number_uncomplicated_cases_stays_empty_when_no_entry_provides_it(self):
        metrics = [OrgUnitImpactMetrics(org_unit_id=1, number_cases=_metric(100.0))]
        self.assertIsNone(_aggregate_metrics(metrics).number_uncomplicated_cases.value)

    def test_weights_incidences_by_population(self):
        metrics = [
            OrgUnitImpactMetrics(
                org_unit_id=1,
                population=1000.0,
                incidence=_metric(300.0, 200.0, 400.0),
                uncomplicated_incidence=_metric(290.0),
                severe_incidence=_metric(10.0),
            ),
            OrgUnitImpactMetrics(
                org_unit_id=2,
                population=3000.0,
                incidence=_metric(100.0, 80.0, 120.0),
                uncomplicated_incidence=_metric(98.0),
                severe_incidence=_metric(2.0),
            ),
        ]
        result = _aggregate_metrics(metrics)
        self.assertAlmostEqual(result.incidence.value, 150.0)
        self.assertAlmostEqual(result.incidence.lower, 110.0)
        self.assertAlmostEqual(result.incidence.upper, 190.0)
        self.assertAlmostEqual(result.uncomplicated_incidence.value, 146.0)
        self.assertAlmostEqual(result.severe_incidence.value, 4.0)

    def test_incidence_stays_empty_when_no_entry_provides_it(self):
        metrics = [OrgUnitImpactMetrics(org_unit_id=1, population=1000.0, incidence=_metric(300.0))]
        self.assertIsNone(_aggregate_metrics(metrics).uncomplicated_incidence.value)

    def test_averages_prevalence_rate(self):
        metrics = [
            OrgUnitImpactMetrics(
                org_unit_id=1,
                org_unit_name="OU1",
                prevalence_rate=_metric(0.04),
            ),
            OrgUnitImpactMetrics(
                org_unit_id=2,
                org_unit_name="OU2",
                prevalence_rate=_metric(0.06),
            ),
        ]
        result = _aggregate_metrics(metrics)
        self.assertEqual(result.prevalence_rate.value, 0.05)

    def test_weights_prevalence_rate_by_population(self):
        metrics = [
            OrgUnitImpactMetrics(org_unit_id=1, population=1000.0, prevalence_rate=_metric(0.04)),
            OrgUnitImpactMetrics(org_unit_id=2, population=3000.0, prevalence_rate=_metric(0.08)),
        ]
        result = _aggregate_metrics(metrics)
        self.assertAlmostEqual(result.prevalence_rate.value, 0.07)

    def test_averages_prevalence_rate_plainly_when_a_population_is_missing(self):
        metrics = [
            OrgUnitImpactMetrics(org_unit_id=1, population=1000.0, prevalence_rate=_metric(0.04)),
            OrgUnitImpactMetrics(org_unit_id=2, prevalence_rate=_metric(0.08)),
        ]
        result = _aggregate_metrics(metrics)
        self.assertAlmostEqual(result.prevalence_rate.value, 0.06)

    def test_weights_each_prevalence_band_only_by_entries_that_have_it(self):
        metrics = [
            OrgUnitImpactMetrics(org_unit_id=1, population=1000.0, prevalence_rate=_metric(0.04, 0.03, 0.05)),
            OrgUnitImpactMetrics(org_unit_id=2, population=3000.0, prevalence_rate=_metric(0.08, upper=0.10)),
        ]
        result = _aggregate_metrics(metrics)
        self.assertAlmostEqual(result.prevalence_rate.value, 0.07)
        self.assertAlmostEqual(result.prevalence_rate.lower, 0.03)
        self.assertAlmostEqual(result.prevalence_rate.upper, 0.0875)

    def test_empty_list_returns_default_metrics(self):
        result = _aggregate_metrics([])
        self.assertIsNone(result.number_cases.value)
        self.assertIsNone(result.number_severe_cases.value)
        self.assertIsNone(result.direct_deaths.value)
        self.assertIsNone(result.prevalence_rate.value)

    def test_single_entry_with_none_prevalence_returns_default_prevalence(self):
        metrics = [
            OrgUnitImpactMetrics(
                org_unit_id=1,
                org_unit_name="OU1",
                number_cases=_metric(100.0),
                prevalence_rate=_metric(None),
            ),
        ]
        result = _aggregate_metrics(metrics)
        self.assertEqual(result.number_cases.value, 100.0)
        self.assertIsNone(result.prevalence_rate.value)


class ImpactServiceGetScenarioImpactTestCase(SNTMalariaTestCase):
    """Tests for ImpactService.get_scenario_impact with mocked provider."""

    auto_create_account = False

    def setUp(self):
        super().setUp()
        self.account, self.source, self.version, self.project = self.create_account_datasource_version_project(
            "source", "Impact Service Account", "project"
        )
        self.user = self.create_user_with_profile(username="impact_service_user", account=self.account)

        self.scenario = self.create_snt_scenario(
            self.account, self.user, name="Test Scenario", start_year=2025, end_year=2027
        )

        self.int_category = self.create_snt_intervention_category(
            account=self.account, created_by=self.user, name="Chemoprevention"
        )
        self.intervention1 = self.create_snt_intervention(
            intervention_category=self.int_category, created_by=self.user, name="SMC", code="smc", impact_ref="smc"
        )
        self.intervention2 = self.create_snt_intervention(
            intervention_category=self.int_category, created_by=self.user, name="IPTp", code="iptp", impact_ref="iptp"
        )

        self.org_unit_type = OrgUnitType.objects.create(name="DISTRICT", organization=self.account.organization)
        self.org_unit_type.projects.set([self.project])

        self.district1 = OrgUnit.objects.create(
            org_unit_type=self.org_unit_type,
            name="District 1",
            version=self.version,
            validation_status=OrgUnit.VALIDATION_VALID,
        )
        self.district2 = OrgUnit.objects.create(
            org_unit_type=self.org_unit_type,
            name="District 2",
            version=self.version,
            validation_status=OrgUnit.VALIDATION_VALID,
        )
        self.district3 = OrgUnit.objects.create(
            org_unit_type=self.org_unit_type,
            name="District 3",
            version=self.version,
            validation_status=OrgUnit.VALIDATION_VALID,
        )

        self.create_snt_assignment(self.scenario, self.district1, self.intervention1, self.user)
        self.create_snt_assignment(self.scenario, self.district2, self.intervention1, self.user)
        self.create_snt_assignment(self.scenario, self.district3, self.intervention1, self.user)
        self.create_snt_assignment(self.scenario, self.district3, self.intervention2, self.user)

    def _make_impact_results(self):
        """Return a dict of org_unit_id -> [ImpactResult] with distinct values per district and year."""
        return {
            self.district1.id: [
                ImpactResult(
                    year=2025,
                    population=1000.0,
                    number_cases=_metric(100.0),
                    incidence=_metric(100.0),
                    number_severe_cases=_metric(10.0),
                    prevalence_rate=_metric(0.04),
                    direct_deaths=_metric(2.0),
                ),
                ImpactResult(
                    year=2026,
                    population=1100.0,
                    number_cases=_metric(110.0),
                    incidence=_metric(200.0),
                    number_severe_cases=_metric(11.0),
                    prevalence_rate=_metric(0.05),
                    direct_deaths=_metric(3.0),
                ),
            ],
            self.district2.id: [
                ImpactResult(
                    year=2025,
                    population=2000.0,
                    number_cases=_metric(200.0),
                    incidence=_metric(150.0),
                    number_severe_cases=_metric(20.0),
                    prevalence_rate=_metric(0.06),
                    direct_deaths=_metric(4.0),
                ),
                ImpactResult(
                    year=2026,
                    population=2100.0,
                    number_cases=_metric(210.0),
                    incidence=_metric(250.0),
                    number_severe_cases=_metric(21.0),
                    prevalence_rate=_metric(0.07),
                    direct_deaths=_metric(5.0),
                ),
            ],
            self.district3.id: [
                ImpactResult(
                    year=2025,
                    population=3000.0,
                    number_cases=_metric(300.0),
                    incidence=_metric(50.0),
                    number_severe_cases=_metric(30.0),
                    prevalence_rate=_metric(0.08),
                    direct_deaths=_metric(6.0),
                ),
                ImpactResult(
                    year=2026,
                    population=3100.0,
                    number_cases=_metric(310.0),
                    incidence=_metric(60.0),
                    number_severe_cases=_metric(31.0),
                    prevalence_rate=_metric(0.09),
                    direct_deaths=_metric(7.0),
                ),
            ],
        }

    def _make_provider_mock(self, supports_bulk, warnings=None):
        """Build a mock provider wired with realistic per-org-unit results."""
        results_by_ou = self._make_impact_results()
        mock_provider = Mock()
        mock_provider.supports_bulk = supports_bulk
        mock_provider.is_known_impact_ref.side_effect = lambda impact_ref: impact_ref in {"smc", "iptp"}
        mock_provider.get_year_range.return_value = (2025, 2027)

        w = warnings or MatchWarnings()

        mock_provider.match_impact.side_effect = lambda org_unit, **kw: MatchResult(
            results=results_by_ou[org_unit.id],
            warnings=w,
        )
        mock_provider.match_impact_bulk.side_effect = lambda org_units, **kw: BulkMatchResult(
            results={ou.id: results_by_ou[ou.id] for ou in org_units},
            warnings=w,
        )
        return mock_provider

    def _assert_scenario_impact(self, result):
        """Shared assertions on a ScenarioImpactMetrics produced from _make_impact_results."""
        self.assertEqual(result.scenario_id, self.scenario.id)

        # -- Top-level aggregation (3 districts x 2 years = 6 entries) --
        # cases: 600 + 630 = 1230, severe: 60 + 63 = 123, deaths: 12 + 15 = 27
        # prevalence weighted by population: (40+120+240+55+147+279) / (1000+2000+3000+1100+2100+3100)
        self.assertEqual(result.number_cases.value, 1230.0)
        self.assertEqual(result.number_severe_cases.value, 123.0)
        self.assertAlmostEqual(result.prevalence_rate.value, 881 / 12300)
        self.assertEqual(result.direct_deaths.value, 27.0)
        # incidence weighted by population: (100*1000+200*1100+150*2000+250*2100+50*3000+60*3100) / 12300
        self.assertAlmostEqual(result.incidence.value, 1_481_000 / 12300)

        # -- by_year breakdown --
        self.assertEqual(len(result.by_year), 2)

        year_2025 = result.by_year[0]
        self.assertEqual(year_2025.year, 2025)
        self.assertEqual(year_2025.number_cases.value, 600.0)
        self.assertEqual(year_2025.number_severe_cases.value, 60.0)
        self.assertAlmostEqual(year_2025.prevalence_rate.value, (40 + 120 + 240) / 6000)
        self.assertEqual(year_2025.direct_deaths.value, 12.0)

        self.assertEqual(len(year_2025.org_units), 3)
        ou_2025 = {ou.org_unit_id: ou for ou in year_2025.org_units}
        self.assertEqual(ou_2025[self.district1.id].number_cases.value, 100.0)
        self.assertEqual(ou_2025[self.district1.id].incidence.value, 100.0)
        self.assertEqual(ou_2025[self.district2.id].number_cases.value, 200.0)
        self.assertEqual(ou_2025[self.district3.id].number_cases.value, 300.0)

        year_2026 = result.by_year[1]
        self.assertEqual(year_2026.year, 2026)
        self.assertEqual(year_2026.number_cases.value, 630.0)
        self.assertEqual(year_2026.number_severe_cases.value, 63.0)
        self.assertAlmostEqual(year_2026.prevalence_rate.value, (55 + 147 + 279) / 6300)
        self.assertEqual(year_2026.direct_deaths.value, 15.0)

        self.assertEqual(len(year_2026.org_units), 3)
        ou_2026 = {ou.org_unit_id: ou for ou in year_2026.org_units}
        self.assertEqual(ou_2026[self.district1.id].number_cases.value, 110.0)
        self.assertEqual(ou_2026[self.district2.id].number_cases.value, 210.0)
        self.assertEqual(ou_2026[self.district3.id].number_cases.value, 310.0)

        # -- org_units across years --
        self.assertEqual(len(result.org_units), 3)
        agg = {ou.org_unit_id: ou for ou in result.org_units}

        # District 1: cases 100+110=210, prevalence (0.04*1000 + 0.05*1100) / 2100
        self.assertEqual(agg[self.district1.id].number_cases.value, 210.0)
        self.assertEqual(agg[self.district1.id].number_severe_cases.value, 21.0)
        self.assertAlmostEqual(agg[self.district1.id].prevalence_rate.value, 95 / 2100)
        self.assertEqual(agg[self.district1.id].direct_deaths.value, 5.0)
        # incidence (100*1000 + 200*1100) / 2100
        self.assertAlmostEqual(agg[self.district1.id].incidence.value, 320_000 / 2100)

        # District 2: cases 200+210=410, prevalence (0.06*2000 + 0.07*2100) / 4100
        self.assertEqual(agg[self.district2.id].number_cases.value, 410.0)
        self.assertEqual(agg[self.district2.id].number_severe_cases.value, 41.0)
        self.assertAlmostEqual(agg[self.district2.id].prevalence_rate.value, 267 / 4100)
        self.assertEqual(agg[self.district2.id].direct_deaths.value, 9.0)

        # District 3: cases 300+310=610, prevalence (0.08*3000 + 0.09*3100) / 6100
        self.assertEqual(agg[self.district3.id].number_cases.value, 610.0)
        self.assertEqual(agg[self.district3.id].number_severe_cases.value, 61.0)
        self.assertAlmostEqual(agg[self.district3.id].prevalence_rate.value, 519 / 6100)
        self.assertEqual(agg[self.district3.id].direct_deaths.value, 13.0)

        self.assertEqual(result.issues, [])

    def test_service_calls_match_impact_bulk(self):
        """Test that the service calls match_impact_bulk with correct grouping and produces correct outcomes."""
        mock_provider = self._make_provider_mock(supports_bulk=True)

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        mock_provider.match_impact_bulk.assert_has_calls(
            [
                mock.call(
                    org_units=[self.district1, self.district2],
                    interventions=[self.intervention1],
                    age_group="under5",
                    year_from=2025,
                    year_to=2027,
                ),
                mock.call(
                    org_units=[self.district3],
                    interventions=[self.intervention1, self.intervention2],
                    age_group="under5",
                    year_from=2025,
                    year_to=2027,
                ),
            ]
        )
        mock_provider.match_impact.assert_not_called()
        self._assert_scenario_impact(result)

    def test_org_unit_ids_restrict_impact_to_selected_districts(self):
        mock_provider = self._make_provider_mock(supports_bulk=True)

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(
            self.scenario,
            age_group="under5",
            year_from=2025,
            year_to=2027,
            org_unit_ids=[self.district1.id, self.district3.id],
        )

        mock_provider.match_impact_bulk.assert_has_calls(
            [
                mock.call(
                    org_units=[self.district1],
                    interventions=[self.intervention1],
                    age_group="under5",
                    year_from=2025,
                    year_to=2027,
                ),
                mock.call(
                    org_units=[self.district3],
                    interventions=[self.intervention1, self.intervention2],
                    age_group="under5",
                    year_from=2025,
                    year_to=2027,
                ),
            ]
        )
        self.assertEqual(result.number_cases.value, 820.0)
        self.assertEqual(result.by_year[0].number_cases.value, 400.0)
        self.assertAlmostEqual(result.by_year[0].prevalence_rate.value, (40 + 240) / 4000)
        self.assertEqual(
            {ou.org_unit_id for ou in result.org_units},
            {self.district1.id, self.district3.id},
        )

    def test_service_calls_match_impact(self):
        """Test that the service calls match_impact individually for each org unit and produces correct outcomes."""
        mock_provider = self._make_provider_mock(supports_bulk=False)

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        mock_provider.match_impact.assert_has_calls(
            [
                mock.call(
                    org_unit=self.district1,
                    interventions=[self.intervention1],
                    age_group="under5",
                    year_from=2025,
                    year_to=2027,
                ),
                mock.call(
                    org_unit=self.district2,
                    interventions=[self.intervention1],
                    age_group="under5",
                    year_from=2025,
                    year_to=2027,
                ),
                mock.call(
                    org_unit=self.district3,
                    interventions=[self.intervention1, self.intervention2],
                    age_group="under5",
                    year_from=2025,
                    year_to=2027,
                ),
            ]
        )
        mock_provider.match_impact_bulk.assert_not_called()
        self._assert_scenario_impact(result)

    def test_warnings_propagated_bulk(self):
        """Not-found warnings from the provider should appear on the final ScenarioImpactMetrics."""
        warnings = MatchWarnings(org_units_not_found=[OrgUnitRef(id=self.district1.id, name=self.district1.name)])
        mock_provider = self._make_provider_mock(supports_bulk=True, warnings=warnings)

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        self.assertEqual(
            result.issues,
            [
                ImpactIssue(
                    kind=ImpactIssueKind.ORG_UNITS_NOT_FOUND,
                    org_units=[OrgUnitRef(id=self.district1.id, name=self.district1.name)],
                )
            ],
        )

    def _issues_of_kind(self, result, kind):
        return [issue for issue in result.issues if issue.kind == kind]

    def _expected_unmatched_mixes(self):
        return [
            ImpactIssue(
                kind=ImpactIssueKind.UNMATCHED_INTERVENTION_MIX,
                interventions=[
                    InterventionRef(id=self.intervention2.id, name="IPTp"),
                    InterventionRef(id=self.intervention1.id, name="SMC"),
                ],
                org_units=[OrgUnitRef(id=self.district3.id, name="District 3")],
            ),
            ImpactIssue(
                kind=ImpactIssueKind.UNMATCHED_INTERVENTION_MIX,
                interventions=[InterventionRef(id=self.intervention1.id, name="SMC")],
                org_units=[OrgUnitRef(id=self.district2.id, name="District 2")],
            ),
        ]

    def _unmatched_warnings_for(self, org_units):
        unmatched = [ou for ou in org_units if ou.id in {self.district2.id, self.district3.id}]
        return MatchWarnings(
            org_units_with_unmatched_interventions=[OrgUnitRef(id=ou.id, name=ou.name) for ou in unmatched]
        )

    def test_unmatched_org_units_are_grouped_by_intervention_mix_bulk(self):
        mock_provider = self._make_provider_mock(supports_bulk=True)
        mock_provider.match_impact_bulk.side_effect = lambda org_units, **kw: BulkMatchResult(
            warnings=self._unmatched_warnings_for(org_units)
        )

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        self.assertEqual(result.issues, self._expected_unmatched_mixes())

    def test_unmatched_org_units_are_grouped_by_intervention_mix_individual(self):
        mock_provider = self._make_provider_mock(supports_bulk=False)
        mock_provider.match_impact.side_effect = lambda org_unit, **kw: MatchResult(
            warnings=self._unmatched_warnings_for([org_unit])
        )

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        self.assertEqual(result.issues, self._expected_unmatched_mixes())

    def test_unmatched_mixes_are_ordered_by_number_of_org_units(self):
        mock_provider = self._make_provider_mock(supports_bulk=False)
        mock_provider.match_impact.side_effect = lambda org_unit, **kw: MatchResult(
            warnings=MatchWarnings(
                org_units_with_unmatched_interventions=[OrgUnitRef(id=org_unit.id, name=org_unit.name)]
            )
        )

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        self.assertEqual(
            [[ou.id for ou in issue.org_units] for issue in result.issues],
            [[self.district1.id, self.district2.id], [self.district3.id]],
        )

    def test_warnings_propagated_individual(self):
        """Warnings from match_impact should appear on the final ScenarioImpactMetrics."""
        warnings = MatchWarnings(
            org_units_not_found=[OrgUnitRef(id=self.district3.id, name=self.district3.name)],
        )
        mock_provider = self._make_provider_mock(supports_bulk=False, warnings=warnings)

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        [not_found] = self._issues_of_kind(result, ImpactIssueKind.ORG_UNITS_NOT_FOUND)
        self.assertIn(self.district3.id, {ou.id for ou in not_found.org_units})

    def test_interventions_without_usable_impact_ref_are_left_out_of_the_mix(self):
        """Interventions with an empty or unknown impact_ref are not sent to the provider and are reported."""
        no_ref = self.create_snt_intervention(
            intervention_category=self.int_category, created_by=self.user, name="PMC", code="pmc", impact_ref=""
        )
        unknown_ref = self.create_snt_intervention(
            intervention_category=self.int_category, created_by=self.user, name="LSM", code="lsm", impact_ref="lsm"
        )
        self.create_snt_assignment(self.scenario, self.district1, no_ref, self.user)
        self.create_snt_assignment(self.scenario, self.district3, no_ref, self.user)
        self.create_snt_assignment(self.scenario, self.district2, unknown_ref, self.user)
        mock_provider = self._make_provider_mock(supports_bulk=True)

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        mock_provider.match_impact_bulk.assert_has_calls(
            [
                mock.call(
                    org_units=[self.district1, self.district2],
                    interventions=[self.intervention1],
                    age_group="under5",
                    year_from=2025,
                    year_to=2027,
                ),
                mock.call(
                    org_units=[self.district3],
                    interventions=[self.intervention1, self.intervention2],
                    age_group="under5",
                    year_from=2025,
                    year_to=2027,
                ),
            ]
        )
        self.assertEqual(
            result.issues,
            [
                ImpactIssue(
                    kind=ImpactIssueKind.INTERVENTION_WITHOUT_IMPACT_REF,
                    interventions=[InterventionRef(id=unknown_ref.id, name="LSM")],
                    org_units=[OrgUnitRef(id=self.district2.id, name="District 2")],
                ),
                ImpactIssue(
                    kind=ImpactIssueKind.INTERVENTION_WITHOUT_IMPACT_REF,
                    interventions=[InterventionRef(id=no_ref.id, name="PMC")],
                    org_units=[
                        OrgUnitRef(id=self.district1.id, name="District 1"),
                        OrgUnitRef(id=self.district3.id, name="District 3"),
                    ],
                ),
            ],
        )

    def test_org_unit_without_any_usable_impact_ref_is_matched_with_an_empty_mix(self):
        """An org unit whose interventions all lack a usable impact_ref is still looked up, with no interventions."""
        self.intervention1.impact_ref = ""
        self.intervention1.save()
        mock_provider = self._make_provider_mock(supports_bulk=False)

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        mock_provider.match_impact.assert_any_call(
            org_unit=self.district1,
            interventions=[],
            age_group="under5",
            year_from=2025,
            year_to=2027,
        )
        mock_provider.match_impact.assert_any_call(
            org_unit=self.district3,
            interventions=[self.intervention2],
            age_group="under5",
            year_from=2025,
            year_to=2027,
        )
        self.assertEqual([issue.interventions[0].id for issue in result.issues], [self.intervention1.id])

    def test_provider_is_asked_once_per_distinct_impact_ref(self):
        mock_provider = self._make_provider_mock(supports_bulk=True)

        ImpactService(provider=mock_provider).get_scenario_impact(
            self.scenario, age_group="under5", year_from=2025, year_to=2027
        )

        self.assertEqual(
            sorted(call.args[0] for call in mock_provider.is_known_impact_ref.call_args_list), ["iptp", "smc"]
        )

    def test_org_units_without_any_usable_impact_ref_are_not_reported_as_unmatched_mix(self):
        """An empty mix is already covered by the left-out interventions, so it is not reported as unmatched."""
        self.intervention1.impact_ref = ""
        self.intervention1.save()
        mock_provider = self._make_provider_mock(supports_bulk=True)
        mock_provider.match_impact_bulk.side_effect = lambda org_units, **kw: BulkMatchResult(
            warnings=MatchWarnings(
                org_units_with_unmatched_interventions=[OrgUnitRef(id=ou.id, name=ou.name) for ou in org_units]
            )
        )

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        self.assertEqual(
            self._issues_of_kind(result, ImpactIssueKind.UNMATCHED_INTERVENTION_MIX),
            [
                ImpactIssue(
                    kind=ImpactIssueKind.UNMATCHED_INTERVENTION_MIX,
                    interventions=[InterventionRef(id=self.intervention2.id, name="IPTp")],
                    org_units=[OrgUnitRef(id=self.district3.id, name="District 3")],
                ),
            ],
        )

    def test_warnings_use_intervention_short_name_when_set(self):
        no_ref = self.create_snt_intervention(
            intervention_category=self.int_category,
            created_by=self.user,
            name="Dual AI",
            short_name="Dual AI (Routine)",
            code="dual_ai_routine",
            impact_ref="",
        )
        self.create_snt_assignment(self.scenario, self.district1, no_ref, self.user)
        mock_provider = self._make_provider_mock(supports_bulk=True)

        service = ImpactService(provider=mock_provider)
        result = service.get_scenario_impact(self.scenario, age_group="under5", year_from=2025, year_to=2027)

        self.assertEqual([issue.interventions[0].name for issue in result.issues], ["Dual AI (Routine)"])

    def test_scenario_years_outside_the_provider_range_are_reported_with_the_covered_years(self):
        mock_provider = self._make_provider_mock(supports_bulk=True)
        mock_provider.get_year_range.return_value = (2020, 2025)

        result = ImpactService(provider=mock_provider).get_scenario_impact(self.scenario, age_group="under5")

        self.assertEqual(
            result.issues,
            [ImpactIssue(kind=ImpactIssueKind.YEARS_NOT_COVERED, min_year=2020, max_year=2025)],
        )

    def test_only_requested_scenario_years_are_checked_against_the_provider_range(self):
        mock_provider = self._make_provider_mock(supports_bulk=True)
        mock_provider.get_year_range.return_value = (2020, 2025)

        result = ImpactService(provider=mock_provider).get_scenario_impact(
            self.scenario, age_group="under5", year_from=2020, year_to=2025
        )

        self.assertEqual(result.issues, [])

    def test_a_provider_without_data_covers_no_years(self):
        mock_provider = self._make_provider_mock(supports_bulk=True)
        mock_provider.get_year_range.return_value = (None, None)

        result = ImpactService(provider=mock_provider).get_scenario_impact(
            self.scenario, age_group="under5", year_from=2026, year_to=2030
        )

        self.assertEqual(
            result.issues,
            [ImpactIssue(kind=ImpactIssueKind.YEARS_NOT_COVERED, min_year=None, max_year=None)],
        )
