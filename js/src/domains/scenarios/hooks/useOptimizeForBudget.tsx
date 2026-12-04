import { UseMutationResult } from 'react-query';
import { postRequest } from 'Iaso/libs/Api';
import { useSnackMutation } from 'Iaso/libs/apiHooks';
import { ImpactMetricKey } from '../../compareCustomize/types';
import { MetricsFilters } from '../../dataLayers/types/metrics';
import { MESSAGES } from '../../messages';
import { MetricTypeCriterion } from '../../planning/types/scenarioRule';
import { matchingCriteriaToJsonLogic } from '../../planning/utils/jsonLogic';

export type OptimizeForBudgetResult = {
    id: number;
    name: string;
};

export type OptimizeForBudgetObjective = ImpactMetricKey;

export type OptimizerRole = 'always' | 'optimize' | 'never';

export type OptimizerPriorityOrder = 'high_first' | 'low_first';

export type OptimizerInterventionSetting = {
    role: OptimizerRole;
    criteria: MetricTypeCriterion[];
    priorityMetricTypeId?: number;
    priorityOrder: OptimizerPriorityOrder;
};

type OptimizeForBudgetVariables = {
    budget: number;
    objective: OptimizeForBudgetObjective;
    respectGrants: boolean;
    interventionSettings: Record<number, OptimizerInterventionSetting>;
};

type InterventionSettingPayload = {
    intervention_id: number;
    role: OptimizerRole;
    eligibility: MetricsFilters | null;
    priority_metric_type_id: number | null;
    priority_order: OptimizerPriorityOrder;
};

const toInterventionPayloads = (
    settings: Record<number, OptimizerInterventionSetting>,
): InterventionSettingPayload[] =>
    Object.entries(settings).map(([interventionId, setting]) => ({
        intervention_id: Number(interventionId),
        role: setting.role,
        eligibility: matchingCriteriaToJsonLogic(setting.criteria),
        priority_metric_type_id: setting.priorityMetricTypeId ?? null,
        priority_order: setting.priorityOrder,
    }));

export const useOptimizeForBudget = (): UseMutationResult<
    OptimizeForBudgetResult,
    unknown,
    OptimizeForBudgetVariables
> =>
    useSnackMutation<
        OptimizeForBudgetResult,
        unknown,
        OptimizeForBudgetVariables
    >({
        mutationFn: ({
            budget,
            objective,
            respectGrants,
            interventionSettings,
        }: OptimizeForBudgetVariables) =>
            postRequest('/api/snt_malaria/scenarios/optimize_for_budget/', {
                budget,
                objective,
                respect_grants: respectGrants,
                interventions: toInterventionPayloads(interventionSettings),
            }),
        invalidateQueryKey: ['scenarios'],
        snackSuccessMessage: MESSAGES.optimizeForBudgetSuccess,
        snackErrorMsg: MESSAGES.optimizeForBudgetError,
        useApiErrorMessage: true,
    });
