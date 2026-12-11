import React, { FC, useCallback, useMemo } from 'react';
import Box from '@mui/material/Box/Box';
import { OrgUnit } from 'Iaso/domains/orgUnits/types/orgUnit';
import { SxStyles } from 'Iaso/types/general';
import { LayerSelect } from '../../../../components/LayerSelect';
import { Map as SNTMap } from '../../../../components/Map';
import {
    flattenMetricTypes,
    useGetMetricValues,
} from '../../../dataLayers/hooks/useGetMetrics';
import { MetricType } from '../../../dataLayers/types/metrics';
import { MESSAGES } from '../../../messages';
import { getDataLayerYear } from '../../../scenarios/types';
import { usePlanningContext } from '../../contexts/PlanningContext';
import {
    getMapStyleForOrgUnit,
    useGetOrgUnitMetric,
} from '../../libs/map-utils';
import { RuleFormActions, ScenarioRule } from '../../types/scenarioRule';
import { buildAssignmentDisplay } from './buildAssignmentDisplay';
import {
    buildPreviewAssignments,
    buildSavedAssignments,
} from './buildEffectiveAssignments';
import { CriterionPreviewBanner } from './CriterionPreviewBanner';
import { getInterventionMapPresentation } from './getInterventionMapPresentation';
import { InterventionsTooltipBody } from './InterventionsTooltipBody';
import { markMapPanelEvent } from './mapPanelInteraction';
import { MetricLayerTooltipBody } from './MetricLayerTooltipBody';
import { RuleSelectionTooltipBody } from './RuleSelectionTooltipBody';
import { useRuleMapActions } from './useRuleMapActions';
import { useRuleTooltipData } from './useRuleTooltipData';

const styles: SxStyles = {
    mainBox: {
        overflow: 'hidden',
        position: 'relative',
    },
    criterionEditingFrame: {
        position: 'absolute',
        inset: 0,
        zIndex: 1000,
        pointerEvents: 'none',
        border: 2,
        borderColor: 'primary.main',
        borderRadius: theme => `${theme.shape.borderRadius * 2}px`,
    },
    actionBox: {
        position: 'absolute',
        top: 0,
        left: 0,
        padding: 1,
        zIndex: 500,
    },
};

type Props = {
    matchedOrgUnitIds?: number[];
    matchedIdsByMetric?: Record<string, number[]>;
    previewRule?: Partial<ScenarioRule>;
    ruleFormActions?: RuleFormActions;
};

