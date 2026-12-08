import itertools
import json
import logging
import time

from collections import defaultdict
from dataclasses import dataclass, field
from typing import Optional

import highspy

from django.contrib.auth.models import User
from django.db import transaction
from django.utils.translation import gettext_lazy as _

from iaso.models import Account, MetricType, MetricValue
from plugins.snt_malaria.models import BudgetSettings, Grant, Intervention, Scenario, ScenarioRule
from plugins.snt_malaria.models.account_settings import get_intervention_org_units
from plugins.snt_malaria.models.intervention import InterventionAssignment
from plugins.snt_malaria.models.scenario import matching_criteria_metric_type_ids
from plugins.snt_malaria.providers.impact.base import ImpactProvider
from plugins.snt_malaria.services.budget import BudgetCalculationService
from plugins.snt_malaria.services.impact import ImpactService
from plugins.snt_malaria.services.scenario_rules import create_footprint_rules, group_interventions_by_footprint


logger = logging.getLogger(__name__)

MAX_MIXES = 256
SOLVER_TIME_LIMIT_SECONDS = 60
COUNT_OBJECTIVES = ("number_cases", "number_severe_cases", "number_uncomplicated_cases", "direct_deaths")
RATE_OBJECTIVES = ("prevalence_rate",)
OBJECTIVES = COUNT_OBJECTIVES + RATE_OBJECTIVES
DEFAULT_OBJECTIVE = "number_cases"
OBJECTIVE_LABELS = {
    "number_cases": _("cases"),
    "number_severe_cases": _("severe cases"),
    "number_uncomplicated_cases": _("uncomplicated cases"),
    "direct_deaths": _("deaths"),
    "prevalence_rate": _("prevalence"),
}


ROLE_ALWAYS = "always"
ROLE_OPTIMIZE = "optimize"
ROLE_NEVER = "never"
ROLES = (ROLE_ALWAYS, ROLE_OPTIMIZE, ROLE_NEVER)
PRIORITY_HIGH_FIRST = "high_first"
PRIORITY_LOW_FIRST = "low_first"
PRIORITY_ORDERS = (PRIORITY_HIGH_FIRST, PRIORITY_LOW_FIRST)
SHORT_NUMBER_STEPS = ((1_000_000_000, "B"), (1_000_000, "M"), (1_000, "K"))
OPERATOR_SYMBOLS = {">": ">", ">=": "≥", "==": "=", "!=": "≠", "<=": "≤", "<": "<"}


class BudgetOptimizationError(Exception):
    """Raised when the account is not set up for budget optimization."""


class InfeasibleError(Exception):
    """Raised when no choice of options fits the budget and grant amounts."""


@dataclass(frozen=True)
class InterventionSetting:
    """How one intervention takes part in an optimization run.

    An eligibility is a rule's matching criteria; the intervention only goes to the org units it
    matches. A priority layer orders the eligible org units: the intervention only reaches an org
    unit once every org unit ranked above it has it.
    """

    role: str = ROLE_OPTIMIZE
    eligibility: Optional[dict] = None
    priority_metric_type_id: Optional[int] = None
    priority_order: str = PRIORITY_HIGH_FIRST


@dataclass(frozen=True)
class MixOption:
    """One intervention mix for one org unit, with what it averts and costs over the optimized years."""

    org_unit_id: int
    intervention_ids: tuple[int, ...]
    averted: float
    cost: float
    cost_by_grant: dict = field(default_factory=dict, hash=False)


@dataclass
class OptimizationResult:
    scenario: Scenario
    objective: str
    respect_grants: bool
    budget: float
    planned_cost: float
    planned_averted: float
    planned_value: float
    org_unit_count: int
    mix_count: int
    provider_calls: int
    seconds: dict[str, float]


