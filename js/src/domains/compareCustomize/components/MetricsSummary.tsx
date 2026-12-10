import React, { FC, useMemo } from 'react';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import SentimentVeryDissatisfiedOutlinedIcon from '@mui/icons-material/SentimentVeryDissatisfiedOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import Grid from '@mui/material/Grid/Grid';
import { useSafeIntl } from 'bluesquare-components';
import { MESSAGES } from '../../messages';
import {
    formatBigNumber,
    formatPercentValue,
    formatSignedBigNumber,
    formatSignedPercentagePoints,
    formatSignedPercentValue,
} from '../../planning/libs/cost-utils';
import { useComparisonDataContext } from '../ComparisonDataContext';
import { ImpactMetricKey } from '../types';
import { CASE_MODE_METRICS } from '../utils/caseMode';
import {
    getCumulativeCosts,
    getPfprEvolution,
    getYearSpan,
} from '../utils/impactCalculations';
import {
    useBareMetricFormatters,
    useMetricConfig,
    useMetricValuesFormatter,
} from '../utils/metricConfig';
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
        caseMode,
    } = useComparisonDataContext();
    const metricAnnotations = providerMeta?.metric_annotations;
    const { formatMessage } = useSafeIntl();

    const isRelative = deltaMode === 'relative';
    const countDelta = isRelative ? RELATIVE_DELTA : ABSOLUTE_COUNT_DELTA;
    const prevalenceDelta = isRelative ? RELATIVE_DELTA : ABSOLUTE_RATE_DELTA;

    const metricConfig = useMetricConfig();
    const formatMetricValue = useMetricValuesFormatter();
    const { formatChange } = useBareMetricFormatters();
    const isIncidence = caseMode === 'incidence';
    const { cases: casesMetric, severeCases: severeCasesMetric } =
        CASE_MODE_METRICS[caseMode];

    const { casesEntries, severeCasesEntries } = useMemo(() => {
        const buildEntries = (metric: ImpactMetricKey) =>
            buildMetricEntries(
                scenarios,
                impactsByScenarioId,
                d => d?.[metric]?.value ?? undefined,
                isIncidence
                    ? value => formatMetricValue(metric, value)
                    : formatBigNumber,
                isIncidence && !isRelative
                    ? {
                          deltaMode: 'absolute',
                          positiveIsGreen: false,
                          formatDelta: change => formatChange(metric, change),
                      }
                    : countDelta,
            );
        return {
            casesEntries: buildEntries(casesMetric),
            severeCasesEntries: buildEntries(severeCasesMetric),
        };
    }, [
        scenarios,
        impactsByScenarioId,
        isIncidence,
        isRelative,
        countDelta,
        casesMetric,
        severeCasesMetric,
        formatMetricValue,
        formatChange,
    ]);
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

    const baselineId = scenarios[0]?.id;
    const pfprYearSpan = getYearSpan(
        baselineId === undefined
            ? undefined
            : impactsByScenarioId.get(baselineId),
    );

    const getCaseAnnotation = (metric: ImpactMetricKey) => {
        const annotation = metricAnnotations?.[metric];
        if (!isIncidence || isSingleYear) return annotation;
        return annotation
            ? formatMessage(MESSAGES.impactAnnotatedYearlyAverageNote, {
                  annotation,
              })
            : formatMessage(MESSAGES.impactYearlyAverageNote);
    };

    return (
        <Grid container spacing={1}>
            <MetricCard
                title={metricConfig[casesMetric].label}
                icon={PersonOutlineOutlinedIcon}
                isLoading={isImpactLoading}
                entries={casesEntries}
                keyPrefix="cases"
                annotation={getCaseAnnotation(casesMetric)}
            />
            <MetricCard
                title={metricConfig[severeCasesMetric].label}
                icon={SentimentVeryDissatisfiedOutlinedIcon}
                isLoading={isImpactLoading}
                entries={severeCasesEntries}
                keyPrefix="severe"
                annotation={getCaseAnnotation(severeCasesMetric)}
            />
            {isSingleYear ? (
                <MetricCard
                    title={formatMessage(MESSAGES.impactPrevalenceRate)}
                    icon={TimelineOutlinedIcon}
                    isLoading={isImpactLoading}
                    entries={prevalenceEntries}
                    keyPrefix="prevalence"
                    annotation={metricAnnotations?.prevalence_rate}
                />
            ) : (
                <MetricCard
                    title={formatMessage(MESSAGES.impactPfprEvolution)}
                    icon={TimelineOutlinedIcon}
                    isLoading={isImpactLoading}
                    entries={pfprEntries}
                    keyPrefix="pfpr"
                    annotation={
                        pfprYearSpan &&
                        formatMessage(MESSAGES.impactPfprEvolutionNote, {
                            firstYear: `${pfprYearSpan.firstYear}`,
                            lastYear: `${pfprYearSpan.lastYear}`,
                        })
                    }
                />
            )}
            <MetricCard
                title={formatMessage(MESSAGES.impactTotalCosts)}
                icon={MonetizationOnOutlinedIcon}
                isLoading={isBudgetLoading}
                entries={costsEntries}
                keyPrefix="total-costs"
                annotation={
                    isFixedCostsProrated
                        ? formatMessage(MESSAGES.fixedCostsProratedNote)
                        : undefined
                }
            />
        </Grid>
    );
};
