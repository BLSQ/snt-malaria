from decimal import Decimal

from django.contrib.gis.geos import Point

from iaso.models import MetricType, MetricValue, OrgUnit
from iaso.test import APITestCase
from plugins.snt_malaria.models import ImpactProviderConfig, Scenario
from plugins.snt_malaria.permissions import SNT_SCENARIO_FULL_WRITE_PERMISSION
from plugins.snt_malaria.providers.impact import get_provider_for_account
from plugins.snt_malaria.services.budget import BudgetCalculationService
from plugins.snt_malaria.services.budget_optimizer import default_age_group
from plugins.snt_malaria.services.impact import ImpactService
from plugins.snt_malaria.tests.common_base import SNTMalariaTestMixin


URL = "/api/snt_malaria/scenarios/optimize_for_budget/"
YEAR = 2027


class OptimizeForBudgetTestBase(SNTMalariaTestMixin, APITestCase):
    auto_create_account = False

    def setUp(self):
        super().setUp()
        self.account, _, version, _ = self.create_account_datasource_version_project(
            "data_source", "Test Account", "Project"
        )
        self.user = self.create_user_with_profile(
            username="optimizer", account=self.account, permissions=[SNT_SCENARIO_FULL_WRITE_PERMISSION]
        )
        self.client.force_authenticate(self.user)

        district_type = self.create_snt_org_unit_type(name="District")
        self.big_district = self.create_snt_org_unit(
            org_unit_type=district_type,
            name="Big",
            validation_status=OrgUnit.VALIDATION_VALID,
            version=version,
            location=Point(x=4, y=50, z=0),
        )
        self.small_district = self.create_snt_org_unit(
            org_unit_type=district_type,
            name="Small",
            validation_status=OrgUnit.VALIDATION_VALID,
            version=version,
            location=Point(x=4, y=51, z=0),
        )

        self.population = population = MetricType.objects.create(account=self.account, name="Population", code="POP")
        MetricValue.objects.create(metric_type=population, org_unit=self.big_district, value=100_000, year=YEAR)
        MetricValue.objects.create(metric_type=population, org_unit=self.small_district, value=1_000, year=YEAR)
        self.create_snt_impact_provider_config(config={"population_metric_code": "POP"}, secret="")

        self.intervention = self.create_snt_intervention(name="Nets", impact_ref="impact_5")
        self.create_snt_cost_line(
            self.intervention, is_proportional=True, population_layer=population, unit_cost=Decimal("1.00")
        )
        self.grant = self.create_snt_grant()

    def _set_grant_amount(self, grant, amount):
        grant.amount = Decimal(amount)
        grant.save()

    def _scenario_cost(self, result):
        scenario = Scenario.objects.get(id=result["id"])
        return sum(float(year.total_cost) for year in BudgetCalculationService(scenario).calculate_all_years())

    def _scenario_value(self, result):
        """The objective the impact service reports for the written scenario."""
        provider = get_provider_for_account(self.account)
        scenario = Scenario.objects.get(id=result["id"])
        impact = ImpactService(provider).get_scenario_impact(scenario, default_age_group(provider), YEAR, YEAR)
        return getattr(impact, result["objective"]).value


