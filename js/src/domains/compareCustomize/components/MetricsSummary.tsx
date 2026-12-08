import React, { FC, useMemo } from 'react';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import SentimentVeryDissatisfiedOutlinedIcon from '@mui/icons-material/SentimentVeryDissatisfiedOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import Grid from '@mui/material/Grid/Grid';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { MESSAGES } from '../../messages';
import {
    formatBigNumber,
    formatPercentValue,
    formatSignedBigNumber,
    formatSignedPercentagePoints,
    formatSignedPercentValue,
} from '../../planning/libs/cost-utils';
import { useComparisonDataContext } from '../ComparisonDataContext';
import {
    getCumulativeCosts,
    getPfprEvolution,
} from '../utils/impactCalculations';
import { DeltaChipOptions } from './DeltaChip';
import { MetricCard, buildMetricEntries } from './MetricCard';

const RELATIVE_DELTA: DeltaChipOptions = {
    deltaMode: 'relative',
    positiveIsGreen: false,
};
const ABSOLUTE_COUNT_DELTA: DeltaChipOptions = {
    deltaMode: 'absolute',
    positiveIsGreen: false,
    formatDelta: formatSignedBigNumber,
};
const ABSOLUTE_RATE_DELTA: DeltaChipOptions = {
    deltaMode: 'absolute',
    positiveIsGreen: false,
    formatDelta: formatSignedPercentagePoints,
};

const styles = {
    subtext: {
        color: 'text.secondary',
    },
} satisfies SxStyles;

export const MetricsSummary: FC = () => {
    const {
        scenarios,
        budgetsByScenarioId,
        impactsByScenarioId,
        isBudgetLoading,
        isImpactLoading,
        isSingleYear,
        providerMeta,
        deltaMode,
    } = useComparisonDataContext();
    const metricAnnotations = providerMeta?.metric_annotations;
    const { formatMessage } = useSafeIntl();

    const isRelative = deltaMode === 'relative';
    const countDelta = isRelative ? RELATIVE_DELTA : ABSOLUTE_COUNT_DELTA;
    const prevalenceDelta = isRelative ? RELATIVE_DELTA : ABSOLUTE_RATE_DELTA;

    const casesEntries = useMemo(
        () =>
            buildMetricEntries(
                scenarios,
                impactsByScenarioId,
                d => d?.number_cases?.value ?? undefined,
                formatBigNumber,
                countDelta,
            ),
        [scenarios, impactsByScenarioId, countDelta],
    );
    const severeCasesEntries = useMemo(
        () =>
            buildMetricEntries(
                scenarios,
                impactsByScenarioId,
                d => d?.number_severe_cases?.value ?? undefined,
                formatBigNumber,
                countDelta,
            ),
        [scenarios, impactsByScenarioId, countDelta],
    );
    const pfprEntries = useMemo(
        () =>
            buildMetricEntries(
                scenarios,
                impactsByScenarioId,
                getPfprEvolution,
                formatSignedPercentValue,
                prevalenceDelta,
            ),
        [scenarios, impactsByScenarioId, prevalenceDelta],
    );
    const prevalenceEntries = useMemo(
        () =>
            buildMetricEntries(
                scenarios,
                impactsByScenarioId,
                d => d?.prevalence_rate?.value ?? undefined,
                formatPercentValue,
                prevalenceDelta,
            ),
        [scenarios, impactsByScenarioId, prevalenceDelta],
    );
    const costsEntries = useMemo(
        () =>
            buildMetricEntries(
                scenarios,
                budgetsByScenarioId,
                getCumulativeCosts,
                formatBigNumber,
                countDelta,
            ),
        [scenarios, budgetsByScenarioId, countDelta],
    );
    const isFixedCostsProrated = useMemo(
        () =>
            Array.from(budgetsByScenarioId.values()).some(
                budget => budget?.fixed_costs_prorated,
            ),
        [budgetsByScenarioId],
    );

    return (
        <Grid container spacing={1}>
            <MetricCard
                title={formatMessage(MESSAGES.impactCases)}
                icon={PersonOutlineOutlinedIcon}
                isLoading={isImpactLoading}
                entries={casesEntries}
                keyPrefix="cases"
                tooltip={metricAnnotations?.number_cases}
            />
            <MetricCard
                title={formatMessage(MESSAGES.impactSevereCases)}
                icon={SentimentVeryDissatisfiedOutlinedIcon}
                isLoading={isImpactLoading}
                entries={severeCasesEntries}
                keyPrefix="severe"
                tooltip={metricAnnotations?.number_severe_cases}
            />
            {isSingleYear ? (
                <MetricCard
                    title={formatMessage(MESSAGES.impactPrevalenceRate)}
                    icon={TimelineOutlinedIcon}
                    isLoading={isImpactLoading}
                    entries={prevalenceEntries}
                    keyPrefix="prevalence"
                    tooltip={metricAnnotations?.prevalence_rate}
                />
            ) : (
                <MetricCard
                    title={formatMessage(MESSAGES.impactPfprEvolution)}
                    icon={TimelineOutlinedIcon}
                    isLoading={isImpactLoading}
                    entries={pfprEntries}
                    keyPrefix="pfpr"
                    tooltip={metricAnnotations?.prevalence_rate}
                />
            )}
            <MetricCard
                title={formatMessage(MESSAGES.impactTotalCosts)}
                icon={MonetizationOnOutlinedIcon}
                isLoading={isBudgetLoading}
                entries={costsEntries}
                keyPrefix="total-costs"
                subtext={
                    isFixedCostsProrated && (
                        <Typography variant="caption" sx={styles.subtext}>
                            {formatMessage(MESSAGES.fixedCostsProratedNote)}
                        </Typography>
                    )
                }
            />
        </Grid>
    );
};