def choose_mixes(
    options: list[MixOption],
    fixed_costs: dict[int, float],
    intervention_grants: dict[int, Optional[int]],
    budget: float,
    grant_amounts: dict[int, float],
    priority_tiers: Optional[dict[int, list[list[int]]]] = None,
) -> dict[int, MixOption]:
    """Pick one option per org unit that averts the most within the budget and grant amounts.

    A fixed cost is paid once when its intervention is in any chosen option. The cost of an
    intervention funded by a grant counts against that grant's amount as well as the budget.
    `priority_tiers` maps an intervention to its org units, highest priority tier first: an org
    unit only gets the intervention once every org unit of the tiers above has it.
    Raises InfeasibleError when no choice fits, e.g. when every option of an org unit is too costly.
    """
    highs = highspy.Highs()
    highs.setOptionValue("output_flag", False)
    highs.setOptionValue("time_limit", float(SOLVER_TIME_LIMIT_SECONDS))

    chosen = [highs.addBinary(obj=-option.averted) for option in options]
    used = {intervention_id: highs.addBinary() for intervention_id, cost in fixed_costs.items() if cost > 0}

    options_by_org_unit = defaultdict(list)
    options_by_intervention = defaultdict(list)
    for option, variable in zip(options, chosen):
        options_by_org_unit[option.org_unit_id].append(variable)
        for intervention_id in option.intervention_ids:
            options_by_intervention[intervention_id].append(variable)

    for variables in options_by_org_unit.values():
        highs.addConstr(sum(variables) == 1)
    for intervention_id, variable in used.items():
        highs.addConstr(sum(options_by_intervention[intervention_id]) - len(options_by_org_unit) * variable <= 0)

    _add_cap(
        highs,
        [option.cost * variable for option, variable in zip(options, chosen) if option.cost]
        + [fixed_costs[intervention_id] * variable for intervention_id, variable in used.items()],
        budget,
    )
    for intervention_id, tiers in (priority_tiers or {}).items():
        _add_priority_order(highs, options, chosen, intervention_id, tiers)
    for grant_id, amount in grant_amounts.items():
        _add_cap(
            highs,
            [
                option.cost_by_grant[grant_id] * variable
                for option, variable in zip(options, chosen)
                if option.cost_by_grant.get(grant_id)
            ]
            + [
                fixed_costs[intervention_id] * variable
                for intervention_id, variable in used.items()
                if intervention_grants.get(intervention_id) == grant_id
            ],
            amount,
        )

    highs.run()
    status = highs.getModelStatus()
    if status == highspy.HighsModelStatus.kInfeasible:
        raise InfeasibleError()
    if status != highspy.HighsModelStatus.kOptimal:
        logger.warning("Budget optimization ended with solver status %s", highs.modelStatusToString(status))
    values = highs.getSolution().col_value
    return {option.org_unit_id: option for option, variable in zip(options, chosen) if values[variable.index] > 0.5}


def _per_person(objective: str, total: float, options, populations: dict[int, float]) -> float:
    if objective not in RATE_OBJECTIVES:
        return total
    population = sum(populations[option.org_unit_id] for option in options)
    return total / population if population else 0.0


def _short_number(value: float) -> str:
    """Same format as the frontend's formatBigNumber, e.g. 45000000 -> "45.00M"."""
    for step, suffix in SHORT_NUMBER_STEPS:
        if abs(value) >= step:
            return f"{value / step:.2f}{suffix}"
    return f"{value:.2f}"


def _money(amount: float, currency: str) -> str:
    return f"{_short_number(amount)} {currency}".strip()


def _reduction(objective: str, averted: float) -> str:
    if objective in RATE_OBJECTIVES:
        return _("{points} percentage points of prevalence").format(points=f"{averted * 100:.2f}")
    return f"{averted:,.0f} {OBJECTIVE_LABELS[objective]}"


def _intervention_name(intervention: Intervention) -> str:
    return intervention.short_name or intervention.name


