import React, { useMemo } from 'react';
import Box from '@mui/material/Box/Box';
import Stack from '@mui/material/Stack/Stack';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { ColorDot } from '../../../components/ColorDot';
import { WidgetCardWarning } from '../../../components/WidgetCard';
import { MESSAGES } from '../../messages';
import { ImpactIssuesList } from '../components/budgeting/ImpactIssuesIndicator';
import { isAllYears } from '../components/comparisonTab/useComparisonSlots';
import { usePlanningContext } from '../contexts/PlanningContext';
import { useScenarioComparisonContext } from '../contexts/ScenarioComparisonContext';
import {
    AffectedImpactIssue,
    getAffectedImpactIssues,
    getAffectedImpactIssuesForIntervention,
    getImpactIssueYears,
} from '../libs/impact-issues';
import { useImpactIssueCostItems } from './useImpactIssueCostItems';

const styles = {
    scenarioLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
        fontWeight: 'fontWeightMedium',
    },
} satisfies SxStyles;

/** The issues of the planned scenario's budget, narrowed to an intervention's cost items when given. */
export const useAffectedBudgetIssues = (
    interventionId?: number,
): AffectedImpactIssue[] => {
    const { affectedBudgetIssues } = usePlanningContext();
    return useMemo(
        () =>
            interventionId === undefined
                ? affectedBudgetIssues
                : getAffectedImpactIssuesForIntervention(
                      affectedBudgetIssues,
                      interventionId,
                  ),
        [affectedBudgetIssues, interventionId],
    );
};

export const useBudgetIssuesWarning = (
    interventionId?: number,
): WidgetCardWarning | undefined => {
    const { formatMessage } = useSafeIntl();
    const affectedIssues = useAffectedBudgetIssues(interventionId);
    return affectedIssues.length > 0
        ? {
              label: formatMessage(MESSAGES.impactIssueWidgetLabel),
              details: <ImpactIssuesList affectedIssues={affectedIssues} />,
          }
        : undefined;
};

/** `allYears` covers every year of each slot's scenario, listing each scenario once, not only the slot's selected year. */
export const useComparisonBudgetIssuesWarning = (
    allYears = false,
): WidgetCardWarning | undefined => {
    const { formatMessage } = useSafeIntl();
    const { interventionCategories } = usePlanningContext();
    const { slots, impactIssuesBySlotKey, totalCostsBySlotKey } =
        useScenarioComparisonContext();
    const costItems = useImpactIssueCostItems(interventionCategories);
    const affectedIssuesBySlot = useMemo(() => {
        const shownScenarioIds = new Set<number>();
        return slots.flatMap(slot => {
            if (allYears && shownScenarioIds.has(slot.scenarioId)) {
                return [];
            }
            shownScenarioIds.add(slot.scenarioId);
            const years =
                allYears || isAllYears(slot.year)
                    ? (totalCostsBySlotKey.get(slot.key) ?? []).map(
                          yearlyCost => yearlyCost.year,
                      )
                    : [slot.year];
            const affectedIssues = getAffectedImpactIssues(
                getImpactIssueYears(
                    impactIssuesBySlotKey.get(slot.key) ?? [],
                    years,
                ),
                costItems,
            );
            return affectedIssues.length > 0 ? [{ slot, affectedIssues }] : [];
        });
    }, [
        slots,
        impactIssuesBySlotKey,
        totalCostsBySlotKey,
        costItems,
        allYears,
    ]);
    return affectedIssuesBySlot.length > 0
        ? {
              label: formatMessage(MESSAGES.impactIssueWidgetLabel),
              details: (
                  <Stack gap={1.5}>
                      {affectedIssuesBySlot.map(({ slot, affectedIssues }) => (
                          <Box key={slot.key}>
                              <Typography
                                  variant="body2"
                                  sx={styles.scenarioLabel}
                              >
                                  <ColorDot color={slot.color} />
                                  {allYears ? slot.scenarioName : slot.label}
                              </Typography>
                              <ImpactIssuesList
                                  affectedIssues={affectedIssues}
                              />
                          </Box>
                      ))}
                  </Stack>
              ),
          }
        : undefined;
};
