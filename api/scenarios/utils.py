import logging

import pandas as pd

from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone

from plugins.snt_malaria.models.intervention import Intervention, InterventionAssignment
from plugins.snt_malaria.models.scenario import Scenario, ScenarioRule, ScenarioRuleIntervention
from plugins.snt_malaria.models.scenario_rule_cost_override import OVERRIDE_VALUE_FIELDS, ScenarioRuleCostOverride
from plugins.snt_malaria.services.scenario_rules import create_footprint_rules, group_interventions_by_footprint


logger = logging.getLogger(__name__)


def get_intervention_column(name, code):
    return f"{name} - {code}"


def get_scenario(user, base_name="Scenario"):
    now = timezone.now()
    return Scenario(
        name=f"{base_name} {now.strftime('%Y-%m-%d %H:%M:%S')}",
        created_by=user,
        account=user.iaso_profile.account,
        start_year=now.year,
        end_year=now.year + 3,
    )


def get_interventions(account):
    return Intervention.objects.filter(intervention_category__account=account).values("id", "name", "code")


def get_csv_headers(interventions):
    csv_header_columns = ["org_unit_id", "org_unit_name"]
    intervention_names = interventions.values_list("name", "code").order_by("name")
    csv_header_columns.extend([get_intervention_column(name, code) for name, code in intervention_names])
    return csv_header_columns


def get_missing_headers(df, interventions):
    file_headers = df.columns.tolist()
    csv_headers = get_csv_headers(interventions)
    return [header for header in csv_headers if header not in file_headers]


def get_csv_row(org_unit_id, org_unit_name, org_unit_interventions, interventions):
    row = [org_unit_id, org_unit_name]
    for intervention in interventions:
        if any(assignment.intervention.id == intervention.id for assignment in org_unit_interventions):
            row.append(1)
        else:
            row.append(0)

    return row


def get_assignments_from_row(user, scenario, row, interventions):
    assignments = []
    for intervention in interventions:
        intervention_name = get_intervention_column(intervention["name"], intervention["code"])

        assigned_value = row[intervention_name]
        if assigned_value == 1:
            logger.debug(
                f"creating intervention with name {intervention_name} and id {intervention['id']} and for OU {row['org_unit_id']}"
            )
            assignment = InterventionAssignment(
                scenario=scenario,
                org_unit_id=row["org_unit_id"],
                intervention_id=intervention["id"],
                created_by=user,
            )
            assignments.append(assignment)
    return assignments


def _build_intervention_groups(
    assignment_df: pd.DataFrame,
    interventions_qs,
) -> list[dict]:
    org_unit_ids_by_intervention = {}
    for intervention in interventions_qs:
        col_name = get_intervention_column(intervention["name"], intervention["code"])
        if col_name not in assignment_df.columns:
            continue
        org_unit_ids = assignment_df.loc[assignment_df[col_name] == 1, "org_unit_id"]
        org_unit_ids_by_intervention[intervention["id"]] = [int(org_unit_id) for org_unit_id in org_unit_ids]
    return group_interventions_by_footprint(org_unit_ids_by_intervention)


def create_rules_from_import(
    scenario: Scenario,
    assignment_df: pd.DataFrame,
    interventions_qs,
    user: User,
) -> list[ScenarioRule]:
    """Create ScenarioRules from a CSV import's assignment DataFrame, one per intervention footprint."""
    return create_footprint_rules(scenario, _build_intervention_groups(assignment_df, interventions_qs), user)


def duplicate_rules(scenario_from: Scenario, scenario_to: Scenario, user: User):
    rule_interventions = ScenarioRuleIntervention.objects.prefetch_related("cost_overrides")
    for rule in scenario_from.rules.prefetch_related(
        models.Prefetch("scenarioruleintervention_set", queryset=rule_interventions)
    ):
        new_rule = ScenarioRule.objects.create(
            scenario=scenario_to,
            name=rule.name,
            priority=rule.priority,
            color=rule.color,
            matching_criteria=rule.matching_criteria,
            org_units_matched=rule.org_units_matched,
            org_units_excluded=rule.org_units_excluded,
            org_units_included=rule.org_units_included,
            org_units_scope=rule.org_units_scope,
            created_by=user,
        )
        for rule_intervention in rule.scenarioruleintervention_set.all():
            new_rule_intervention = ScenarioRuleIntervention.objects.create(
                scenario_rule=new_rule,
                intervention_id=rule_intervention.intervention_id,
                deployment_years=rule_intervention.deployment_years,
                grant_id=rule_intervention.grant_id,
            )
            ScenarioRuleCostOverride.objects.bulk_create(
                ScenarioRuleCostOverride(
                    rule_intervention=new_rule_intervention,
                    cost_line_id=override.cost_line_id,
                    year=override.year,
                    **{field: getattr(override, field) for field in OVERRIDE_VALUE_FIELDS},
                )
                for override in rule_intervention.cost_overrides.all()
            )
