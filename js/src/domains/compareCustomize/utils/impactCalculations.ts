import { Budget, BudgetCalculationResponse } from '../../planning/types/budget';
import { DeltaMode, ScenarioImpactMetrics } from '../types';

/**
 * Returns each org unit's cumulative `total_cost` summed across every year in `budget.results`.
 * Org units missing from a given year are skipped for that year only.
 */
export const getOrgUnitCumulativeCostsMap = (
    budget?: BudgetCalculationResponse,
): Map<number, number> => {
    const map = new Map<number, number>();
    if (!budget?.results?.length) return map;
    for (const yearResult of budget.results) {
        for (const ou of yearResult.org_units_costs ?? []) {
            const id = ou.org_unit_id;
            map.set(id, (map.get(id) ?? 0) + (ou.total_cost ?? 0));
        }
    }
    return map;
};

/** One org unit's value in the baseline and in the compared scenario. */
export type OrgUnitComparison = { baseline: number; comparison: number };

/** The comparison's change from the baseline; a relative change is undefined when the baseline is 0. */
export const getChange = (
    { baseline, comparison }: OrgUnitComparison,
    deltaMode: DeltaMode,
): number | undefined => {
    if (deltaMode === 'absolute') return comparison - baseline;
    return baseline === 0
        ? undefined
        : (comparison - baseline) / Math.abs(baseline);
};

/**
 * Per-org-unit cumulative budget costs in both scenarios, where each side's total is the sum of
 * that org unit's `total_cost` over every year row in `budget.results`.
 */
export const computeOrgUnitCumulativeCostComparisons = (
    baselineBudget?: BudgetCalculationResponse,
    comparisonBudget?: BudgetCalculationResponse,
): Map<number, OrgUnitComparison> => {
    const baselineByOu = getOrgUnitCumulativeCostsMap(baselineBudget);
    const comparisonByOu = getOrgUnitCumulativeCostsMap(comparisonBudget);
    const comparisons = new Map<number, OrgUnitComparison>();
    for (const [orgUnitId, comparisonCost] of comparisonByOu) {
        const baselineCost = baselineByOu.get(orgUnitId);
        if (baselineCost !== undefined) {
            comparisons.set(orgUnitId, {
                baseline: baselineCost,
                comparison: comparisonCost,
            });
        }
    }
    return comparisons;
};

/** Sums the total cost of all interventions in one budget year. */
export const getYearCost = (result: Budget): number =>
    result.interventions?.reduce(
        (sum, intervention) => sum + (intervention.total_cost ?? 0),
        0,
    ) ?? 0;

/**
 * Sums the total cost of all interventions across all years in a budget.
 * Returns `undefined` when no budget data is available.
 */
export const getCumulativeCosts = (
    budget?: BudgetCalculationResponse,
): number | undefined => {
    if (!budget?.results?.length) return undefined;
    return budget.results.reduce(
        (yearSum, result) => yearSum + getYearCost(result),
        0,
    );
};

/** First and last year of the impact response; `undefined` unless it spans at least two years. */
export const getYearSpan = (
    impact?: ScenarioImpactMetrics,
): { firstYear: number; lastYear: number } | undefined => {
    const years = (impact?.by_year ?? []).map(yr => yr.year);
    if (years.length === 0) return undefined;
    const firstYear = Math.min(...years);
    const lastYear = Math.max(...years);
    return firstYear === lastYear ? undefined : { firstYear, lastYear };
};

/**
 * Relative PfPR evolution between the first and last year in the impact
 * response: `(end - start) / start`. Negative when prevalence decreases,
 * positive when it increases. Returns `undefined` when fewer than two years
 * of data are available or the starting prevalence is zero.
 */
export const getPfprEvolution = (
    impact?: ScenarioImpactMetrics,
): number | undefined => {
    const span = getYearSpan(impact);
    if (!impact || !span) return undefined;
    const prevalenceIn = (year: number) =>
        impact.by_year.find(yr => yr.year === year)?.prevalence_rate?.value;
    const start = prevalenceIn(span.firstYear);
    const end = prevalenceIn(span.lastYear);
    if (start == null || end == null || start <= 0) return undefined;
    return (end - start) / start;
};
