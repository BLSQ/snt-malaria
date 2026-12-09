import { MetricType } from '../../../dataLayers/types/metrics';
import { ScenarioRule } from '../../types/scenarioRule';
import { AssignmentDisplay } from './buildAssignmentDisplay';

/**
 * Derives SNT map props (legend, highlights, React key) from preview mode,
 * optional metric layer, and assignment-based legend data.
 *
 * How the map legend and highlights behave depends on two axes:
 *
 * 1. Preview (scenario rule form open) vs saved assignments only.
 * 2. Metric layer selected vs assignment-based fill/legend only.
 *
 * - Preview + no metric layer: use assignment-derived legend data but hide the
 *   map legend chrome (hideLegend); no highlight, the fill already shows the
 *   rule's matches.
 * - Preview + map layer: show metric legend; highlight the rule's matches.
 * - Preview + criterion preview: show metric legend; highlight the org units
 *   matched by that criterion, or the pending map-action preview.
 * - Saved mode: assignment legend; no highlight.
 */
export function getInterventionMapPresentation({
    isPreviewingRule,
    activeMetricLayer,
    isCriterionPreview,
    criterionPreviewIds,
    previewRule,
    matchedOrgUnitIds,
    matchedIdsByMetric,
    assignmentLegend,
}: {
    isPreviewingRule: boolean;
    activeMetricLayer: MetricType | undefined;
    isCriterionPreview: boolean;
    criterionPreviewIds?: number[];
    previewRule?: Partial<ScenarioRule>;
    matchedOrgUnitIds?: number[];
    matchedIdsByMetric?: Record<string, number[]>;
    assignmentLegend: AssignmentDisplay['legend'];
}) {
    const hideLegend = isPreviewingRule && !activeMetricLayer;
    const legendConfig = activeMetricLayer ?? assignmentLegend;
    let highlightedOrgUnitIds: number[] | undefined;
    if (isCriterionPreview && activeMetricLayer) {
        highlightedOrgUnitIds =
            criterionPreviewIds ?? matchedIdsByMetric?.[activeMetricLayer.id];
    } else if (activeMetricLayer) {
        highlightedOrgUnitIds = matchedOrgUnitIds;
    }
    const mapDataKey = previewRule?.color;

    return {
        hideLegend,
        legendConfig,
        highlightedOrgUnitIds,
        mapDataKey,
    };
}