def _rank(value: Optional[float], string_value: Optional[str], legend_domain: list[str]) -> Optional[float]:
    if value is not None:
        return float(value)
    if string_value in legend_domain:
        return float(legend_domain.index(string_value))
    try:
        return float(string_value)
    except (TypeError, ValueError):
        return None


def _conditions_text(eligibility: Optional[dict], metric_types: dict) -> str:
    parts = []
    for condition in (eligibility or {}).get("and", []):
        operator, (variable, value) = next(iter(condition.items()))
        metric_type = metric_types.get(variable["var"])
        if isinstance(value, float) and value.is_integer():
            value = int(value)
        parts.append(
            f"{metric_type.name if metric_type else variable['var']} {OPERATOR_SYMBOLS.get(operator, operator)} {value}"
        )
    return ", ".join(parts)


def _legend_domain(metric_type: MetricType) -> list[str]:
    return [str(item) for item in (metric_type.legend_config or {}).get("domain", [])]


def _order_text(metric_type: MetricType, order: str) -> str:
    domain = _legend_domain(metric_type)
    if metric_type.legend_type == "ordinal" and domain:
        return _("{value} first").format(value=domain[-1] if order == PRIORITY_HIGH_FIRST else domain[0])
    return str(_("highest first") if order == PRIORITY_HIGH_FIRST else _("lowest first"))


def _add_cap(highs: highspy.Highs, terms: list, cap: float) -> None:
    if terms:
        highs.addConstr(sum(terms) <= cap)


def _add_priority_order(highs: highspy.Highs, options, chosen, intervention_id: int, tiers: list[list[int]]) -> None:
    reaching = defaultdict(list)
    for option, variable in zip(options, chosen):
        if intervention_id in option.intervention_ids:
            reaching[option.org_unit_id].append(variable)
    tiers = [[org_unit_id for org_unit_id in tier if org_unit_id in reaching] for tier in tiers]
    tiers = [tier for tier in tiers if tier]
    for upper_tier, lower_tier in zip(tiers, tiers[1:]):
        upper_tier_reached = highs.addVariable(lb=0, ub=1)
        for org_unit_id in upper_tier:
            highs.addConstr(upper_tier_reached - sum(reaching[org_unit_id]) <= 0)
        for org_unit_id in lower_tier:
            highs.addConstr(sum(reaching[org_unit_id]) - upper_tier_reached <= 0)


