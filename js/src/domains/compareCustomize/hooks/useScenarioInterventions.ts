import { useMemo, useState } from 'react';
import { useGetInterventionCategories } from '../../interventions/hooks/useGetInterventionCategories';
import { useGetInterventionAssignments } from '../../planning/hooks/useGetInterventionAssignments';
import {
    InterventionPlanOptionGroup,
    ScenarioId,
    toNumericId,
} from '../types';
import { ALL_INTERVENTIONS_ID } from '../utils/constants';

type Params = {
    baselineScenarioId: ScenarioId;
    comparisonScenarioIds: ScenarioId[];
};

/**
 * Collects the interventions assigned in the baseline and comparison
 * scenarios, grouped by category with the scenarios each one is deployed in.
 * The selection falls back to all interventions when the selected one is no
 * longer deployed in any of them.
 */
export const useScenarioInterventions = ({
    baselineScenarioId,
    comparisonScenarioIds,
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
        const result = new Map<number, Set<number>>();
        scenarioAssignments.forEach(([id, assignments]) => {
            if (!id) return;
            (assignments ?? []).forEach(({ intervention }) => {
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
    ]);

    const interventionGroups = useMemo(
        (): InterventionPlanOptionGroup[] =>
            (categories ?? [])
                .map(category => ({
                    id: category.id,
                    label: category.name,
                    options: category.interventions.flatMap(
                        ({ id, short_name }) => {
                            const scenarioIds =
                                scenarioIdsByInterventionId.get(id);
                            return scenarioIds
                                ? [{ id, label: short_name, scenarioIds }]
                                : [];
                        },
                    ),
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
        handleInterventionSelect: setSelectedInterventionId,
    };
};
