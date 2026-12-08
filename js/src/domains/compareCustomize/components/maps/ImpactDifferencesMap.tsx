import React, { FC, useCallback, useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box/Box';
import { SelectChangeEvent } from '@mui/material/Select/SelectInput';
import { useSafeIntl } from 'bluesquare-components';
import { OrgUnit } from 'Iaso/domains/orgUnits/types/orgUnit';
import { SxStyles } from 'Iaso/types/general';
import { Map as SNTMap } from '../../../../components/Map';
import { MESSAGES } from '../../../messages';
import { useGetAccountSettings } from '../../../planning/hooks/useGetAccountSettings';
import { useGetOrgUnits } from '../../../planning/hooks/useGetOrgUnits';
import { useComparisonDataContext } from '../../ComparisonDataContext';
import { MetricKey } from '../../types';
import { NO_INTERVENTION_COLOR } from '../../utils/colors';
import {
    buildDivergingScale,
    computeOrgUnitImpactComparisons,
    getDeltaCell,
} from '../../utils/divergingScale';
import { getChange, OrgUnitComparison } from '../../utils/impactCalculations';
import { MetricConfig, useMetricConfig } from '../../utils/metricConfig';
import { ImpactDifferenceTooltipBody } from './ImpactDifferenceTooltipBody';
import { LabelChip } from './LabelChip';
import { PlanTag } from './PlanTag';
import { useImpactDetailsExpansion } from './useImpactDetailsExpansion';

const styles = {
    root: {
        position: 'relative',
        height: '100%',
        width: '100%',
    },
    overlay: {
        position: 'absolute',
        top: 10,
        left: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        zIndex: 1000,
    },
} satisfies SxStyles;

type Props = {
    selectedMetric: MetricKey;
};

const RELATIVE_DELTA_FORMAT = {
    style: 'percent',
    maximumFractionDigits: 0,
} satisfies MetricConfig['format'];

/**
 * Diverging choropleth of per-org-unit deltas between the baseline scenario and a selected comparison.
 * Color direction follows `MetricConfig.positiveIsGreen`; for "lower is better" metrics
 * (the default) green = improvement, red = worsening.
 */
export const ImpactDifferencesMap: FC<Props> = ({ selectedMetric }) => {
    const {
        scenarios,
        baselineScenarioId,
        impactsByScenarioId,
        budgetsByScenarioId,
        selectedOrgUnitIds,
        deltaMode,
    } = useComparisonDataContext();
    const { data: accountSettings } = useGetAccountSettings();
    const interventionTypeId = accountSettings?.intervention_org_unit_type_id;
    const { data: orgUnits } = useGetOrgUnits({
        orgUnitTypeId: interventionTypeId,
        enabled: !!interventionTypeId,
    });
    const intl = useSafeIntl();
    const { formatMessage } = intl;
    const config = useMetricConfig();
    const metricConfig = config[selectedMetric];
    const deltaConfig = useMemo(
        (): MetricConfig =>
            deltaMode === 'relative'
                ? { ...metricConfig, format: RELATIVE_DELTA_FORMAT }
                : metricConfig,
        [deltaMode, metricConfig],
    );

    const comparisonScenarios = useMemo(
        () => scenarios.filter(s => s.id !== baselineScenarioId),
        [scenarios, baselineScenarioId],
    );

    const [selectedComparisonId, setSelectedComparisonId] = useState<
        number | undefined
    >(undefined);

    useEffect(() => {
        const isCurrentValid =
            selectedComparisonId !== undefined &&
            comparisonScenarios.some(s => s.id === selectedComparisonId);

        if (!isCurrentValid) {
            setSelectedComparisonId(
                comparisonScenarios.length > 0
                    ? comparisonScenarios[0].id
                    : undefined,
            );
        }
    }, [comparisonScenarios, selectedComparisonId]);

    const handleComparisonChange = useCallback(
        (event: SelectChangeEvent<number>) => {
            setSelectedComparisonId(Number(event.target.value));
        },
        [],
    );

    const comparisons = useMemo(() => {
        if (!baselineScenarioId || selectedComparisonId === undefined)
            return new Map<number, OrgUnitComparison>();
        return computeOrgUnitImpactComparisons(
            selectedMetric,
            impactsByScenarioId.get(baselineScenarioId),
            impactsByScenarioId.get(selectedComparisonId),
            budgetsByScenarioId.get(baselineScenarioId),
            budgetsByScenarioId.get(selectedComparisonId),
        );
    }, [
        baselineScenarioId,
        selectedComparisonId,
        selectedMetric,
        impactsByScenarioId,
        budgetsByScenarioId,
    ]);

    const deltaMap = useMemo(() => {
        const deltas = new Map<number, number>();
        comparisons.forEach((values, orgUnitId) => {
            const change = getChange(values, deltaMode);
            if (change !== undefined) deltas.set(orgUnitId, change);
        });
        return deltas;
    }, [comparisons, deltaMode]);

    const scale = useMemo(
        () =>
            buildDivergingScale(
                intl,
                deltaConfig,
                Array.from(deltaMap.values()),
            ),
        [deltaMap, intl, deltaConfig],
    );

    const legendConfig = useMemo(
        () =>
            scale.isVisible
                ? {
                      units: '',
                      legend_type: 'linear',
                      legend_config: {
                          domain: scale.domainLabels,
                          range: scale.range,
                      },
                      unit_symbol: '',
                  }
                : undefined,
        [scale],
    );

    const getOrgUnitMapMisc = useCallback(
        (orgUnitId: number) =>
            getDeltaCell(intl, deltaConfig, deltaMap.get(orgUnitId), scale),
        [deltaMap, scale, intl, deltaConfig],
    );

    const baselineScenario = scenarios.find(s => s.id === baselineScenarioId);
    const selectedComparison = comparisonScenarios.find(
        s => s.id === selectedComparisonId,
    );
    const hasData = deltaMap.size > 0;
    const getTooltipActions = useImpactDetailsExpansion({
        scenarioId: selectedComparisonId,
        highlightedMetric: selectedMetric,
    });

    const getTooltipContent = useCallback(
        (orgUnit: OrgUnit) => {
            const values = comparisons.get(orgUnit.id);
            const delta = values && values.comparison - values.baseline;
            return (
                <ImpactDifferenceTooltipBody
                    metricLabel={metricConfig.label}
                    change={
                        delta === undefined
                            ? undefined
                            : intl.formatNumber(delta, {
                                  ...metricConfig.format,
                                  notation: 'standard',
                                  signDisplay: 'exceptZero',
                              })
                    }
                    values={values}
                    positiveIsGreen={metricConfig.positiveIsGreen}
                />
            );
        },
        [comparisons, metricConfig, intl],
    );
    const getTooltipHeaderExtra = useCallback(
        () =>
            baselineScenario &&
            selectedComparison && (
                <PlanTag
                    label={formatMessage(MESSAGES.tooltipVsBaseline)}
                    colors={[baselineScenario.color, selectedComparison.color]}
                />
            ),
        [baselineScenario, selectedComparison, formatMessage],
    );
    const dataKey = useMemo(
        () =>
            [
                selectedComparisonId ?? 'none',
                selectedMetric,
                deltaMode,
                deltaMap.size,
                scale.domain.join(','),
            ].join('_'),
        [
            selectedComparisonId,
            selectedMetric,
            deltaMode,
            deltaMap.size,
            scale.domain,
        ],
    );

    const chipOverlay = (
        <Box sx={styles.overlay}>
            {baselineScenario && (
                <LabelChip
                    color={baselineScenario.color}
                    label={baselineScenario.label}
                />
            )}
            {selectedComparisonId !== undefined && selectedComparison && (
                <LabelChip
                    color={selectedComparison.color}
                    label={selectedComparison.label}
                    options={comparisonScenarios}
                    value={selectedComparisonId}
                    onChange={handleComparisonChange}
                />
            )}
        </Box>
    );

    return (
        <Box sx={styles.root}>
            <SNTMap
                border
                id="impact_differences_map"
                orgUnits={orgUnits ?? []}
                visibleOrgUnitIds={selectedOrgUnitIds}
                getOrgUnitMapMisc={getOrgUnitMapMisc}
                legendConfig={legendConfig}
                hideLegend={!hasData}
                defaultColor={NO_INTERVENTION_COLOR}
                getTooltipContent={getTooltipContent}
                getTooltipActions={getTooltipActions}
                getTooltipHeaderExtra={getTooltipHeaderExtra}
                dataKey={dataKey}
            />
            {chipOverlay}
        </Box>
    );
};
