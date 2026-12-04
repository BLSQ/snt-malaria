from typing import Optional

from django.contrib.auth.models import User
from django.contrib.postgres.fields import ArrayField
from django.db import connection, models, transaction
from django.db.models import Deferrable, F, Q

from iaso.models import MetricValue
from iaso.utils.jsonlogic import jsonlogic_to_exists_q_clauses
from iaso.utils.models.color import ColorField
from iaso.utils.models.soft_deletable import (
    DefaultSoftDeletableManager,
    IncludeDeletedSoftDeletableManager,
    OnlyDeletedSoftDeletableManager,
    SoftDeletableModel,
)
from iaso.utils.validators import JSONSchemaValidator
from plugins.snt_malaria.models.account_settings import get_intervention_org_units
from plugins.snt_malaria.models.scenario_rule_cost_override import ScenarioRuleCostOverride


class Scenario(SoftDeletableModel):
    class Meta:
        app_label = "snt_malaria"
        ordering = ["-updated_at"]
        constraints = [
            models.CheckConstraint(
                check=models.Q(start_year__lte=models.F("end_year")),
                name="%(app_label)s_%(class)s_start_year_lte_end_year",
            ),
            models.UniqueConstraint(
                fields=["account", "name"],
                name="scenario_name_account_unique",
                condition=Q(deleted_at__isnull=True),
            ),
        ]

    account = models.ForeignKey("iaso.Account", on_delete=models.CASCADE)
    created_by = models.ForeignKey(User, on_delete=models.PROTECT)
    name = models.CharField(max_length=255, blank=False, null=False)
    description = models.TextField(blank=True)
    start_year = models.IntegerField(blank=False, null=False)
    end_year = models.IntegerField(blank=False, null=False)
    data_layer_years = models.JSONField(default=dict, blank=True)
    is_locked = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = DefaultSoftDeletableManager()
    objects_only_deleted = OnlyDeletedSoftDeletableManager()
    objects_include_deleted = IncludeDeletedSoftDeletableManager()

    def __str__(self):
        return f"{self.name} {self.updated_at} {self.id}"

    @property
    def years(self) -> range:
        return range(self.start_year, self.end_year + 1)

    def get_next_available_priority(self):
        """
        Returns the highest priority of existing rules + 1, or 1 if there is no rule yet.
        The rule with the highest number has the highest priority, meaning that its assignments
        will be applied first and will block the ones from other rules in case of conflicts.
        """
        if not self.rules.exists():
            return 1
        return self.rules.aggregate(max_priority=models.Max("priority"))["max_priority"] + 1

    @transaction.atomic()
    def free_priority_after(self, priority: int) -> int:
        """
        Shifts every rule ranked above `priority` up by one and returns the freed slot,
        so a new rule can be inserted right after the rule holding `priority`.
        """
        with connection.cursor() as cursor:
            cursor.execute("SET CONSTRAINTS scenario_rule_priority_unique DEFERRED")
        self.rules.filter(priority__gt=priority).update(priority=F("priority") + 1)
        return priority + 1

    @transaction.atomic()
    def refresh_assignments(self, user: User) -> None:
        self.intervention_assignments.all().delete()
        new_assignments = {}
        for rule in self.rules.order_by("-priority"):
            rule.refresh_assignments(user, new_assignments)

        # Bump updated_at so the impact API cache (keyed on this timestamp) self-invalidates.
        self.save()


SCENARIO_RULE_MATCHING_CRITERIA_SCHEMA = {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "required": ["and"],
    "additionalProperties": False,
    "properties": {
        "and": {"type": "array", "minItems": 1, "items": {"$ref": "#/$defs/condition"}},
    },
    "$defs": {
        "condition": {
            "type": "object",
            "minProperties": 1,
            "maxProperties": 1,
            "additionalProperties": False,
            "patternProperties": {
                "^(==|<=|>=|<|>)$": {
                    "type": "array",
                    "minItems": 2,
                    "maxItems": 2,
                    "items": [{"$ref": "#/$defs/varObject"}, {"$ref": "#/$defs/value"}],
                }
            },
        },
        "varObject": {
            "type": "object",
            "required": ["var"],
            "additionalProperties": False,
            "properties": {"var": {"type": "integer"}},
        },
        "value": {
            "anyOf": [{"type": "string", "minLength": 1}, {"type": "number"}, {"type": "integer"}, {"type": "boolean"}]
        },
    },
}


