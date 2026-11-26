import { BudgetImpactIssue } from '../types/budget';

type YearsNotCoveredIssue = Extract<
    BudgetImpactIssue,
    { kind: 'years_not_covered' }
>;

export type ImpactIssueYears = {
    issue: BudgetImpactIssue;
    years: number[];
};

export type AffectedImpactIssue = ImpactIssueYears & {
    costItems: string[];
};

export const getCoveredYearRange = ({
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

/** The issues affecting any of the cost items in `costItemNames`, keyed by cost line id. */
export const getAffectedImpactIssues = (
    issueYears: ImpactIssueYears[],
    costItemNames: Map<number, string>,
): AffectedImpactIssue[] =>
    issueYears.flatMap(({ issue, years }) => {
        const costItems = issue.cost_line_ids.flatMap(
            id => costItemNames.get(id) ?? [],
        );
        return costItems.length > 0 ? [{ issue, years, costItems }] : [];
    });

export const getAffectedImpactIssuesInYear = (
    affectedIssues: AffectedImpactIssue[],
    year: number,
): AffectedImpactIssue[] =>
    affectedIssues.flatMap(affected =>
        affected.years.includes(year) ? [{ ...affected, years: [year] }] : [],
    );
