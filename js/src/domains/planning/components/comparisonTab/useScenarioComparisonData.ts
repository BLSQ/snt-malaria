import { useMemo } from 'react';
import { useGetScenarioBudget } from '../../hooks/useGetScenarioBudget';
import { mergeBudgets } from '../../libs/budget-aggregation';
import { Budget, BudgetImpactIssue } from '../../types/budget';
import { YearlyCost } from '../../types/comparisonAggregation';
import { ComparisonSlot } from './types';
import { isAllYears, MAX_SLOTS } from './useComparisonSlots';

if (MAX_SLOTS !== 3) {
    throw new Error(
        'MAX_SLOTS changed: update the 3 fixed useGetScenarioBudget calls below to match.',
    );
}

// A slot showing a single calendar year resolves to that year's `Budget`; a
// slot set to "All years" resolves to every year of the scenario merged into
// one synthetic budget (see `mergeBudgets`).
const resolveSlotBudget = (
    results: Budget[] | undefined,
    year: number,
): Budget | undefined => {
    if (!results || results.length === 0) {
        return undefined;
    }
    return isAllYears(year)
        ? mergeBudgets(results)
        : results.find(result => result.year === year);
};

/**
 * Fetches each slot's calculated budget (already computed for every year of
 * its scenario). Exposes the budget the slot has selected -- one year, or all
 * years merged (`budgetsBySlotKey`) -- plus a lean per-slot
 * total-cost-by-year series (`totalCostsBySlotKey`, for the cost-over-time
 * chart) -- the full `Budget` objects for the other years never leave this
 * hook. Always calls exactly `MAX_SLOTS` (currently 3)
 * `useGetScenarioBudget` hooks (React's rules of hooks forbid a
 * variable count); slots beyond what's currently selected pass `undefined`,
 * which the hook treats as disabled.
 */
export const useScenarioComparisonData = (slots: ComparisonSlot[]) => {
    const budgetQuery0 = useGetScenarioBudget(slots[0]?.scenarioId);
    const budgetQuery1 = useGetScenarioBudget(slots[1]?.scenarioId);
    const budgetQuery2 = useGetScenarioBudget(slots[2]?.scenarioId);

    // Depend on `data.results` -- referentially stable across renders thanks
    // to react-query's structural sharing plus `staleTime: Infinity` -- not
    // the query objects, which are a fresh reference on every render and
    // would defeat the memos below.
    const results0 = budgetQuery0?.data?.results;
    const results1 = budgetQuery1?.data?.results;
    const results2 = budgetQuery2?.data?.results;

    const budgetsBySlotKey = useMemo(() => {
        const resultsByIndex = [results0, results1, results2];
        const map = new Map<string, Budget | undefined>();
        slots.forEach((slot, index) => {
            map.set(
                slot.key,
                resolveSlotBudget(resultsByIndex[index], slot.year),
            );
        });
        return map;
    }, [slots, results0, results1, results2]);

    const totalCostsBySlotKey = useMemo(() => {
        const resultsByIndex = [results0, results1, results2];
        const map = new Map<string, YearlyCost[]>();
        slots.forEach((slot, index) => {
            map.set(
                slot.key,
                (resultsByIndex[index] ?? []).map(budget => ({
                    year: budget.year,
                    totalCost: budget.total_cost,
                })),
            );
        });
        return map;
    }, [slots, results0, results1, results2]);

    const impactIssues0 = budgetQuery0?.data?.impact_issues;
    const impactIssues1 = budgetQuery1?.data?.impact_issues;
    const impactIssues2 = budgetQuery2?.data?.impact_issues;

    const impactIssuesBySlotKey = useMemo(() => {
        const impactIssuesByIndex = [
            impactIssues0,
            impactIssues1,
            impactIssues2,
        ];
        return new Map<string, BudgetImpactIssue[]>(
            slots.map((slot, index) => [
                slot.key,
                impactIssuesByIndex[index] ?? [],
            ]),
        );
    }, [slots, impactIssues0, impactIssues1, impactIssues2]);

    const isBudgetLoading =
        budgetQuery0?.isFetching ||
        budgetQuery1?.isFetching ||
        budgetQuery2?.isFetching;

    return {
        budgetsBySlotKey,
        totalCostsBySlotKey,
        impactIssuesBySlotKey,
        isBudgetLoading,
    };
};
