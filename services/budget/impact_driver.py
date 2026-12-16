import logging

from collections import defaultdict
from dataclasses import dataclass, field
from decimal import Decimal
from enum import Enum

from plugins.snt_malaria.api.impact.cache import get_or_compute_scenario_impact
from plugins.snt_malaria.providers.impact import get_provider_for_account
from plugins.snt_malaria.providers.impact.base import ImpactProviderError
from plugins.snt_malaria.services.impact import ImpactIssueKind


logger = logging.getLogger(__name__)


class ImpactProviderIssueKind(str, Enum):
    NO_IMPACT_PROVIDER = "no_impact_provider"
    IMPACT_PROVIDER_ERROR = "impact_provider_error"


ISSUE_KIND_ORDER = [kind.value for kind in [*ImpactProviderIssueKind, *ImpactIssueKind]]


class _AgeGroupIssues:
    """The issues of one age group's impact, looked up per costed cell."""

    def __init__(self, provider_issue=None):
        self.provider_issue = provider_issue
        self.years_not_covered = None
        self.by_org_unit_id = defaultdict(list)

    @classmethod
    def from_impact(cls, impact):
        issues = cls()
        for issue in impact["issues"]:
            if issue["kind"] == ImpactIssueKind.YEARS_NOT_COVERED:
                issues.years_not_covered = issue
                continue
            for org_unit in issue.get("org_units", ()):
                issues.by_org_unit_id[org_unit["org_unit_id"]].append(issue)
        return issues

    def for_cell(self, org_unit_id, year):
        """A provider-wide issue, else a year issue, else the org unit's issues: the broadest one explains it all."""
        if self.provider_issue:
            return [self.provider_issue]
        if self.years_not_covered and not self._is_covered(year):
            return [self.years_not_covered]
        return self.by_org_unit_id.get(org_unit_id, [])

    def _is_covered(self, year):
        min_year, max_year = self.years_not_covered["min_year"], self.years_not_covered["max_year"]
        return min_year is not None and min_year <= year <= max_year


@dataclass
class _RecordedIssue:
    issue: dict
    line_ids: set = field(default_factory=set)
    org_unit_ids: set = field(default_factory=set)

    def to_budget_issue(self):
        """The issue with the cost lines it affects, and only the costed org units it affects.

        A provider issue affects every year, years_not_covered the years outside min_year..max_year, and the others
        the years within.
        """
        budget_issue = {**self.issue, "cost_line_ids": sorted(self.line_ids)}
        if "org_units" in self.issue:
            budget_issue["org_units"] = [
                org_unit for org_unit in self.issue["org_units"] if org_unit["org_unit_id"] in self.org_unit_ids
            ]
        return budget_issue


class BudgetImpactDriver:
    """Impact metric values of the impact-driven cost lines, predicted from each org unit's intervention mix, and
    the impact issues of the cells they cost."""

    def __init__(self, scenario, cost_lines, costed_intervention_ids):
        self._value_by_key = {}
        self._issues_by_age_group = {}
        self._recorded_issues = {}

        metrics_by_age_group = defaultdict(set)
        for line in cost_lines:
            if line.is_impact_driven and line.intervention_id in costed_intervention_ids:
                metrics_by_age_group[line.impact_age_group].add(line.impact_metric)
        if metrics_by_age_group:
            self._load(scenario, metrics_by_age_group)

    def _load(self, scenario, metrics_by_age_group):
        provider = get_provider_for_account(scenario.account)
        if provider is None:
            no_provider = _AgeGroupIssues({"kind": ImpactProviderIssueKind.NO_IMPACT_PROVIDER.value})
            self._issues_by_age_group = dict.fromkeys(metrics_by_age_group, no_provider)
            return

        # Fetched for the whole scenario so every org unit selection shares one cache entry.
        for age_group, metrics in sorted(metrics_by_age_group.items()):
            try:
                impact = get_or_compute_scenario_impact(
                    provider, scenario, age_group, scenario.start_year, scenario.end_year
                )
            except ImpactProviderError:
                logger.exception("Impact provider failed for the budget of scenario %d", scenario.id)
                self._issues_by_age_group[age_group] = _AgeGroupIssues(
                    {"kind": ImpactProviderIssueKind.IMPACT_PROVIDER_ERROR.value}
                )
                continue
            self._issues_by_age_group[age_group] = _AgeGroupIssues.from_impact(impact)
            for year_impact in impact["by_year"]:
                for org_unit_impact in year_impact["org_units"]:
                    for metric in metrics:
                        value = org_unit_impact[metric]["value"]
                        if value is not None:
                            key = (org_unit_impact["org_unit_id"], year_impact["year"], metric, age_group)
                            self._value_by_key[key] = Decimal(str(value))

    def value(self, line, org_unit_id, year):
        """The line's predicted metric for the org unit and year, or None when there is none.

        Records the impact issues explaining the cell, as it gets costed."""
        self._record_issues(line, org_unit_id, year)
        return self._value_by_key.get((org_unit_id, year, line.impact_metric, line.impact_age_group))

    def _record_issues(self, line, org_unit_id, year):
        for issue in self._issues_by_age_group[line.impact_age_group].for_cell(org_unit_id, year):
            key = (issue["kind"], tuple(intervention["id"] for intervention in issue.get("interventions", ())))
            recorded = self._recorded_issues.get(key)
            if recorded is None:
                recorded = self._recorded_issues[key] = _RecordedIssue(issue)
            recorded.line_ids.add(line.id)
            recorded.org_unit_ids.add(org_unit_id)

    def issues(self):
        return sorted(
            (recorded.to_budget_issue() for recorded in self._recorded_issues.values()),
            key=lambda issue: (
                ISSUE_KIND_ORDER.index(issue["kind"]),
                [intervention["name"] for intervention in issue.get("interventions", ())],
            ),
        )