class BudgetOptimizer:
    """Draft the scenario that averts the most of an impact metric within a budget.

    Each org unit at the intervention level gets one mix: at most one intervention per category,
    out of the interventions the impact provider can match. The budget defaults to the sum of the
    grant amounts. When grants are respected, the cost of the interventions a grant funds also stays
    within that grant's amount.
    """

    def __init__(self, account: Account, provider: ImpactProvider, user: User):
        self.account = account
        self.provider = provider
        self.user = user
        self.impact_service = ImpactService(provider)

    def run(
        self,
        start_year: int,
        end_year: int,
        age_group: str,
        budget: Optional[float] = None,
        objective: str = DEFAULT_OBJECTIVE,
        respect_grants: bool = True,
        intervention_settings: Optional[dict[int, InterventionSetting]] = None,
    ) -> OptimizationResult:
        seconds = {}
        started = time.perf_counter()
        settings = defaultdict(InterventionSetting, intervention_settings or {})

        grant_amounts = self._grant_amounts()
        budget_from_grants = budget is None
        if budget_from_grants:
            budget = sum(grant_amounts.values())
        if budget <= 0:
            raise BudgetOptimizationError(_("Set an amount on at least one grant to optimize for a budget."))
        always, optional = self._split_interventions(settings)
        mixes = self._mixes(optional)
        org_units = list(get_intervention_org_units(self.account).select_related("impact_mapping"))
        org_unit_ids = [org_unit.id for org_unit in org_units]
        eligible = self._eligible_org_unit_ids(always + optional, settings, org_unit_ids)
        deployments = self._deployments(org_units, always, mixes, eligible)

        values, populations = self._values(deployments, objective, age_group, start_year, end_year)
        seconds["impact"] = time.perf_counter() - started

        mark = time.perf_counter()
        costs, fixed_costs = self._costs(deployments, start_year, end_year)
        seconds["cost"] = time.perf_counter() - mark

        intervention_grants = {intervention.id: intervention.grant_id for intervention in always + optional}
        options = self._options(deployments, values, costs, intervention_grants)
        if not options:
            raise BudgetOptimizationError(_("The impact data has no values for this metric."))
        priority_tiers = {
            intervention.id: self._priority_tiers(settings[intervention.id], sorted(eligible[intervention.id]))
            for intervention in optional
            if settings[intervention.id].priority_metric_type_id
        }

        mark = time.perf_counter()
        try:
            choice = choose_mixes(
                options,
                fixed_costs,
                intervention_grants,
                budget,
                grant_amounts if respect_grants else {},
                priority_tiers,
            )
        except InfeasibleError as error:
            raise BudgetOptimizationError(
                _("The interventions set to always do not fit in the budget or the grant amounts.")
            ) from error
        seconds["solve"] = time.perf_counter() - mark

        deployed = [option for option in choice.values() if option.intervention_ids]
        used_interventions = {intervention_id for option in deployed for intervention_id in option.intervention_ids}
        planned_cost = sum(option.cost for option in choice.values()) + sum(
            fixed_costs.get(intervention_id, 0) for intervention_id in used_interventions
        )
        planned_averted = _per_person(
            objective, sum(option.averted for option in choice.values()), choice.values(), populations
        )
        planned_value = _per_person(
            objective,
            sum(values[(option.org_unit_id, option.intervention_ids)] for option in deployed),
            deployed,
            populations,
        )

        mark = time.perf_counter()
        currency = self._currency()
        scenario = self._write_scenario(
            choice,
            always + optional,
            start_year,
            end_year,
            name=_("Lowest {metric} for {budget}").format(
                metric=OBJECTIVE_LABELS[objective], budget=_money(budget, currency)
            ),
            description=self._describe(
                objective=objective,
                age_group=age_group,
                start_year=start_year,
                end_year=end_year,
                budget=budget,
                budget_from_grants=budget_from_grants,
                respect_grants=respect_grants,
                currency=currency,
                always=always,
                optional=optional,
                settings=settings,
                priority_tiers=priority_tiers,
                planned_cost=planned_cost,
                planned_averted=planned_averted,
                org_unit_count=len(choice),
            ),
        )
        seconds["write"] = time.perf_counter() - mark
        seconds["total"] = time.perf_counter() - started

        return OptimizationResult(
            scenario=scenario,
            objective=objective,
            respect_grants=respect_grants,
            budget=budget,
            planned_cost=planned_cost,
            planned_averted=planned_averted,
            planned_value=planned_value,
            org_unit_count=len(choice),
            mix_count=len(mixes),
            provider_calls=len({tuple(deployment) for deployment in deployments.values()}),
            seconds=seconds,
        )

    def _describe(
        self,
        objective,
        age_group,
        start_year,
        end_year,
        budget,
        budget_from_grants,
        respect_grants,
        currency,
        always,
        optional,
        settings,
        priority_tiers,
        planned_cost,
        planned_averted,
        org_unit_count,
    ) -> str:
        sentences = [
            _("Lowest {metric} for ages {age_group}, {start_year}-{end_year}, within {budget}.").format(
                metric=OBJECTIVE_LABELS[objective],
                age_group=age_group,
                start_year=start_year,
                end_year=end_year,
                budget=(_("{budget} (sum of grants)") if budget_from_grants else "{budget}").format(
                    budget=_money(budget, currency)
                ),
            ),
            _("Grant envelopes respected.") if respect_grants else _("Grant envelopes ignored."),
        ]
        if always:
            sentences.append(
                _("Always: {interventions}.").format(
                    interventions=", ".join(_intervention_name(intervention) for intervention in always)
                )
            )
        sentences.extend(self._layer_sentences(always + optional, settings, priority_tiers))
        sentences.append(
            _("Costs {cost} in {count} districts; expected reduction {reduction} compared with {baseline}.").format(
                cost=_money(planned_cost, currency),
                count=org_unit_count,
                reduction=_reduction(objective, planned_averted),
                baseline=_("the Always interventions only") if always else _("no interventions"),
            )
        )
        return " ".join(str(sentence) for sentence in sentences)

    def _layer_sentences(self, interventions, settings, priority_tiers) -> list[str]:
        """One sentence per intervention restricted by eligibility conditions or ordered by a priority layer."""
        metric_type_ids = set()
        for intervention in interventions:
            setting = settings[intervention.id]
            metric_type_ids.update(matching_criteria_metric_type_ids(setting.eligibility))
            if intervention.id in priority_tiers:
                metric_type_ids.add(setting.priority_metric_type_id)
        metric_types = MetricType.objects.filter(account=self.account, id__in=metric_type_ids).in_bulk()

        sentences = []
        for intervention in interventions:
            setting = settings[intervention.id]
            conditions = _conditions_text(setting.eligibility, metric_types)
            priority_layer = (
                metric_types.get(setting.priority_metric_type_id) if intervention.id in priority_tiers else None
            )
            values = {"intervention": _intervention_name(intervention), "conditions": conditions}
            if priority_layer:
                values.update(layer=priority_layer.name, order=_order_text(priority_layer, setting.priority_order))
            if conditions and priority_layer:
                sentences.append(
                    _("{intervention} only where {conditions}, in order of {layer}, {order}.").format(**values)
                )
            elif conditions:
                sentences.append(_("{intervention} only where {conditions}.").format(**values))
            elif priority_layer:
                sentences.append(_("{intervention} in order of {layer}, {order}.").format(**values))
        return sentences

    def _currency(self) -> str:
        settings = BudgetSettings.objects.filter(account=self.account).first()
        return settings.local_currency if settings else ""

    def _grant_amounts(self) -> dict[int, float]:
        grants = Grant.objects.filter(account=self.account, amount__gt=0)
        return {grant.id: float(grant.amount) for grant in grants}

    def _split_interventions(self, settings) -> tuple[list[Intervention], list[Intervention]]:
        """Return the interventions deployed everywhere they are eligible, and those the solver chooses among."""
        interventions = list(Intervention.objects.filter(intervention_category__account=self.account).order_by("id"))
        always = [intervention for intervention in interventions if settings[intervention.id].role == ROLE_ALWAYS]
        optional = [
            intervention
            for intervention in interventions
            if settings[intervention.id].role == ROLE_OPTIMIZE
            and self.impact_service.has_usable_impact_ref(intervention)
        ]
        if not optional and not always:
            raise BudgetOptimizationError(_("No intervention is mapped to the impact data."))
        return always, optional

    def _eligible_org_unit_ids(self, interventions, settings, org_unit_ids: list[int]) -> dict[int, set[int]]:
        by_criteria = {}
        eligible = {}
        for intervention in interventions:
            eligibility = settings[intervention.id].eligibility
            key = json.dumps(eligibility, sort_keys=True)
            if key not in by_criteria:
                by_criteria[key] = (
                    set(ScenarioRule.resolve_matched_org_units(self.account, eligibility))
                    if eligibility
                    else set(org_unit_ids)
                )
            eligible[intervention.id] = by_criteria[key]
        return eligible

    def _priority_tiers(self, setting: InterventionSetting, org_unit_ids: list[int]) -> list[list[int]]:
        """Group org units by their value on the priority layer, highest priority first.

        Numbers rank by value, text values by their position in the layer's legend. Org units
        without a value come last.
        """
        metric_type = MetricType.objects.get(id=setting.priority_metric_type_id, account=self.account)
        legend_domain = _legend_domain(metric_type)
        latest = {}
        rows = MetricValue.objects.filter(metric_type=metric_type, org_unit_id__in=org_unit_ids).values(
            "org_unit_id", "year", "value", "string_value"
        )
        for row in rows:
            rank = _rank(row["value"], row["string_value"], legend_domain)
            if rank is None:
                continue
            year = row["year"] if row["year"] is not None else float("-inf")
            if row["org_unit_id"] not in latest or year > latest[row["org_unit_id"]][0]:
                latest[row["org_unit_id"]] = (year, rank)

        by_rank = defaultdict(list)
        for org_unit_id, (_year, rank) in latest.items():
            by_rank[rank].append(org_unit_id)
        tiers = [
            sorted(by_rank[rank]) for rank in sorted(by_rank, reverse=setting.priority_order == PRIORITY_HIGH_FIRST)
        ]
        unranked = [org_unit_id for org_unit_id in org_unit_ids if org_unit_id not in latest]
        return tiers + [unranked] if unranked else tiers

    @staticmethod
    def _mixes(interventions: list[Intervention]) -> list[tuple[Intervention, ...]]:
        by_category = defaultdict(list)
        for intervention in interventions:
            by_category[intervention.intervention_category_id].append(intervention)
        choices = [[None, *category_interventions] for category_interventions in by_category.values()]
        mix_count = 1
        for category_choices in choices:
            mix_count *= len(category_choices)
        if mix_count > MAX_MIXES:
            raise BudgetOptimizationError(_("Too many intervention combinations to optimize."))
        return [
            tuple(intervention for intervention in combination if intervention is not None)
            for combination in itertools.product(*choices)
        ]

    @staticmethod
    def _deployments(org_units, always, mixes, eligible) -> dict[tuple, tuple[Intervention, ...]]:
        """Map each possible (org unit, interventions) choice to the interventions it deploys.

        Every choice holds the org unit's eligible "always" interventions. A mix is left out of an org
        unit when one of its interventions is not eligible there, or when it shares a category with
        an "always" intervention deployed there.
        """
        deployments = {}
        for org_unit in org_units:
            base = tuple(intervention for intervention in always if org_unit.id in eligible[intervention.id])
            base_categories = {intervention.intervention_category_id for intervention in base}
            for mix in mixes:
                if any(
                    org_unit.id not in eligible[intervention.id]
                    or intervention.intervention_category_id in base_categories
                    for intervention in mix
                ):
                    continue
                interventions = base + mix
                deployments[(org_unit, tuple(intervention.id for intervention in interventions))] = interventions
        return deployments

    def _values(self, deployments, objective, age_group, start_year, end_year):
        """Return the objective per org unit and deployed interventions, and the population of each org unit.

        A rate is weighted by population, so that its sum over org units is proportional to the
        population-weighted rate the impact service reports for them.
        """
        by_interventions = defaultdict(dict)
        for (org_unit, key), interventions in deployments.items():
            by_interventions[key][org_unit] = list(interventions)

        values = {}
        populations = {}
        for key, org_unit_interventions in by_interventions.items():
            breakdown = self.impact_service.get_impact(org_unit_interventions, age_group, start_year, end_year)
            for metrics in breakdown.org_units:
                value = getattr(metrics, objective).value
                if value is None:
                    continue
                if objective in RATE_OBJECTIVES:
                    if not metrics.population:
                        continue
                    value *= metrics.population
                    populations[metrics.org_unit_id] = metrics.population
                values[(metrics.org_unit_id, key)] = value
        return values, populations

    def _costs(self, deployments, start_year, end_year):
        pairs = {
            (org_unit, intervention)
            for (org_unit, _key), interventions in deployments.items()
            for intervention in interventions
        }
        assignments = [
            InterventionAssignment(org_unit=org_unit, intervention=intervention) for org_unit, intervention in pairs
        ]
        service = BudgetCalculationService.for_assignments(self.account, start_year, end_year, assignments)
        costs = defaultdict(float)
        fixed_costs = defaultdict(float)
        for year in range(start_year, end_year + 1):
            for row in service.compute_line_rows(year):
                if row.org_unit_id is None:
                    fixed_costs[row.intervention_id] += float(row.total_cost)
                else:
                    costs[(row.org_unit_id, row.intervention_id)] += float(row.total_cost)
        return costs, dict(fixed_costs)

    @staticmethod
    def _options(deployments, values, costs, intervention_grants) -> list[MixOption]:
        """One option per deployment, measured against the org unit's deployment with the fewest interventions."""
        baseline_keys = {}
        for org_unit, key in deployments:
            if org_unit.id not in baseline_keys or len(key) < len(baseline_keys[org_unit.id]):
                baseline_keys[org_unit.id] = key

        options = []
        for org_unit, intervention_ids in deployments:
            baseline = values.get((org_unit.id, baseline_keys[org_unit.id]))
            value = values.get((org_unit.id, intervention_ids))
            if baseline is None or value is None:
                continue
            cost_by_grant = defaultdict(float)
            for intervention_id in intervention_ids:
                grant_id = intervention_grants[intervention_id]
                if grant_id is not None:
                    cost_by_grant[grant_id] += costs[(org_unit.id, intervention_id)]
            options.append(
                MixOption(
                    org_unit_id=org_unit.id,
                    intervention_ids=intervention_ids,
                    averted=baseline - value,
                    cost=sum(costs[(org_unit.id, intervention_id)] for intervention_id in intervention_ids),
                    cost_by_grant=dict(cost_by_grant),
                )
            )
        return options

    @transaction.atomic
    def _write_scenario(self, choice, interventions, start_year, end_year, name, description) -> Scenario:
        org_unit_ids_by_intervention = defaultdict(list)
        for option in choice.values():
            for intervention_id in option.intervention_ids:
                org_unit_ids_by_intervention[intervention_id].append(option.org_unit_id)

        scenario = Scenario.objects.create(
            account=self.account,
            created_by=self.user,
            name=self._unique_name(name),
            description=description,
            start_year=start_year,
            end_year=end_year,
        )
        create_footprint_rules(
            scenario,
            group_interventions_by_footprint(org_unit_ids_by_intervention),
            self.user,
            intervention_names={intervention.id: _intervention_name(intervention) for intervention in interventions},
        )
        scenario.refresh_assignments(self.user)
        return scenario

    def _unique_name(self, name: str) -> str:
        taken = set(Scenario.objects.filter(account=self.account, name__startswith=name).values_list("name", flat=True))
        candidate, number = name, 1
        while candidate in taken:
            number += 1
            candidate = f"{name} ({number})"
        return candidate


def default_age_group(provider: ImpactProvider) -> str:
    age_groups = provider.get_age_groups()
    for candidate in ("0-100", "allAges", "all"):
        if candidate in age_groups:
            return candidate
    return age_groups[-1]


def optimize_for_budget(
    account: Account,
    provider: ImpactProvider,
    user: User,
    start_year: Optional[int] = None,
    end_year: Optional[int] = None,
    age_group: Optional[str] = None,
    budget: Optional[float] = None,
    objective: str = DEFAULT_OBJECTIVE,
    respect_grants: bool = True,
    intervention_settings: Optional[dict[int, InterventionSetting]] = None,
) -> OptimizationResult:
    min_year, max_year = provider.get_year_range()
    return BudgetOptimizer(account, provider, user).run(
        start_year or min_year,
        end_year or max_year,
        age_group or default_age_group(provider),
        budget,
        objective,
        respect_grants,
        intervention_settings,
    )
