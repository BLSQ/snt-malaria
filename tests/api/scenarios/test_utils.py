import pandas as pd

from django.contrib.gis.geos import Point

from iaso.models import MetricType, MetricValue, OrgUnit, OrgUnitType
from iaso.models.data_source import DataSource, SourceVersion
from iaso.models.project import Project
from plugins.snt_malaria.api.scenarios.utils import (
    _build_intervention_groups,
    _get_dispersed_color,
    create_rules_from_import,
    duplicate_rules,
    get_intervention_column,
)
from plugins.snt_malaria.models import (
    Intervention,
    InterventionAssignment,
    Scenario,
    ScenarioRule,
)
from plugins.snt_malaria.tests.common_base import SNTMalariaTestCase


class ScenarioAPIUtilsTestCase(SNTMalariaTestCase):
    auto_create_account = False

    def setUp(self):
        super().setUp()
        self.account, self.user_1 = self.create_snt_account(name="account")
        self.user_2 = self.create_user_with_profile(username="user_2", account=self.account)

        defaults = self.create_snt_default_interventions(account=self.account, created_by=self.user_1)
        self.int_category_vaccination = defaults["category_vaccination"]
        self.int_category_chemoprevention = defaults["category_chemoprevention"]
        self.intervention_vaccination_rts = defaults["intervention_rts"]
        self.intervention_chemo_smc = defaults["intervention_smc"]
        self.intervention_chemo_iptp = defaults["intervention_iptp"]

        self.scenario_1 = self.create_snt_scenario(
            self.account, self.user_1, name="Scenario 1", start_year=2024, end_year=2026
        )
        self.rule_1 = ScenarioRule.objects.create(
            name="Rule 1",
            priority=1,
            color="#FF0000",
            matching_criteria={"and": [{"==": [{"var": 2}, "F"]}]},
            created_by=self.user_1,
            scenario=self.scenario_1,
            org_units_matched=[1, 2, 3],
            org_units_excluded=[],
            org_units_included=[7],
            org_units_scope=[1, 2, 3, 7],
            updated_by=self.user_1,
        )
        self.rule_1.interventions.add(self.intervention_chemo_iptp, self.intervention_vaccination_rts)
        self.rule_2 = ScenarioRule.objects.create(
            name="Rule 2",
            priority=2,
            color="#00FF00",
            matching_criteria={"and": [{">=": [{"var": 2}, 10]}]},
            created_by=self.user_1,
            scenario=self.scenario_1,
            org_units_matched=[4, 5, 6],
            org_units_excluded=[7],
            org_units_included=[9],
            org_units_scope=[],
        )
        self.rule_2.interventions.add(self.intervention_chemo_smc)

    def test_duplicate_rules(self):
        scenario_2 = Scenario.objects.create(
            name="Scenario 2",
            created_by=self.user_1,
            account=self.account,
            start_year=2024,
            end_year=2026,
        )

        duplicate_rules(self.scenario_1, scenario_2, self.user_2)

        # Fetch the duplicated rules for scenario_2
        duplicated_rules = ScenarioRule.objects.filter(scenario=scenario_2).order_by("priority")

        # Check that the number of duplicated rules is the same as the original
        self.assertEqual(duplicated_rules.count(), 2)

        # Check that the properties of the duplicated rules are the same as the original
        for original_rule, duplicated_rule in zip(
            ScenarioRule.objects.filter(scenario=self.scenario_1).order_by("priority"), duplicated_rules
        ):
            # Checking copied values
            self.assertEqual(original_rule.name, duplicated_rule.name)
            self.assertEqual(original_rule.priority, duplicated_rule.priority)
            self.assertEqual(original_rule.color, duplicated_rule.color)
            self.assertEqual(original_rule.matching_criteria, duplicated_rule.matching_criteria)
            self.assertEqual(original_rule.org_units_matched, duplicated_rule.org_units_matched)
            self.assertEqual(original_rule.org_units_excluded, duplicated_rule.org_units_excluded)
            self.assertEqual(original_rule.org_units_included, duplicated_rule.org_units_included)
            self.assertEqual(original_rule.org_units_scope, duplicated_rule.org_units_scope)

            # Different values
            self.assertNotEqual(original_rule.created_by, duplicated_rule.created_by)
            self.assertNotEqual(original_rule.id, duplicated_rule.id)
            self.assertNotEqual(original_rule.created_at, duplicated_rule.created_at)
            self.assertNotEqual(original_rule.updated_at, duplicated_rule.updated_at)

            # Specific values of duplicated rule
            self.assertEqual(duplicated_rule.created_by, self.user_2)
            self.assertIsNone(duplicated_rule.updated_by)

            original_intervention_ids = set(original_rule.interventions.values_list("id", flat=True))
            duplicated_intervention_ids = set(duplicated_rule.interventions.values_list("id", flat=True))
            self.assertEqual(original_intervention_ids, duplicated_intervention_ids)

    def test_duplicate_scenario_no_rules(self):
        scenario_3 = Scenario.objects.create(
            name="Scenario 3",
            created_by=self.user_1,
            account=self.account,
            start_year=2024,
            end_year=2026,
        )
        new_scenario = Scenario.objects.create(
            name="New Scenario",
            created_by=self.user_1,
            account=self.account,
            start_year=2024,
            end_year=2026,
        )

        duplicate_rules(scenario_3, new_scenario, self.user_2)

        duplicated_rules = ScenarioRule.objects.filter(scenario=new_scenario)
        self.assertEqual(duplicated_rules.count(), 0)


