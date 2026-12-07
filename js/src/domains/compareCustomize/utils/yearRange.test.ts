import { BudgetCalculationResponse } from '../../planning/types/budget';
import { filterBudgetToYears } from './yearRange';

const makeBudget = (years: number[]): BudgetCalculationResponse => ({
    scenario: 1,
    fixed_costs_prorated: false,
    results: years.map(year => ({
        year,
        total_cost: year,
        interventions: [],
        org_units_costs: [],
    })),
});

describe('filterBudgetToYears', () => {
    it('keeps only the results within the year range, bounds included', () => {
        const filtered = filterBudgetToYears(
            makeBudget([2024, 2025, 2026, 2027]),
            2025,
            2026,
        );
        expect(filtered?.results.map(({ year }) => year)).toEqual([
            2025, 2026,
        ]);
    });

    it('keeps a single year', () => {
        const filtered = filterBudgetToYears(
            makeBudget([2025, 2026]),
            2026,
            2026,
        );
        expect(filtered?.results.map(({ year }) => year)).toEqual([2026]);
    });

    it('returns undefined without a budget', () => {
        expect(filterBudgetToYears(undefined, 2025, 2026)).toBeUndefined();
    });
});
