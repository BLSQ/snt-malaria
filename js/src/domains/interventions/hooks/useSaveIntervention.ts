import { UseMutationResult } from 'react-query';
import { patchRequest, postRequest } from 'Iaso/libs/Api';
import { useSnackMutation } from 'Iaso/libs/apiHooks';
import { BUDGET_QUERY_KEYS } from '../../../constants/queryKeys';
import { InterventionPayload } from '../types';

export const useSaveIntervention = (): UseMutationResult =>
    useSnackMutation({
        mutationFn: (body: InterventionPayload) =>
            body.id
                ? patchRequest(
                      `/api/snt_malaria/interventions/${body.id}/`,
                      body,
                  )
                : postRequest('/api/snt_malaria/interventions/', body),
        invalidateQueryKey: [
            ...BUDGET_QUERY_KEYS,
            'impact',
            'interventionCategories',
        ],
    });