class BuildInterventionGroupsTestCase(SNTMalariaTestCase):
    auto_create_account = False

    def setUp(self):
        super().setUp()
        self.account, self.user = self.create_snt_account(name="account")
        self.category = self.create_snt_intervention_category(account=self.account, created_by=self.user, name="Cat")
        self.iv_a = self.create_snt_intervention(
            intervention_category=self.category, created_by=self.user, name="A", code="a"
        )
        self.iv_b = self.create_snt_intervention(
            intervention_category=self.category, created_by=self.user, name="B", code="b"
        )

    def _make_df(self, rows):
        return pd.DataFrame(rows)

    def _interventions_qs(self):
        return Intervention.objects.filter(intervention_category__account=self.account).values("id", "name", "code")

    def test_single_group(self):
        col_a = get_intervention_column("A", "a")
        col_b = get_intervention_column("B", "b")
        df = self._make_df(
            [
                {"org_unit_id": 1, col_a: 1, col_b: 1},
                {"org_unit_id": 2, col_a: 1, col_b: 1},
            ]
        )
        groups = _build_intervention_groups(df, self._interventions_qs())
        self.assertEqual(len(groups), 1)
        self.assertEqual(groups[0]["intervention_ids"], frozenset([self.iv_a.id, self.iv_b.id]))
        self.assertCountEqual(groups[0]["org_unit_ids"], [1, 2])

    def test_multiple_groups(self):
        col_a = get_intervention_column("A", "a")
        col_b = get_intervention_column("B", "b")
        df = self._make_df(
            [
                {"org_unit_id": 1, col_a: 1, col_b: 0},
                {"org_unit_id": 2, col_a: 0, col_b: 1},
                {"org_unit_id": 3, col_a: 1, col_b: 0},
            ]
        )
        groups = _build_intervention_groups(df, self._interventions_qs())
        self.assertEqual(len(groups), 2)
        group_a = next(g for g in groups if g["intervention_ids"] == frozenset([self.iv_a.id]))
        group_b = next(g for g in groups if g["intervention_ids"] == frozenset([self.iv_b.id]))
        self.assertCountEqual(group_a["org_unit_ids"], [1, 3])
        self.assertEqual(group_b["org_unit_ids"], [2])

    def test_no_assignments_returns_empty(self):
        col_a = get_intervention_column("A", "a")
        col_b = get_intervention_column("B", "b")
        df = self._make_df(
            [
                {"org_unit_id": 1, col_a: 0, col_b: 0},
            ]
        )
        groups = _build_intervention_groups(df, self._interventions_qs())
        self.assertEqual(len(groups), 0)

    def test_intervention_shared_across_mixes_gets_a_single_group(self):
        iv_c = self.create_snt_intervention(
            intervention_category=self.category, created_by=self.user, name="C", code="c"
        )
        col_a = get_intervention_column("A", "a")
        col_b = get_intervention_column("B", "b")
        col_c = get_intervention_column("C", "c")
        df = self._make_df(
            [
                {"org_unit_id": 1, col_a: 1, col_b: 1, col_c: 0},
                {"org_unit_id": 2, col_a: 1, col_b: 0, col_c: 1},
                {"org_unit_id": 3, col_a: 1, col_b: 0, col_c: 0},
            ]
        )
        groups = _build_intervention_groups(df, self._interventions_qs())
        self.assertEqual(
            [(g["intervention_ids"], g["org_unit_ids"]) for g in groups],
            [
                (frozenset([self.iv_a.id]), [1, 2, 3]),
                (frozenset([self.iv_b.id]), [1]),
                (frozenset([iv_c.id]), [2]),
            ],
        )

    def test_interventions_with_identical_footprint_are_merged(self):
        col_a = get_intervention_column("A", "a")
        col_b = get_intervention_column("B", "b")
        df = self._make_df(
            [
                {"org_unit_id": 1, col_a: 1, col_b: 1},
                {"org_unit_id": 2, col_a: 0, col_b: 0},
                {"org_unit_id": 3, col_a: 1, col_b: 1},
            ]
        )
        groups = _build_intervention_groups(df, self._interventions_qs())
        self.assertEqual(len(groups), 1)
        self.assertEqual(groups[0]["intervention_ids"], frozenset([self.iv_a.id, self.iv_b.id]))
        self.assertEqual(groups[0]["org_unit_ids"], [1, 3])

    def test_groups_ordered_by_footprint_size_descending(self):
        col_a = get_intervention_column("A", "a")
        col_b = get_intervention_column("B", "b")
        df = self._make_df(
            [
                {"org_unit_id": 1, col_a: 1, col_b: 1},
                {"org_unit_id": 2, col_a: 0, col_b: 1},
                {"org_unit_id": 3, col_a: 0, col_b: 1},
            ]
        )
        groups = _build_intervention_groups(df, self._interventions_qs())
        self.assertEqual(
            [g["intervention_ids"] for g in groups], [frozenset([self.iv_b.id]), frozenset([self.iv_a.id])]
        )