def matching_criteria_metric_type_ids(matching_criteria: Optional[dict]) -> set[int]:
    return {next(iter(condition.values()))[0]["var"] for condition in (matching_criteria or {}).get("and", [])}


class ScenarioRuleQuerySet(models.QuerySet):
    def bulk_update_with_deferred_constraint(self, objs, fields, batch_size=None):
        """
        Use this to bulk update ScenarioRule whose priority have changed.
        Updating ScenarioRule priorities with vanilla bulk_update fails, because
        bulk_updates processes rows one by one, which does not respect the unicity constraint on scenario and priority.
        """
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SET CONSTRAINTS scenario_rule_priority_unique DEFERRED")
            return super().bulk_update(objs, fields, batch_size)


def _match_numeric_label_as_number(condition: dict) -> dict:
    """Lets an "equal to" text condition such as "3" also match metric values stored as the number 3."""
    if "==" not in condition:
        return condition
    field, label = condition["=="]
    if not isinstance(label, str):
        return condition
    try:
        number = float(label)
    except ValueError:
        return condition
    return {"or": [condition, {"==": [field, number]}]}


class ScenarioRule(models.Model):
    scenario = models.ForeignKey(Scenario, on_delete=models.CASCADE, related_name="rules")
    name = models.CharField(max_length=255, blank=True)
    priority = models.PositiveSmallIntegerField()
    color = ColorField()

    # Matching criteria determines how org units are selected for this rule:
    # - {"and": [...]} — jsonlogic criteria evaluated against MetricValues
    #                    (must match format for jsonlogic_to_exists_q_clauses, single nesting level only)
    # - null           — inclusion-only rule, org units come solely from org_units_included
    #                    (this is also how a rule that should match every org unit is expressed - by
    #                    listing them all explicitly in org_units_included, resolved once up front)
    matching_criteria = models.JSONField(
        blank=True, null=True, validators=[JSONSchemaValidator(schema=SCENARIO_RULE_MATCHING_CRITERIA_SCHEMA)]
    )

    # Those fields are mainly used to keep track on org units setup in the UI.
    # Foreign keys to org units are managed by intervention_assignments.
    org_units_matched = ArrayField(models.IntegerField(), blank=True, default=list)  # from matching_criteria
    org_units_excluded = ArrayField(models.IntegerField(), blank=True, default=list)
    org_units_included = ArrayField(models.IntegerField(), blank=True, default=list)
    org_units_scope = ArrayField(models.IntegerField(), blank=True, default=list)

    interventions = models.ManyToManyField(
        "Intervention", blank=True, related_name="scenario_rules", through="ScenarioRuleIntervention"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, on_delete=models.PROTECT, related_name="created_scenario_rules")
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        User, on_delete=models.PROTECT, related_name="updated_scenario_rules", null=True, blank=True
    )

    objects = ScenarioRuleQuerySet.as_manager()

    class Meta:
        app_label = "snt_malaria"
        ordering = ["-updated_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["scenario", "priority"],
                name="scenario_rule_priority_unique",
                deferrable=Deferrable.IMMEDIATE,
            )
        ]

    def __str__(self) -> str:
        return f"{self.scenario} - {self.name or f'Rule {self.priority}'}"

    def save(self, *args, **kwargs):
        self.clean_fields()  # forces validation checks when calling save() directly or indirectly (objects.create())
        super().save(*args, **kwargs)

    @staticmethod
    def resolve_matched_org_units(account, matching_criteria, data_layer_years=None):
        """Evaluate matching_criteria and return the raw list of matched org unit IDs.

        This is the criteria-only result, before exclusion/inclusion overrides.

        1. start from the account's valid geo-located org units at the configured
           intervention_org_unit_type level (get_intervention_org_units)
        2. intersect with org units whose MetricValues satisfy matching_criteria (JSONLogic)

        data_layer_years maps metric_type_id -> year. For each metric type referenced in
        matching_criteria: if a year is configured, year=<that year> is preferred, falling back to
        year=NULL (timeless values) when no data exists for that metric type at that year. If no year
        is configured for a metric type, its values are not filtered by year at all.
        """
        if matching_criteria is None:
            return []

        org_units = get_intervention_org_units(account)

        metric_values = MetricValue.objects.filter(metric_type__account=account, org_unit_id__isnull=False)

        data_layer_years = {int(mt_id): year for mt_id, year in (data_layer_years or {}).items()}

        conditions = matching_criteria.get("and", [])
        year_q = Q()
        for condition in conditions:
            op = next(iter(condition))
            mt_id = condition[op][0]["var"]
            year = data_layer_years.get(mt_id)
            if year is None:
                year_q |= Q(metric_type_id=mt_id)
            elif metric_values.filter(metric_type_id=mt_id, year=year).exists():
                year_q |= Q(metric_type_id=mt_id, year=year)
            else:
                year_q |= Q(metric_type_id=mt_id, year__isnull=True)
        if conditions:
            metric_values = metric_values.filter(year_q)
            matching_criteria = {"and": [_match_numeric_label_as_number(c) for c in conditions]}

        q = jsonlogic_to_exists_q_clauses(matching_criteria, metric_values, "metric_type_id", "org_unit_id")
        matched_ids = metric_values.filter(q).distinct().values_list("org_unit_id", flat=True)
        return list(org_units.filter(id__in=matched_ids).values_list("id", flat=True).distinct())

    @staticmethod
    def resolve_all_org_unit_ids(account) -> list[int]:
        """Every org unit id a rule could target for this account, at the configured intervention
        level. There is no "match all" sentinel in matching_criteria - a rule matches everyone only
        by explicitly including every one of them in org_units_included, resolved from this."""
        return list(get_intervention_org_units(account).values_list("id", flat=True).distinct())

    @staticmethod
    def covers_all_org_units(
        org_units_included, account=None, account_org_unit_ids: Optional[list[int]] = None
    ) -> bool:
        """Whether org_units_included already amounts to "every org unit" for this account - a
        read-only signal (never persisted) used to: tell the AI chat which of a scenario's *existing*
        rules currently match everyone (without ever exposing the real org unit ids themselves), and
        to detect a rule moving away from match-all so its now-stale org_units_included snapshot gets
        cleared (see scenario_rule_ai.rule_set._rule_spec_to_payload). Pass `account_org_unit_ids`
        when already resolved (the only case `account` itself can be omitted), to avoid re-querying
        it for every rule."""
        if not org_units_included:
            return False
        all_ids = (
            account_org_unit_ids if account_org_unit_ids is not None else ScenarioRule.resolve_all_org_unit_ids(account)
        )
        return set(org_units_included) == set(all_ids)

    @staticmethod
    def resolve_org_unit_ids(
        matching_criteria,
        org_units_matched: list[int],
        org_units_excluded: list[int],
        org_units_included: list[int],
    ) -> set[int]:
        """Resolve the set of org unit ids a rule targets, given its matching mode and
        exclusion/inclusion overrides. Shared between ScenarioRule._compute_org_unit_ids and
        the preview endpoint, since both need the same set algebra.
        """
        included = set(org_units_included)
        if matching_criteria is None:
            return included
        matched = set(org_units_matched)
        if not matched and not included:
            return set()
        excluded = set(org_units_excluded)
        return (matched - excluded) | included

    @staticmethod
    def resolve_draft_org_unit_ids(
        account,
        matching_criteria,
        org_units_excluded: list[int],
        org_units_included: list[int],
        data_layer_years=None,
    ) -> set[int]:
        """Resolve the org unit ids a not-yet-saved rule would target."""
        matched = ScenarioRule.resolve_matched_org_units(account, matching_criteria, data_layer_years=data_layer_years)
        return ScenarioRule.resolve_org_unit_ids(matching_criteria, matched, org_units_excluded, org_units_included)

    def _compute_org_unit_ids(self) -> set[int]:
        """Resolve the set of org unit ids this rule targets based on its matching mode."""
        return ScenarioRule.resolve_org_unit_ids(
            self.matching_criteria,
            self.org_units_matched,
            self.org_units_excluded,
            self.org_units_included,
        )

    def refresh_assignments(self, user: User, previous_assignments: dict[int, set[int]]) -> None:
        # """
        # Refresh intervention assignment based on this rule.
        # This method should be called for each rule of a scenario, in the order of their priority (highest priority first),
        # and with a dict of previous assignments that is updated at each step to make sure that we don't create duplicate assignments for the same org unit and intervention category.

        # If a rule has two intervention of the same category, only the first one will be assigned.

        # previous_assignments is a dict where keys are intervention category ids and values are sets of org unit ids that already have an assignment for this category from a higher priority rule. This is used to make sure that we don't create multiple assignments for the same org unit and intervention category, as the rule priority should determine which intervention gets assigned in case of overlap.
        # This dict is updated in place with the new assignments created by this method.
        # """
        from plugins.snt_malaria.models.intervention import InterventionAssignment

        if not self.interventions.exists():
            return

        org_unit_ids = self._compute_org_unit_ids()
        if not org_unit_ids:
            # No org units to assign to (no matched, included, or "match all" org units)
            return

        intervention_assignments_to_create = []
        rule_interventions = self.scenarioruleintervention_set.select_related("intervention").order_by("id")
        for rule_intervention in rule_interventions:
            intervention = rule_intervention.intervention
            category_id = intervention.intervention_category_id
            if category_id not in previous_assignments:
                previous_assignments[category_id] = set()

            previous_assignments_for_category = previous_assignments[category_id]
            for org_unit_id in org_unit_ids:
                if org_unit_id in previous_assignments_for_category:
                    # This means that a higher priority rule already assigned an intervention for this category and org unit, so we skip creating this assignment
                    continue

                # Create the assignment
                intervention_assignments_to_create.append(
                    InterventionAssignment(
                        rule=self,
                        intervention_id=intervention.id,
                        org_unit_id=org_unit_id,
                        grant_id=rule_intervention.grant_id,
                        created_by=user,
                        scenario_id=self.scenario_id,
                    )
                )

                # Update the dict to keep track of this new assignment
                previous_assignments_for_category.add(org_unit_id)

        InterventionAssignment.objects.bulk_create(intervention_assignments_to_create)