export const InterventionPlanMap: FC<Props> = ({
    matchedOrgUnitIds,
    matchedIdsByMetric,
    previewRule,
    ruleFormActions,
}) => {
    const {
        orgUnits,
        interventionAssignments,
        interventionCategories,
        metricTypeCategories,
        isEditing: isPreviewingRule,
        scenario,
        mapLayerMetricTypeId,
        setMapLayerMetricTypeId,
        criterionPreviewMetricTypeId,
        showCriterionPreview,
        hideCriterionPreview,
    } = usePlanningContext();

    const metricTypes = useMemo(
        () => flattenMetricTypes(metricTypeCategories),
        [metricTypeCategories],
    );
    const metricTypesById = useMemo(
        () =>
            new Map(metricTypes.map(metricType => [metricType.id, metricType])),
        [metricTypes],
    );
    const selectedMetricLayer =
        mapLayerMetricTypeId !== undefined
            ? metricTypesById.get(mapLayerMetricTypeId)
            : undefined;
    const criterionPreviewLayer =
        criterionPreviewMetricTypeId !== undefined
            ? metricTypesById.get(criterionPreviewMetricTypeId)
            : undefined;
    const handleLayerChange = useCallback(
        (metricType?: MetricType) => setMapLayerMetricTypeId(metricType?.id),
        [setMapLayerMetricTypeId],
    );

    const handleCloseCriterionPreview = useCallback(() => {
        if (criterionPreviewMetricTypeId !== undefined) {
            hideCriterionPreview(criterionPreviewMetricTypeId);
        }
    }, [criterionPreviewMetricTypeId, hideCriterionPreview]);

    const isCriterionPreview =
        isPreviewingRule && criterionPreviewLayer !== undefined;
    const activeMetricLayer = isPreviewingRule
        ? (criterionPreviewLayer ?? selectedMetricLayer)
        : undefined;

    const handleOrgUnitClick = useCallback(() => {
        if (activeMetricLayer) {
            showCriterionPreview(activeMetricLayer.id);
        }
    }, [activeMetricLayer, showCriterionPreview]);

    const effectiveAssignments = useMemo(() => {
        if (isPreviewingRule) {
            return buildPreviewAssignments({
                matchedOrgUnitIds,
                previewRule,
                interventionCategories,
            });
        }
        return buildSavedAssignments(interventionAssignments);
    }, [
        isPreviewingRule,
        interventionAssignments,
        previewRule,
        matchedOrgUnitIds,
        interventionCategories,
    ]);

    const assignmentDisplay = useMemo(
        () => buildAssignmentDisplay(effectiveAssignments),
        [effectiveAssignments],
    );

    const { data: metricValues } = useGetMetricValues({
        metricTypeId: activeMetricLayer?.id || null,
        year: getDataLayerYear(
            scenario?.data_layer_years,
            activeMetricLayer?.id,
        ),
    });
    const getSelectedMetric = useGetOrgUnitMetric(metricValues);

    const getOrgUnitStyle = useCallback(
        (orgUnitId: number) => {
            if (activeMetricLayer) {
                const metric = getSelectedMetric(orgUnitId);
                return getMapStyleForOrgUnit(activeMetricLayer, metric);
            }
            return assignmentDisplay.getStyle(orgUnitId);
        },
        [activeMetricLayer, getSelectedMetric, assignmentDisplay],
    );

    const { getRuleSelection, getCriterionMatch, criterionTextByMetricType } =
        useRuleTooltipData({
            previewRule,
            matchedOrgUnitIds,
            matchedIdsByMetric,
            metricTypes,
            dataLayerYears: scenario?.data_layer_years,
        });

    const criterionPreviewSummary =
        criterionPreviewLayer &&
        [
            criterionPreviewLayer.name,
            criterionTextByMetricType.get(criterionPreviewLayer.id),
        ]
            .filter(Boolean)
            .join(' ');

    const { getTooltipActions, criterionPreviewIds } = useRuleMapActions({
        ruleFormActions: isPreviewingRule ? ruleFormActions : undefined,
        activeMetricLayer,
        getOrgUnitMetric: getSelectedMetric,
        previewRule,
        matchedOrgUnitIds,
        matchedIdsByMetric,
        dataLayerYears: scenario?.data_layer_years,
    });

    const mapPresentation = useMemo(
        () =>
            getInterventionMapPresentation({
                isPreviewingRule,
                activeMetricLayer,
                isCriterionPreview,
                criterionPreviewIds,
                previewRule,
                matchedOrgUnitIds,
                matchedIdsByMetric,
                assignmentLegend: assignmentDisplay.legend,
            }),
        [
            isPreviewingRule,
            activeMetricLayer,
            isCriterionPreview,
            criterionPreviewIds,
            previewRule,
            matchedOrgUnitIds,
            matchedIdsByMetric,
            assignmentDisplay.legend,
        ],
    );

    const getTooltipContent = useCallback(
        (orgUnit: OrgUnit) => {
            if (!isPreviewingRule) {
                return (
                    <InterventionsTooltipBody
                        interventions={assignmentDisplay.getChips(orgUnit.id)}
                    />
                );
            }
            if (!activeMetricLayer) {
                return (
                    <RuleSelectionTooltipBody
                        {...getRuleSelection(orgUnit.id)}
                    />
                );
            }
            const { color, label } = getOrgUnitStyle(orgUnit.id);
            return (
                <MetricLayerTooltipBody
                    metricType={activeMetricLayer}
                    value={getSelectedMetric(orgUnit.id) ? label : undefined}
                    color={color}
                    criterionMatch={getCriterionMatch(
                        activeMetricLayer,
                        orgUnit.id,
                    )}
                />
            );
        },
        [
            isPreviewingRule,
            assignmentDisplay,
            activeMetricLayer,
            getSelectedMetric,
            getOrgUnitStyle,
            getRuleSelection,
            getCriterionMatch,
        ],
    );

    return (
        <Box
            height="100%"
            width="100%"
            sx={styles.mainBox}
            onPointerDownCapture={markMapPanelEvent}
            onFocusCapture={markMapPanelEvent}
        >
            {orgUnits && (
                <SNTMap
                    id="intervention_plan_map"
                    border
                    orgUnits={orgUnits}
                    getOrgUnitMapMisc={getOrgUnitStyle}
                    selectedOrgUnitIds={mapPresentation.highlightedOrgUnitIds}
                    legendConfig={mapPresentation.legendConfig}
                    hideLegend={mapPresentation.hideLegend}
                    dataKey={mapPresentation.mapDataKey}
                    getTooltipContent={getTooltipContent}
                    getTooltipActions={getTooltipActions}
                    onOrgUnitClick={handleOrgUnitClick}
                />
            )}
            {isCriterionPreview && <Box sx={styles.criterionEditingFrame} />}
            {metricTypeCategories && isPreviewingRule && (
                <Box sx={styles.actionBox}>
                    {isCriterionPreview ? (
                        <CriterionPreviewBanner
                            summary={criterionPreviewSummary}
                            onClose={handleCloseCriterionPreview}
                        />
                    ) : (
                        <LayerSelect
                            placeholder={MESSAGES.noLayer}
                            clearLabel={MESSAGES.clearMapLayer}
                            selection={selectedMetricLayer}
                            metricCategories={metricTypeCategories}
                            onLayerChange={handleLayerChange}
                        />
                    )}
                </Box>
            )}
        </Box>
    );
};
