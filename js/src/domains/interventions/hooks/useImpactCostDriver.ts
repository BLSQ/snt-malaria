import { useCallback, useMemo } from 'react';
import { useSafeIntl } from 'bluesquare-components';
import { DropdownOptions } from 'Iaso/types/utils';
import { useGetImpactAgeGroups } from '../../compareCustomize/hooks/useGetImpactAgeGroups';
import { useGetImpactProviderMeta } from '../../compareCustomize/hooks/useGetImpactProviderMeta';
import { CountableImpactMetricKey } from '../../compareCustomize/types';
import { useMetricConfig } from '../../compareCustomize/utils/metricConfig';
import { MESSAGES } from '../../messages';
import { InterventionCostBreakdownLine } from '../types';

export const useImpactCostDriverOptions = () => {
    const { data: providerMeta } = useGetImpactProviderMeta([404]);
    const { data: ageGroups } = useGetImpactAgeGroups(Boolean(providerMeta));
    const metricConfig = useMetricConfig();

    return useMemo(
        () => ({
            isImpactAvailable: Boolean(providerMeta),
            impactMetricOptions: (providerMeta?.countable_metrics ?? []).map(
                (metric): DropdownOptions<CountableImpactMetricKey> => ({
                    value: metric,
                    label: metricConfig[metric].label,
                }),
            ),
            ageGroupOptions: (ageGroups?.age_groups ?? []).map(
                (ageGroup): DropdownOptions<string> => ({
                    value: ageGroup,
                    label: ageGroup,
                }),
            ),
        }),
        [providerMeta, ageGroups, metricConfig],
    );
};

export const useFormatImpactCostDriver = () => {
    const { formatMessage } = useSafeIntl();
    const metricConfig = useMetricConfig();

    return useCallback(
        ({
            impact_metric,
            impact_age_group,
        }: Pick<
            InterventionCostBreakdownLine,
            'impact_metric' | 'impact_age_group'
        >) =>
            impact_metric
                ? formatMessage(MESSAGES.impactMetricWithAgeGroup, {
                      metric: metricConfig[impact_metric].label,
                      ageGroup: impact_age_group ?? '',
                  })
                : null,
        [formatMessage, metricConfig],
    );
};
