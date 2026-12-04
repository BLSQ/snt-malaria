from django.test import SimpleTestCase

from plugins.snt_malaria.services.budget_optimizer import InfeasibleError, MixOption, _short_number, choose_mixes


def _option(org_unit_id, intervention_ids=(), averted=0.0, cost=0.0, cost_by_grant=None):
    return MixOption(
        org_unit_id=org_unit_id,
        intervention_ids=tuple(intervention_ids),
        averted=averted,
        cost=cost,
        cost_by_grant=cost_by_grant or {},
    )


class ChooseMixesTestCase(SimpleTestCase):
    def test_choose_mixes_spends_the_budget_where_it_averts_the_most_cases(self):
        options = [
            _option(1),
            _option(1, [10], averted=100, cost=50),
            _option(2),
            _option(2, [10], averted=30, cost=50),
        ]

        choice = choose_mixes(options, fixed_costs={}, intervention_grants={}, budget=60, grant_amounts={})

        self.assertEqual(choice[1].intervention_ids, (10,))
        self.assertEqual(choice[2].intervention_ids, ())

    def test_choose_mixes_picks_one_mix_per_org_unit(self):
        options = [
            _option(1),
            _option(1, [10], averted=10, cost=1),
            _option(1, [10, 20], averted=25, cost=2),
        ]

        choice = choose_mixes(options, fixed_costs={}, intervention_grants={}, budget=10, grant_amounts={})

        self.assertEqual(list(choice), [1])
        self.assertEqual(choice[1].intervention_ids, (10, 20))

    def test_choose_mixes_keeps_a_grant_funded_intervention_within_the_grant_amount(self):
        options = [
            _option(1),
            _option(1, [10], averted=100, cost=50, cost_by_grant={7: 50}),
            _option(1, [20], averted=60, cost=50),
        ]

        choice = choose_mixes(options, fixed_costs={}, intervention_grants={10: 7}, budget=1000, grant_amounts={7: 40})

        self.assertEqual(choice[1].intervention_ids, (20,))

    def test_choose_mixes_pays_a_fixed_cost_once_when_the_intervention_is_used(self):
        """A fixed cost that fits once is affordable even when the intervention goes to every org unit."""
        options = [
            _option(1),
            _option(1, [10], averted=10, cost=1),
            _option(2),
            _option(2, [10], averted=10, cost=1),
        ]

        choice = choose_mixes(options, fixed_costs={10: 50}, intervention_grants={}, budget=52, grant_amounts={})

        self.assertEqual(choice[1].intervention_ids, (10,))
        self.assertEqual(choice[2].intervention_ids, (10,))

    def test_choose_mixes_skips_an_intervention_whose_fixed_cost_does_not_fit(self):
        options = [_option(1), _option(1, [10], averted=10, cost=1)]

        choice = choose_mixes(options, fixed_costs={10: 50}, intervention_grants={}, budget=20, grant_amounts={})

        self.assertEqual(choice[1].intervention_ids, ())

    def test_choose_mixes_reaches_a_lower_priority_tier_only_once_the_tier_above_has_the_intervention(self):
        options = [
            _option(1),
            _option(1, [10], averted=100, cost=50),
            _option(2),
            _option(2, [10], averted=10, cost=50),
        ]

        choice = choose_mixes(
            options,
            fixed_costs={},
            intervention_grants={},
            budget=60,
            grant_amounts={},
            priority_tiers={10: [[2], [1]]},
        )

        self.assertEqual(choice[1].intervention_ids, ())
        self.assertEqual(choice[2].intervention_ids, (10,))

    def test_choose_mixes_raises_when_no_option_of_an_org_unit_fits_the_budget(self):
        options = [_option(1, [10], averted=10, cost=50)]

        with self.assertRaises(InfeasibleError):
            choose_mixes(options, fixed_costs={}, intervention_grants={}, budget=20, grant_amounts={})


class ShortNumberTestCase(SimpleTestCase):
    def test_short_number_matches_the_frontend_big_number_format(self):
        self.assertEqual(_short_number(45_000_000), "45.00M")
        self.assertEqual(_short_number(1_234_567_890), "1.23B")
        self.assertEqual(_short_number(110_000), "110.00K")
        self.assertEqual(_short_number(999), "999.00")
