from collections import defaultdict
from collections.abc import Iterable
from typing import Optional

from django.contrib.auth.models import User

from iaso.utils.colors import COLOR_CHOICES, DISPERSED_COLOR_ORDER
from plugins.snt_malaria.models.scenario import Scenario, ScenarioRule


def dispersed_color(index: int) -> str:
    """Return a color from COLOR_CHOICES using the dispersed ordering for visual distinctness."""
    palette_index = DISPERSED_COLOR_ORDER[index % len(DISPERSED_COLOR_ORDER)]
    return COLOR_CHOICES[palette_index][0]


def group_interventions_by_footprint(org_unit_ids_by_intervention: dict[int, Iterable[int]]) -> list[dict]:
    """
    Group interventions by their footprint, i.e. the exact set of org units they are deployed in.

    Returns a list of dicts, largest footprint first:
        {
            "intervention_ids": frozenset of intervention ids,
            "org_unit_ids": list of org unit ids,
        }
    """
    footprint_interventions: dict[frozenset[int], set[int]] = defaultdict(set)
    for intervention_id, org_unit_ids in org_unit_ids_by_intervention.items():
        footprint = frozenset(org_unit_ids)
        if footprint:
            footprint_interventions[footprint].add(intervention_id)

    groups = [
        {"intervention_ids": frozenset(intervention_ids), "org_unit_ids": sorted(footprint)}
        for footprint, intervention_ids in footprint_interventions.items()
    ]
    return sorted(groups, key=lambda group: (-len(group["org_unit_ids"]), min(group["intervention_ids"])))


def create_footprint_rules(
    scenario: Scenario,
    groups: list[dict],
    user: User,
    intervention_names: Optional[dict[int, str]] = None,
) -> list[ScenarioRule]:
    """Create one inclusion-only rule per footprint group from `group_interventions_by_footprint`.

    Each intervention appears in exactly one rule. Broader footprints get lower priorities. When
    `intervention_names` is given, each rule is named after its interventions.
    """
    if not groups:
        return []

    rules = [
        ScenarioRule(
            scenario=scenario,
            name=(
                " + ".join(sorted(intervention_names[intervention_id] for intervention_id in group["intervention_ids"]))
                if intervention_names
                else ""
            ),
            priority=idx + 1,
            color=dispersed_color(idx),
            matching_criteria=None,
            org_units_matched=[],
            org_units_excluded=[],
            org_units_included=group["org_unit_ids"],
            org_units_scope=[],
            created_by=user,
        )
        for idx, group in enumerate(groups)
    ]
    ScenarioRule.objects.bulk_create(rules)

    for rule, group in zip(rules, groups):
        rule.interventions.set(group["intervention_ids"])

    return rules
