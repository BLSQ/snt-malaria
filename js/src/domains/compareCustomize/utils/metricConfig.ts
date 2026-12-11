import { useCallback, useMemo } from 'react';
import { useSafeIntl } from 'bluesquare-components';
import type { IntlMessage } from 'bluesquare-components/dist/types/types/types';
import type { FormatNumberOptions } from 'react-intl';
import { useGetBudgetSettings } from '../../../hooks/useGetBudgetSettings';
import { MESSAGES } from '../../messages';
import {
    formatCost,
    formatSignedBigNumber,
} from '../../planning/libs/cost-utils';
import { MetricKey } from '../types';

/**
 * Display config for one metric: a localized label, number-formatting
 * options, and the semantic direction of positive values.
 *
 * `format` is `react-intl`'s `FormatNumberOptions`, which is the same
 * shape as `Intl.NumberFormatOptions` (minus `localeMatcher`) — accepts
 * the standard Intl options like `notation: 'compact'`, `style: 'percent'`,
 * `style: 'currency'`, `maximumFractionDigits`, etc.
 *
 * Labels are resolved strings, not message keys, so consumers never need
 * to reach into `MESSAGES`. Use {@link useMetricConfig} to obtain the
 * resolved record.
 */
export type MetricConfig = {
    label: string;
    /** For tight spaces; the label when the metric has no shorter name. */
    shortLabel: string;
    format: FormatNumberOptions;
    /** When true, a positive value/delta is favorable; otherwise it is unfavorable. */
    positiveIsGreen: boolean;
};

/**
 * Internal table holding the unresolved label message for each metric.
 * Declaration order is preserved by `useMetricConfig`'s output (ES2015
 * guarantees insertion order for non-numeric string keys, and all
 * `MetricKey` values are non-numeric strings), so consumers can rely on
 * it for ordering and default-pick semantics.
 */
const METRIC_CONFIG: Record<
    MetricKey,
    {
        label: IntlMessage;
        shortLabel?: IntlMessage;
        format: FormatNumberOptions;
        positiveIsGreen: boolean;
    }
> = {
    [MetricKey.DirectDeaths]: {
        label: MESSAGES.deaths,
        format: { notation: 'compact', maximumFractionDigits: 1 },
        positiveIsGreen: false,
    },
    [MetricKey.Cases]: {
        label: MESSAGES.impactCases,
        format: { notation: 'compact', maximumFractionDigits: 1 },
        positiveIsGreen: false,
    },
    [MetricKey.UncomplicatedCases]: {
        label: MESSAGES.impactUncomplicatedCases,
        shortLabel: MESSAGES.impactUncomplicatedCasesShort,
        format: { notation: 'compact', maximumFractionDigits: 1 },
        positiveIsGreen: false,
    },
    [MetricKey.SevereCases]: {
        label: MESSAGES.impactSevereCases,
        format: { notation: 'compact', maximumFractionDigits: 1 },
        positiveIsGreen: false,
    },
    [MetricKey.Incidence]: {
        label: MESSAGES.impactIncidence,
        format: { maximumFractionDigits: 1 },
        positiveIsGreen: false,
    },
    [MetricKey.UncomplicatedIncidence]: {
        label: MESSAGES.impactUncomplicatedIncidence,
        shortLabel: MESSAGES.impactUncomplicatedIncidenceShort,
        format: { maximumFractionDigits: 1 },
        positiveIsGreen: false,
    },
    [MetricKey.SevereIncidence]: {
        label: MESSAGES.impactSevereIncidence,
        shortLabel: MESSAGES.impactSevereIncidenceShort,
        format: { maximumFractionDigits: 1 },
        positiveIsGreen: false,
    },
    [MetricKey.PrevalenceRate]: {
        label: MESSAGES.impactDifferenceMetricPrevalenceRate,
        shortLabel: MESSAGES.impactPrevalenceRateShort,
        format: { style: 'percent', maximumFractionDigits: 2 },
        positiveIsGreen: false,
    },
    [MetricKey.OrgUnitTotalCost]: {
        label: MESSAGES.impactDifferenceMetricOrgUnitCost,
        format: { notation: 'compact', maximumFractionDigits: 1 },
        positiveIsGreen: false,
    },
};

/**
 * Returns the metric config record with labels resolved against the
 * active locale. Memoized on `formatMessage` so it only recomputes on
 * locale change.
 */
export const useMetricConfig = (): Record<MetricKey, MetricConfig> => {
    const { formatMessage } = useSafeIntl();
    return useMemo(
        () =>
            Object.fromEntries(
                (Object.keys(METRIC_CONFIG) as MetricKey[]).map(k => {
                    const { label, shortLabel, ...rest } = METRIC_CONFIG[k];
                    return [
                        k,
                        {
                            ...rest,
                            label: formatMessage(label),
                            shortLabel: formatMessage(shortLabel ?? label),
                        },
                    ];
                }),
            ) as Record<MetricKey, MetricConfig>,
        [formatMessage],
    );
};

/**
 * Formats a single (non-delta) value of a metric: costs in the account's
 * local currency, other metrics with their `MetricConfig.format`.
 */
export const useMetricValuesFormatter = (): ((
    metric: MetricKey,
    value: number,
) => string) => {
    const { formatNumber } = useSafeIntl();
    const { data: budgetSettings } = useGetBudgetSettings();
    const currencyCode = budgetSettings?.local_currency;
    return useCallback(
        (metric: MetricKey, value: number) =>
            metric === MetricKey.OrgUnitTotalCost
                ? formatCost(value, currencyCode)
                : formatNumber(value, METRIC_CONFIG[metric].format),
        [currencyCode, formatNumber],
    );
};

/** {@link useMetricValuesFormatter} for one metric. */
export const useMetricValueFormatter = (
    metric: MetricKey,
): ((value: number) => string) => {
    const formatMetricValue = useMetricValuesFormatter();
    return useCallback(
        (value: number) => formatMetricValue(metric, value),
        [metric, formatMetricValue],
    );
};

/**
 * Formats values and absolute changes of any metric without a currency, for
 * displays that show the currency once in the label. Rate changes are in
 * percentage points, without a percent sign.
 */
export const useBareMetricFormatters = () => {
    const { formatNumber } = useSafeIntl();
    return useMemo(
        () => ({
            formatValue: (metric: MetricKey, value: number) =>
                metric === MetricKey.OrgUnitTotalCost
                    ? formatCost(value)
                    : formatNumber(value, METRIC_CONFIG[metric].format),
            formatChange: (metric: MetricKey, change: number) => {
                if (metric === MetricKey.OrgUnitTotalCost)
                    return formatSignedBigNumber(change);
                if (metric === MetricKey.PrevalenceRate)
                    return formatNumber(change * 100, {
                        maximumFractionDigits: 2,
                        signDisplay: 'exceptZero',
                    });
                return formatNumber(change, {
                    ...METRIC_CONFIG[metric].format,
                    signDisplay: 'exceptZero',
                });
            },
        }),
        [formatNumber],
    );
};