class OptimizeForBudgetAPITestCase(OptimizeForBudgetTestBase):
    def test_optimize_for_budget_funds_the_district_that_averts_the_most_cases(self):
        """The grant covers nets for one district only (100,000 people at 1.10 with the default buffer)."""
        self._set_grant_amount(self.grant, 110_000)

        response = self.client.post(URL, {"start_year": YEAR, "end_year": YEAR}, format="json")

        result = self.assertJSONResponse(response, 201)
        scenario = Scenario.objects.get(id=result["id"])
        rule = scenario.rules.get()
        self.assertEqual(rule.org_units_included, [self.big_district.id])
        self.assertEqual(list(rule.interventions.all()), [self.intervention])
        self.assertAlmostEqual(result["planned_cost"], 110_000, places=2)
        self.assertAlmostEqual(self._scenario_cost(result), result["planned_cost"], places=2)
        self.assertAlmostEqual(self._scenario_value(result), result["planned_value"], places=2)

    def test_optimize_for_budget_names_the_scenario_after_the_metric_and_budget(self):
        self._set_grant_amount(self.grant, 110_000)

        response = self.client.post(
            URL, {"start_year": YEAR, "end_year": YEAR, "objective": "number_severe_cases"}, format="json"
        )

        scenario = Scenario.objects.get(id=self.assertJSONResponse(response, 201)["id"])
        self.assertEqual(scenario.name, "Lowest severe cases for 110.00K")
        self.assertTrue(
            scenario.description.startswith(
                f"Lowest severe cases for ages 0-100, {YEAR}-{YEAR}, within 110.00K (sum of grants). "
                "Grant envelopes respected. "
                "Costs 110.00K in 2 districts; expected reduction "
            )
        )
        self.assertTrue(scenario.description.endswith("severe cases compared with no interventions."))
        self.assertNotIn("\n", scenario.description)

    def test_optimize_for_budget_numbers_a_repeated_scenario_name(self):
        self._set_grant_amount(self.grant, 110_000)

        first = self.client.post(URL, {"start_year": YEAR, "end_year": YEAR}, format="json")
        second = self.client.post(URL, {"start_year": YEAR, "end_year": YEAR}, format="json")

        self.assertEqual(self.assertJSONResponse(first, 201)["name"], "Lowest cases for 110.00K")
        self.assertEqual(self.assertJSONResponse(second, 201)["name"], "Lowest cases for 110.00K (2)")

    def test_optimize_for_budget_keeps_an_intervention_within_its_grant_amount(self):
        self._set_grant_amount(self.grant, 1_000_000)
        earmark = self.create_snt_grant(name="Nets grant")
        self._set_grant_amount(earmark, 2_000)
        self.intervention.grant = earmark
        self.intervention.save()

        response = self.client.post(URL, {"start_year": YEAR, "end_year": YEAR}, format="json")

        result = self.assertJSONResponse(response, 201)
        rule = Scenario.objects.get(id=result["id"]).rules.get()
        self.assertEqual(rule.org_units_included, [self.small_district.id])

    def test_optimize_for_budget_can_ignore_the_grant_amounts_per_intervention(self):
        self._set_grant_amount(self.grant, 1_000_000)
        earmark = self.create_snt_grant(name="Nets grant")
        self._set_grant_amount(earmark, 2_000)
        self.intervention.grant = earmark
        self.intervention.save()

        response = self.client.post(URL, {"start_year": YEAR, "end_year": YEAR, "respect_grants": False}, format="json")

        result = self.assertJSONResponse(response, 201)
        self.assertFalse(result["respect_grants"])
        rule = Scenario.objects.get(id=result["id"]).rules.get()
        self.assertEqual(sorted(rule.org_units_included), sorted([self.big_district.id, self.small_district.id]))

    def test_optimize_for_budget_uses_the_given_budget_instead_of_the_grant_amounts(self):
        """1,200 covers nets for the small district only (1,000 people at 1.10), whatever the grants hold."""
        self._set_grant_amount(self.grant, 1_000_000)

        response = self.client.post(URL, {"start_year": YEAR, "end_year": YEAR, "budget": "1200"}, format="json")

        result = self.assertJSONResponse(response, 201)
        self.assertEqual(result["budget"], 1200)
        rule = Scenario.objects.get(id=result["id"]).rules.get()
        self.assertEqual(rule.org_units_included, [self.small_district.id])

    def test_optimize_for_budget_with_a_given_budget_needs_no_grant_amount(self):
        response = self.client.post(URL, {"start_year": YEAR, "end_year": YEAR, "budget": "110000"}, format="json")

        result = self.assertJSONResponse(response, 201)
        rule = Scenario.objects.get(id=result["id"]).rules.get()
        self.assertEqual(rule.org_units_included, [self.big_district.id])

    def test_optimize_for_budget_reduces_the_chosen_impact_metric(self):
        self._set_grant_amount(self.grant, 110_000)

        response = self.client.post(
            URL, {"start_year": YEAR, "end_year": YEAR, "objective": "number_severe_cases"}, format="json"
        )

        result = self.assertJSONResponse(response, 201)
        self.assertEqual(result["objective"], "number_severe_cases")
        self.assertGreater(result["planned_averted"], 0)
        self.assertAlmostEqual(self._scenario_value(result), result["planned_value"], places=2)
        rule = Scenario.objects.get(id=result["id"]).rules.get()
        self.assertEqual(rule.org_units_included, [self.big_district.id])

    def test_optimize_for_budget_reduces_the_population_weighted_prevalence(self):
        """The planned prevalence of the funded districts is the one the impact service reports for the scenario."""
        self._set_grant_amount(self.grant, 110_000)

        response = self.client.post(
            URL, {"start_year": YEAR, "end_year": YEAR, "objective": "prevalence_rate"}, format="json"
        )

        result = self.assertJSONResponse(response, 201)
        self.assertGreater(result["planned_averted"], 0)
        self.assertLess(result["planned_averted"], 1)
        self.assertAlmostEqual(self._scenario_value(result), result["planned_value"], places=6)
        rule = Scenario.objects.get(id=result["id"]).rules.get()
        self.assertEqual(rule.org_units_included, [self.big_district.id])

    def test_optimize_for_budget_with_an_unknown_metric_is_rejected(self):
        self._set_grant_amount(self.grant, 110_000)

        response = self.client.post(URL, {"objective": "incidence"}, format="json")

        self.assertJSONResponse(response, 400)

    def test_optimize_for_budget_without_a_grant_amount_is_rejected(self):
        response = self.client.post(URL, {"start_year": YEAR, "end_year": YEAR}, format="json")

        self.assertJSONResponse(response, 400)
        self.assertFalse(Scenario.objects.filter(account=self.account).exists())

    def test_optimize_for_budget_without_an_impact_provider_is_rejected(self):
        ImpactProviderConfig.objects.filter(account=self.account).delete()
        self._set_grant_amount(self.grant, 110_000)

        response = self.client.post(URL, {}, format="json")

        self.assertJSONResponse(response, 400)