class ScenarioRuleInterventionQuerySet(models.QuerySet):
    def in_active_scenarios(self):
        return self.filter(scenario_rule__scenario__deleted_at__isnull=True)

    def in_deleted_scenarios(self):
        return self.filter(scenario_rule__scenario__deleted_at__isnull=False)

    def remove_from_rules(self) -> set[int]:
        """Delete these links and every rule left without an intervention. Returns the affected scenario ids."""
        rule_ids = set(self.values_list("scenario_rule_id", flat=True))
        scenario_ids = set(self.values_list("scenario_rule__scenario_id", flat=True))
        self.delete()
        ScenarioRule.objects.filter(id__in=rule_ids, interventions__isnull=True).delete()
        return scenario_ids

    def replace_in_rules(self, replacement) -> set[int]:
        """Point these links at `replacement`, keeping their deployment years and grant but not their cost
        overrides. A rule already using `replacement` just loses the link. Returns the affected scenario ids.
        """
        scenario_ids = set(self.values_list("scenario_rule__scenario_id", flat=True))
        rules_using_replacement = ScenarioRuleIntervention.objects.filter(intervention=replacement).values(
            "scenario_rule_id"
        )
        self.filter(scenario_rule_id__in=rules_using_replacement).delete()
        ScenarioRuleCostOverride.objects.filter(rule_intervention__in=self).delete()
        self.update(intervention=replacement)
        return scenario_ids


