import { useMemo, useState } from 'react';
import { InterventionOptionGroup } from '../../../components/InterventionSelect';
import { ALL_INTERVENTIONS_ID } from '../../../constants/shared';
import { useGetInterventionCategories } from '../../interventions/hooks/useGetInterventionCategories';
import { useGetInterventionAssignments } from '../../planning/hooks/useGetInterventionAssignments';
import { ScenarioId, toNumericId } from '../types';

type Params = {
    baselineScenarioId: ScenarioId;
    comparisonScenarioIds: ScenarioId[];
    /** `undefined` means every org unit. */
    orgUnitIds: number[] | undefined;
};

/**
 * Collects the interventions assigned to `orgUnitIds` in the baseline and
 * comparison scenarios, grouped by category, with the scenarios each one is
 * deployed in.
 * The selection falls back to all interventions when the selected one is no
 * longer deployed in any of them.
 */
export const useScenarioInterventions = ({
    baselineScenarioId,
    comparisonScenarioIds,
    orgUnitIds,
}: Params) => {
    const [selectedInterventionId, setSelectedInterventionId] =
        useState<number>(ALL_INTERVENTIONS_ID);

    const scenarioId = toNumericId(baselineScenarioId);
    const comparisonScenarioId1 = toNumericId(comparisonScenarioIds[0]);
    const comparisonScenarioId2 = toNumericId(comparisonScenarioIds[1]);

    const { data: categories } = useGetInterventionCategories();
    const { data: baselineInterventionAssignments } =
        useGetInterventionAssignments(scenarioId);
    const { data: comparisonInterventionAssignments1 } =
        useGetInterventionAssignments(comparisonScenarioId1);
    const { data: comparisonInterventionAssignments2 } =
        useGetInterventionAssignments(comparisonScenarioId2);

    const scenarioIdsByInterventionId = useMemo(() => {
        const scenarioAssignments = [
            [scenarioId, baselineInterventionAssignments],
            [comparisonScenarioId1, comparisonInterventionAssignments1],
            [comparisonScenarioId2, comparisonInterventionAssignments2],
        ] as const;
        const scopedOrgUnitIds = orgUnitIds && new Set(orgUnitIds);
        const result = new Map<number, Set<number>>();
        scenarioAssignments.forEach(([id, assignments]) => {
            if (!id) return;
            (assignments ?? []).forEach(({ intervention, org_unit }) => {
                if (scopedOrgUnitIds && !scopedOrgUnitIds.has(org_unit.id))
                    return;
                const scenarioIds = result.get(intervention.id) ?? new Set();
                scenarioIds.add(id);
                result.set(intervention.id, scenarioIds);
            });
        });
        return result;
    }, [
        baselineInterventionAssignments,
        comparisonInterventionAssignments1,
        comparisonInterventionAssignments2,
        scenarioId,
        comparisonScenarioId1,
        comparisonScenarioId2,
        orgUnitIds,
    ]);

    const interventionGroups = useMemo(
        (): InterventionOptionGroup[] =>
            (categories ?? [])
                .map(category => ({
                    id: category.id,
                    label: category.name,
                    options: category.interventions
                        .filter(({ id }) => scenarioIdsByInterventionId.has(id))
                        .map(({ id, short_name }) => ({
                            id,
                            label: short_name,
                        })),
                }))
                .filter(group => group.options.length > 0),
        [categories, scenarioIdsByInterventionId],
    );

    return {
        selectedInterventionId: scenarioIdsByInterventionId.has(
            selectedInterventionId,
        )
            ? selectedInterventionId
            : ALL_INTERVENTIONS_ID,
        interventionGroups,
        scenarioIdsByInterventionId,
        handleInterventionSelect: setSelectedInterventionId,
    };
};