class CreateRulesFromImportTestCase(SNTMalariaTestCase):
    auto_create_account = False

    def setUp(self):
        super().setUp()
        self.account, self.user = self.create_snt_account(name="account")
        project = Project.objects.create(name="Project", app_id="APP", account=self.account)
        sw_source = DataSource.objects.create(name="ds", organization=self.account.organization)
        sw_source.projects.add(project)
        self.version = SourceVersion.objects.create(data_source=sw_source, number=1)
        self.account.default_version = self.version
        self.account.save()

        self.category = self.create_snt_intervention_category(account=self.account, created_by=self.user, name="Cat")
        self.iv_a = self.create_snt_intervention(
            intervention_category=self.category, created_by=self.user, name="Alpha", code="a", short_name="A"
        )
        self.iv_b = self.create_snt_intervention(
            intervention_category=self.category, created_by=self.user, name="Beta", code="b", short_name="B"
        )

        out = OrgUnitType.objects.create(name="DISTRICT", organization=self.account.organization)
        self.ou1 = OrgUnit.objects.create(
            org_unit_type=out,
            name="OU1",
            version=self.version,
            validation_status=OrgUnit.VALIDATION_VALID,
            location=Point(1, 1, 0),
        )
        self.ou2 = OrgUnit.objects.create(
            org_unit_type=out,
            name="OU2",
            version=self.version,
            validation_status=OrgUnit.VALIDATION_VALID,
            location=Point(2, 2, 0),
        )
        self.ou3 = OrgUnit.objects.create(
            org_unit_type=out,
            name="OU3",
            version=self.version,
            validation_status=OrgUnit.VALIDATION_VALID,
            location=Point(3, 3, 0),
        )

        metric_type = MetricType.objects.create(account=self.account, name="Population", code="POP", units="people")
        for org_unit in [self.ou1, self.ou2, self.ou3]:
            MetricValue.objects.create(metric_type=metric_type, org_unit=org_unit, value=1000, year=2025)

        self.scenario = self.create_snt_scenario(
            self.account, self.user, name="Import Scenario", start_year=2024, end_year=2026
        )
        self.col_a = get_intervention_column("Alpha", "a")
        self.col_b = get_intervention_column("Beta", "b")

    def _interventions_qs(self):
        return Intervention.objects.filter(intervention_category__account=self.account).values("id", "name", "code")

    def test_one_inclusion_only_rule_per_intervention_footprint(self):
        """Three distinct mixes but only two distinct footprints, so two inclusion-only rules."""
        df = pd.DataFrame(
            [
                {"org_unit_id": self.ou1.id, self.col_a: 1, self.col_b: 0},
                {"org_unit_id": self.ou2.id, self.col_a: 0, self.col_b: 1},
                {"org_unit_id": self.ou3.id, self.col_a: 1, self.col_b: 1},
            ]
        )
        rules = create_rules_from_import(
            self.scenario,
            df,
            self._interventions_qs(),
            self.user,
        )
        self.assertEqual(len(rules), 2)
        for rule in rules:
            self.assertIsNone(rule.matching_criteria)
            self.assertEqual(rule.org_units_excluded, [])
            self.assertEqual(rule.interventions.count(), 1)

        rule_a = next(r for r in rules if r.interventions.filter(id=self.iv_a.id).exists())
        rule_b = next(r for r in rules if r.interventions.filter(id=self.iv_b.id).exists())
        self.assertEqual(sorted(rule_a.org_units_included), sorted([self.ou1.id, self.ou3.id]))
        self.assertEqual(sorted(rule_b.org_units_included), sorted([self.ou2.id, self.ou3.id]))

    def test_country_wide_intervention_becomes_single_lowest_priority_rule(self):
        df = pd.DataFrame(
            [
                {"org_unit_id": self.ou1.id, self.col_a: 1, self.col_b: 1},
                {"org_unit_id": self.ou2.id, self.col_a: 1, self.col_b: 0},
                {"org_unit_id": self.ou3.id, self.col_a: 1, self.col_b: 0},
            ]
        )
        rules = create_rules_from_import(
            self.scenario,
            df,
            self._interventions_qs(),
            self.user,
        )
        self.assertEqual(len(rules), 2)

        country_wide_rule, targeted_rule = rules
        self.assertEqual(list(country_wide_rule.interventions.all()), [self.iv_a])
        self.assertEqual(sorted(country_wide_rule.org_units_included), sorted([self.ou1.id, self.ou2.id, self.ou3.id]))
        self.assertEqual(list(targeted_rule.interventions.all()), [self.iv_b])
        self.assertEqual(targeted_rule.org_units_included, [self.ou1.id])
        self.assertLess(country_wide_rule.priority, targeted_rule.priority)

    def test_refresh_assignments_reproduces_overlapping_interventions_from_different_categories(self):
        other_category = self.create_snt_intervention_category(
            account=self.account, created_by=self.user, name="Other cat"
        )
        iv_c = self.create_snt_intervention(
            intervention_category=other_category, created_by=self.user, name="Gamma", code="c", short_name="C"
        )
        col_c = get_intervention_column("Gamma", "c")
        df = pd.DataFrame(
            [
                {"org_unit_id": self.ou1.id, self.col_a: 1, self.col_b: 0, col_c: 1},
                {"org_unit_id": self.ou2.id, self.col_a: 1, self.col_b: 0, col_c: 0},
                {"org_unit_id": self.ou3.id, self.col_a: 0, self.col_b: 1, col_c: 1},
            ]
        )
        rules = create_rules_from_import(self.scenario, df, self._interventions_qs(), self.user)
        self.assertEqual(len(rules), 3)

        self.scenario.refresh_assignments(self.user)

        assignments = InterventionAssignment.objects.filter(scenario=self.scenario)
        self.assertCountEqual(
            assignments.values_list("org_unit_id", "intervention_id"),
            [
                (self.ou1.id, self.iv_a.id),
                (self.ou1.id, iv_c.id),
                (self.ou2.id, self.iv_a.id),
                (self.ou3.id, self.iv_b.id),
                (self.ou3.id, iv_c.id),
            ],
        )

    def test_majority_group_is_also_inclusion_only(self):
        """There is no "match all" sentinel in matching_criteria - even a group covering >50% of
        org units gets a plain inclusion-only rule, same as any other group."""
        df = pd.DataFrame(
            [
                {"org_unit_id": self.ou1.id, self.col_a: 1, self.col_b: 0},
                {"org_unit_id": self.ou2.id, self.col_a: 1, self.col_b: 0},
                {"org_unit_id": self.ou3.id, self.col_a: 0, self.col_b: 1},
            ]
        )
        rules = create_rules_from_import(
            self.scenario,
            df,
            self._interventions_qs(),
            self.user,
        )
        self.assertEqual(len(rules), 2)

        majority_rule = next(r for r in rules if r.interventions.filter(id=self.iv_a.id).exists())
        minority_rule = next(r for r in rules if r.interventions.filter(id=self.iv_b.id).exists())

        self.assertIsNone(majority_rule.matching_criteria)
        self.assertEqual(sorted(majority_rule.org_units_included), sorted([self.ou1.id, self.ou2.id]))
        self.assertEqual(majority_rule.org_units_excluded, [])

        self.assertIsNone(minority_rule.matching_criteria)
        self.assertEqual(minority_rule.org_units_included, [self.ou3.id])
        self.assertEqual(minority_rule.org_units_excluded, [])

    def test_distinct_colors(self):
        df = pd.DataFrame(
            [
                {"org_unit_id": self.ou1.id, self.col_a: 1, self.col_b: 0},
                {"org_unit_id": self.ou2.id, self.col_a: 0, self.col_b: 1},
                {"org_unit_id": self.ou3.id, self.col_a: 1, self.col_b: 1},
            ]
        )
        rules = create_rules_from_import(
            self.scenario,
            df,
            self._interventions_qs(),
            self.user,
        )
        colors = [r.color for r in rules]
        self.assertEqual(len(colors), len(set(colors)))

    def test_rule_names(self):
        df = pd.DataFrame(
            [
                {"org_unit_id": self.ou1.id, self.col_a: 1, self.col_b: 1},
                {"org_unit_id": self.ou2.id, self.col_a: 1, self.col_b: 1},
                {"org_unit_id": self.ou3.id, self.col_a: 0, self.col_b: 1},
            ]
        )
        rules = create_rules_from_import(
            self.scenario,
            df,
            self._interventions_qs(),
            self.user,
        )
        self.assertEqual([r.name for r in rules], ["", ""])

    def test_empty_df_returns_no_rules(self):
        df = pd.DataFrame(
            [
                {"org_unit_id": self.ou1.id, self.col_a: 0, self.col_b: 0},
            ]
        )
        rules = create_rules_from_import(
            self.scenario,
            df,
            self._interventions_qs(),
            self.user,
        )
        self.assertEqual(len(rules), 0)

    def test_refresh_assignments_after_import(self):
        """After creating rules, refresh_assignments should produce correct InterventionAssignments."""
        df = pd.DataFrame(
            [
                {"org_unit_id": self.ou1.id, self.col_a: 1, self.col_b: 0},
                {"org_unit_id": self.ou2.id, self.col_a: 1, self.col_b: 0},
                {"org_unit_id": self.ou3.id, self.col_a: 0, self.col_b: 1},
            ]
        )
        create_rules_from_import(
            self.scenario,
            df,
            self._interventions_qs(),
            self.user,
        )
        self.scenario.refresh_assignments(self.user)

        assignments = InterventionAssignment.objects.filter(scenario=self.scenario)
        self.assertEqual(assignments.count(), 3)

        a1 = assignments.get(org_unit=self.ou1)
        self.assertEqual(a1.intervention, self.iv_a)
        self.assertIsNotNone(a1.rule)

        a2 = assignments.get(org_unit=self.ou2)
        self.assertEqual(a2.intervention, self.iv_a)

        a3 = assignments.get(org_unit=self.ou3)
        self.assertEqual(a3.intervention, self.iv_b)


class GetDispersedColorTestCase(SNTMalariaTestCase):
    def test_returns_valid_hex(self):
        for i in range(10):
            color = _get_dispersed_color(i)
            self.assertTrue(color.startswith("#"))
            self.assertEqual(len(color), 7)

    def test_wraps_around(self):
        from plugins.snt_malaria.api.scenarios.utils import DISPERSED_COLOR_ORDER

        color_0 = _get_dispersed_color(0)
        color_wrap = _get_dispersed_color(len(DISPERSED_COLOR_ORDER))
        self.assertEqual(color_0, color_wrap)
