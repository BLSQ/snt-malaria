import { BudgetCalculationResponse } from '../../planning/types/budget';

/** Returns the intersection of two year ranges, or undefined if they don't overlap. */
export const intersectYearRanges = (
    rangeA: [number, number],
    rangeB: [number, number],
): [number, number] | undefined => {
    const [aStart, aEnd] = rangeA;
    const [bStart, bEnd] = rangeB;
    const start = Math.max(aStart, bStart);
    const end = Math.min(aEnd, bEnd);
    return start <= end ? [start, end] : undefined;
};

/** The budget with only its results for the years `yearFrom` to `yearTo`. */
export const filterBudgetToYears = (
    budget: BudgetCalculationResponse | undefined,
    yearFrom: number,
    yearTo: number,
): BudgetCalculationResponse | undefined =>
    budget && {
        ...budget,
        results: budget.results.filter(
            ({ year }) => year >= yearFrom && year <= yearTo,
        ),
    };

export const formatYearRange = ([from, to]: [number, number]): string =>
    from === to ? `${from}` : `${from}–${to}`;

/** Consecutive years collapse into a range: 2025, 2026, 2027, 2030 gives "2025–2027, 2030". */
export const formatYears = (years: number[]): string => {
    const ranges: [number, number][] = [];
    years.forEach(year => {
        const last = ranges[ranges.length - 1];
        if (last && year === last[1] + 1) {
            last[1] = year;
        } else {
            ranges.push([year, year]);
        }
    });
    return ranges.map(formatYearRange).join(', ');
};