class OptimizeForBudgetInterventionSettingsAPITestCase(OptimizeForBudgetTestBase):
    """Roles, eligibility and priority layers, per intervention."""

    def _layer(self, name, big_value, small_value):
        layer = MetricType.objects.create(account=self.account, name=name, code=name.upper())
        MetricValue.objects.create(metric_type=layer, org_unit=self.big_district, value=big_value, year=YEAR)
        MetricValue.objects.create(metric_type=layer, org_unit=self.small_district, value=small_value, year=YEAR)
        return layer

    def _optimize(self, settings, budget="110000"):
        return self.client.post(
            URL,
            {"start_year": YEAR, "end_year": YEAR, "budget": budget, "interventions": settings},
            format="json",
        )

    def _included_org_units(self, response):
        scenario = Scenario.objects.get(id=self.assertJSONResponse(response, 201)["id"])
        return sorted(org_unit_id for rule in scenario.rules.all() for org_unit_id in rule.org_units_included)

    def test_optimize_for_budget_keeps_an_intervention_to_its_eligible_districts(self):
        eligible = self._layer("Eligible", 0, 1)
        settings = [
            {"intervention_id": self.intervention.id, "eligibility": {"and": [{"==": [{"var": eligible.id}, 1]}]}}
        ]

        response = self._optimize(settings, budget="1000000")

        self.assertEqual(self._included_org_units(response), [self.small_district.id])

    def test_optimize_for_budget_follows_the_priority_layer_before_impact(self):
        """The small district ranks first, so the big one only gets nets once the small one has them, which 110,000 cannot pay for."""
        priority = self._layer("Priority", 1, 2)
        settings = [{"intervention_id": self.intervention.id, "priority_metric_type_id": priority.id}]

        response = self._optimize(settings)

        self.assertEqual(self._included_org_units(response), [self.small_district.id])

    def test_optimize_for_budget_reads_a_low_first_priority_layer_the_other_way(self):
        priority = self._layer("Rank", 1, 2)
        settings = [
            {
                "intervention_id": self.intervention.id,
                "priority_metric_type_id": priority.id,
                "priority_order": "low_first",
            }
        ]

        response = self._optimize(settings)

        self.assertEqual(self._included_org_units(response), [self.big_district.id])

    def test_optimize_for_budget_deploys_an_always_intervention_everywhere_and_pays_for_it_first(self):
        case_management = self.create_snt_intervention(name="CM")
        self.create_snt_cost_line(
            case_management, is_proportional=True, population_layer=self.population, unit_cost=Decimal("0.10")
        )
        settings = [{"intervention_id": case_management.id, "role": "always"}]

        response = self._optimize(settings, budget="12300")

        result = self.assertJSONResponse(response, 201)
        scenario = Scenario.objects.get(id=result["id"])
        assigned = sorted(scenario.intervention_assignments.values_list("org_unit_id", "intervention_id"))
        self.assertEqual(
            assigned,
            sorted(
                [
                    (self.big_district.id, case_management.id),
                    (self.small_district.id, case_management.id),
                    (self.small_district.id, self.intervention.id),
                ]
            ),
        )
        self.assertAlmostEqual(self._scenario_cost(result), result["planned_cost"], places=2)

    def test_optimize_for_budget_writes_one_rule_per_intervention_footprint(self):
        """Districts sharing an intervention share its rule, like a scenario import: CM everywhere, nets in one district."""
        case_management = self.create_snt_intervention(name="CM")
        self.create_snt_cost_line(
            case_management, is_proportional=True, population_layer=self.population, unit_cost=Decimal("0.10")
        )

        response = self._optimize([{"intervention_id": case_management.id, "role": "always"}], budget="12300")

        scenario = Scenario.objects.get(id=self.assertJSONResponse(response, 201)["id"])
        rules = [
            (rule.priority, list(rule.interventions.values_list("id", flat=True)), rule.org_units_included)
            for rule in scenario.rules.order_by("priority")
        ]
        self.assertEqual(
            rules,
            [
                (1, [case_management.id], sorted([self.big_district.id, self.small_district.id])),
                (2, [self.intervention.id], [self.small_district.id]),
            ],
        )

    def test_optimize_for_budget_rejects_always_interventions_that_cost_more_than_the_budget(self):
        case_management = self.create_snt_intervention(name="CM")
        self.create_snt_cost_line(
            case_management, is_proportional=True, population_layer=self.population, unit_cost=Decimal("1.00")
        )

        response = self._optimize([{"intervention_id": case_management.id, "role": "always"}], budget="1000")

        self.assertJSONResponse(response, 400)

    def test_optimize_for_budget_leaves_out_a_never_intervention(self):
        response = self._optimize([{"intervention_id": self.intervention.id, "role": "never"}])

        self.assertJSONResponse(response, 400)

    def test_optimize_for_budget_rejects_a_priority_layer_of_another_account(self):
        other_account, _ = self.create_snt_account(name="Other")
        foreign = MetricType.objects.create(account=other_account, name="Foreign", code="FOREIGN")

        response = self._optimize([{"intervention_id": self.intervention.id, "priority_metric_type_id": foreign.id}])

        self.assertJSONResponse(response, 400)

    def test_optimize_for_budget_names_the_eligibility_and_priority_layers_in_the_description(self):
        eligible = self._layer("Eligible", 0, 1)
        priority = self._layer("Priority", 1, 2)
        case_management = self.create_snt_intervention(name="CM")
        settings = [
            {"intervention_id": case_management.id, "role": "always"},
            {
                "intervention_id": self.intervention.id,
                "eligibility": {"and": [{">=": [{"var": eligible.id}, 1]}]},
                "priority_metric_type_id": priority.id,
                "priority_order": "low_first",
            },
        ]

        response = self._optimize(settings, budget="1000000")

        description = Scenario.objects.get(id=self.assertJSONResponse(response, 201)["id"]).description
        self.assertIn("Always: CM.", description)
        self.assertIn("Nets only where Eligible ≥ 1, in order of Priority, lowest first.", description)
        self.assertIn("compared with the Always interventions only.", description)
