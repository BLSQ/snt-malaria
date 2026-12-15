import { useSafeIntl } from 'bluesquare-components';
import {
    formatYearRange,
    formatYears,
} from '../../compareCustomize/utils/yearRange';
import { MESSAGES } from '../../messages';
import { BudgetImpactIssue } from '../types/budget';

type FormatMessage = ReturnType<typeof useSafeIntl>['formatMessage'];

type YearsNotCoveredIssue = Extract<
    BudgetImpactIssue,
    { kind: 'years_not_covered' }
>;

export type ImpactIssueYears = {
    issue: BudgetImpactIssue;
    years: number[];
};

export type CostItem = {
    name: string;
    interventionId: number;
};

export type AffectedImpactIssue = ImpactIssueYears & {
    costItems: CostItem[];
};

const getCoveredYearRange = ({
    min_year: minYear,
    max_year: maxYear,
}: YearsNotCoveredIssue): [number, number] | undefined =>
    minYear !== null && maxYear !== null ? [minYear, maxYear] : undefined;

const affectsYear = (issue: BudgetImpactIssue, isCovered: boolean): boolean => {
    switch (issue.kind) {
        case 'no_impact_provider':
        case 'impact_provider_error':
            return true;
        case 'years_not_covered':
            return !isCovered;
        case 'org_units_not_found':
        case 'unmatched_intervention_mix':
        case 'intervention_without_impact_ref':
            return isCovered;
    }
};

/** Each issue with the years it affects out of `years`. */
export const getImpactIssueYears = (
    issues: BudgetImpactIssue[],
    years: number[],
): ImpactIssueYears[] => {
    const yearsNotCovered = issues.find(
        (issue): issue is YearsNotCoveredIssue =>
            issue.kind === 'years_not_covered',
    );
    const coveredRange =
        yearsNotCovered && getCoveredYearRange(yearsNotCovered);
    const isCovered = (year: number) =>
        !yearsNotCovered ||
        (coveredRange !== undefined &&
            year >= coveredRange[0] &&
            year <= coveredRange[1]);
    return issues.flatMap(issue => {
        const affectedYears = years.filter(year =>
            affectsYear(issue, isCovered(year)),
        );
        return affectedYears.length > 0
            ? [{ issue, years: affectedYears }]
            : [];
    });
};

/** The issues affecting any of the cost items in `costItems`, keyed by cost line id. */
export const getAffectedImpactIssues = (
    issueYears: ImpactIssueYears[],
    costItems: Map<number, CostItem>,
): AffectedImpactIssue[] =>
    issueYears.flatMap(({ issue, years }) => {
        const affectedCostItems = issue.cost_line_ids.flatMap(
            id => costItems.get(id) ?? [],
        );
        return affectedCostItems.length > 0
            ? [{ issue, years, costItems: affectedCostItems }]
            : [];
    });

export const getAffectedImpactIssuesForIntervention = (
    affectedIssues: AffectedImpactIssue[],
    interventionId: number,
): AffectedImpactIssue[] =>
    affectedIssues.flatMap(affected => {
        const costItems = affected.costItems.filter(
            costItem => costItem.interventionId === interventionId,
        );
        return costItems.length > 0 ? [{ ...affected, costItems }] : [];
    });

export const getAffectedImpactIssuesInYear = (
    affectedIssues: AffectedImpactIssue[],
    year: number,
): AffectedImpactIssue[] =>
    affectedIssues.flatMap(affected =>
        affected.years.includes(year) ? [{ ...affected, years: [year] }] : [],
    );

export const affectsOrgUnit = (
    issue: BudgetImpactIssue,
    orgUnitId: number,
): boolean =>
    !('org_units' in issue) ||
    issue.org_units.some(orgUnit => orgUnit.org_unit_id === orgUnitId);

const IMPACT_ISSUE_MESSAGES = {
    noProvider: {
        costItems: MESSAGES.impactIssueNoProvider,
        district: MESSAGES.impactIssueDistrictNoProvider,
    },
    providerError: {
        costItems: MESSAGES.impactIssueProviderError,
        district: MESSAGES.impactIssueDistrictProviderError,
    },
    yearsNotCovered: {
        costItems: MESSAGES.impactIssueYearsNotCovered,
        district: MESSAGES.impactIssueDistrictYearsNotCovered,
    },
    noImpactData: {
        costItems: MESSAGES.impactIssueNoImpactData,
        district: MESSAGES.impactIssueDistrictNoImpactData,
    },
    orgUnitsNotFound: {
        costItems: MESSAGES.impactIssueOrgUnitsNotFound,
        district: MESSAGES.impactIssueDistrictOrgUnitNotFound,
    },
    unmatchedMix: {
        costItems: MESSAGES.impactIssueUnmatchedMix,
        district: MESSAGES.impactIssueDistrictUnmatchedMix,
    },
    withoutImpactRef: {
        costItems: MESSAGES.impactIssueWithoutImpactRef,
        district: MESSAGES.impactIssueDistrictWithoutImpactRef,
    },
};

const getImpactIssueMessages = (issue: BudgetImpactIssue) => {
    switch (issue.kind) {
        case 'no_impact_provider':
            return IMPACT_ISSUE_MESSAGES.noProvider;
        case 'impact_provider_error':
            return IMPACT_ISSUE_MESSAGES.providerError;
        case 'years_not_covered':
            return getCoveredYearRange(issue)
                ? IMPACT_ISSUE_MESSAGES.yearsNotCovered
                : IMPACT_ISSUE_MESSAGES.noImpactData;
        case 'org_units_not_found':
            return IMPACT_ISSUE_MESSAGES.orgUnitsNotFound;
        case 'unmatched_intervention_mix':
            return IMPACT_ISSUE_MESSAGES.unmatchedMix;
        case 'intervention_without_impact_ref':
            return IMPACT_ISSUE_MESSAGES.withoutImpactRef;
    }
};

/** The issue as one sentence, about the affected cost items or about a single district. */
export const formatImpactIssue = (
    formatMessage: FormatMessage,
    { issue, costItems, years }: AffectedImpactIssue,
    scope: 'costItems' | 'district',
): string => {
    const coveredRange =
        issue.kind === 'years_not_covered'
            ? getCoveredYearRange(issue)
            : undefined;
    return formatMessage(getImpactIssueMessages(issue)[scope], {
        costItems: costItems.map(costItem => costItem.name).join(', '),
        itemCount: costItems.length,
        districtCount: 'org_units' in issue ? issue.org_units.length : 0,
        years: formatYears(years),
        coveredYears: coveredRange ? formatYearRange(coveredRange) : '',
        interventions:
            'interventions' in issue
                ? issue.interventions
                      .map(intervention => intervention.name)
                      .join(' + ')
                : '',
    });
};