class ScenarioRuleIntervention(models.Model):
    """Explicit through table for ScenarioRule.interventions.

    Uses on_delete=PROTECT on `intervention` so that deleting an Intervention that is
    still referenced by a rule is blocked at the DB level, instead of silently cascading.
    Links from soft-deleted scenarios are not meant to block it: see `remove_from_rules`.

    Also holds how the rule deploys the intervention: the years it is deployed in, a grant replacing
    the intervention's default grant (copied onto the rule's assignments), and the cost line values
    in `cost_overrides` (see ScenarioRuleCostOverride).
    """

    scenario_rule = models.ForeignKey(ScenarioRule, on_delete=models.CASCADE)
    intervention = models.ForeignKey("Intervention", on_delete=models.PROTECT)
    # Null means deployed in every year of the scenario.
    deployment_years = ArrayField(models.PositiveSmallIntegerField(), null=True, blank=True)
    grant = models.ForeignKey(
        "Grant", on_delete=models.SET_NULL, null=True, blank=True, related_name="scenario_rule_interventions"
    )

    objects = ScenarioRuleInterventionQuerySet.as_manager()

    class Meta:
        app_label = "snt_malaria"
        unique_together = [["scenario_rule", "intervention"]]

    def __str__(self) -> str:
        return f"{self.scenario_rule} - {self.intervention}"

    def is_deployed_in(self, year: int) -> bool:
        return self.deployment_years is None or year in self.deployment_years
