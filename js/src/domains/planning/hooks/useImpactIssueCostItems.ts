import { useMemo } from 'react';
import { useGetCostBreakdownLines } from '../../interventions/hooks/useGetCostBreakdownLines';
import { InterventionCategory } from '../../interventions/types';
import { CostItem } from '../libs/impact-issues';

/** Cost items named with their intervention, e.g. "Treatment (CM)", by cost line id. */
export const useImpactIssueCostItems = (
    interventionCategories: InterventionCategory[],
): Map<number, CostItem> => {
    const { data: costLines } = useGetCostBreakdownLines();
    return useMemo(() => {
        const interventionNameById = new Map(
            interventionCategories
                .flatMap(category => category.interventions)
                .map(intervention => [
                    intervention.id,
                    intervention.short_name || intervention.name,
                ]),
        );
        return new Map(
            (costLines ?? []).map(costLine => [
                costLine.id,
                {
                    name: `${costLine.name} (${interventionNameById.get(costLine.intervention)})`,
                    interventionId: costLine.intervention,
                },
            ]),
        );
    }, [costLines, interventionCategories]);
};
