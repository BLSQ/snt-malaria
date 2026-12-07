import { formatCurrencyAmount } from 'bluesquare-components';
import { BudgetIntervention } from '../types/budget';

export const INTERVENTION_COLORS = {
    ACTs: '#A2CAEA',
    RDTs: '#ACDF9B',
    MDA: '#D1C4E9',
    PMC: '#F2B16E',
    SMC: '#C54A53',
    'RTS,S': '#F2D683',
    IRS: '#E4754F',
    'LLIN Routine': '#80B3DC',
    'LLIN Campaign': '#6BD39D',
    IPTp: '#80B3DC',
};

/**
 * Shapes intervention budgets into the row-per-intervention format the
 * (horizontal) cost-breakdown bar chart expects: one object per intervention
 * with a numeric value per cost category, keyed by category.
 */
export const getCostBreakdownChartData = (
    interventionBudgets: BudgetIntervention[],
) => {
    return interventionBudgets
        ?.map((interventionBudget: BudgetIntervention) =>
            interventionBudget.cost_breakdown?.reduce(
                (acc, costLine) => ({
                    ...acc,
                    [costLine.category]:
                        ((acc[costLine.category] as number) ?? 0) +
                        costLine.total_cost,
                }),
                {
                    interventionType: interventionBudget.type,
                    interventionCode: interventionBudget.code,
                } as Record<string, string | number>,
            ),
        )
        .filter(Boolean);
};

// Budget settings store the buffer as a multiplier (1.1); cost lines as a percentage (10).
export const DEFAULT_BUFFER_MULTIPLIER = 1.1;

export const bufferMultiplierToPercent = (multiplier: number) =>
    Math.round((multiplier - 1) * 10000) / 100;

export const bufferPercentToMultiplier = (percent: number) => 1 + percent / 100;

export const formatPercentValue = (value: number) => {
    return `${(value * 100).toFixed(0)}%`;
};

export const formatSignedPercentValue = (value: number) => {
    const pct = Math.round(value * 100);
    return `${pct > 0 ? '+' : ''}${pct}%`;
};

/** A difference between two rates in percentage points, e.g. 0.053 -> "+5". */
export const formatSignedPercentagePoints = (value: number) => {
    const points = Math.round(value * 100);
    return `${points > 0 ? '+' : ''}${points}`;
};

/** `value` as a percentage of `total`, or `undefined` when `total` is falsy. */
export const percentOfTotal = (
    value: number,
    total?: number,
): string | undefined =>
    total ? formatPercentValue(value / total) : undefined;

export const formatBigNumber = (value: number, currency?: string) => {
    if (!value || typeof value !== 'number') {
        return;
    }

    const abs = Math.abs(value);
    const sign = value < 0 ? -1 : 1;

    let formattedValue;
    if (abs >= 1_000_000_000) {
        formattedValue = `${((abs / 1_000_000_000) * sign).toFixed(2)}B`;
    } else if (abs >= 1_000_000) {
        formattedValue = `${((abs / 1_000_000) * sign).toFixed(2)}M`;
    } else if (abs >= 1_000) {
        formattedValue = `${((abs / 1_000) * sign).toFixed(2)}K`;
    } else {
        formattedValue = value.toFixed(2);
    }
    return currency
        ? `${formatCurrencyAmount(formattedValue, currency)}`
        : formattedValue;
};

export const formatSignedBigNumber = (value: number) =>
    `${value > 0 ? '+' : ''}${formatBigNumber(value) ?? '0'}`;

/** Adds the currency symbol, on the side the currency uses, to an already formatted amount. */
export const withCurrency = (formattedAmount: string, currency?: string) =>
    currency
        ? formatCurrencyAmount(formattedAmount, currency)
        : formattedAmount;

export const formatCost = (value: number, currency?: string): string =>
    formatBigNumber(value, currency) ?? formatCurrencyAmount(0, currency);

/** Compact quantity formatting: whole units below 1000, else K/M/B, e.g. 534233 -> "534.23K". */
export const formatQuantity = (value: number) =>
    Math.abs(value) >= 1_000
        ? formatBigNumber(value)
        : String(Math.round(value));
