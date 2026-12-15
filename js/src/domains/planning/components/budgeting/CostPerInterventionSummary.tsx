import React, { FC, useMemo } from 'react';
import VaccinesOutlined from '@mui/icons-material/VaccinesOutlined';
import { useSafeIntl } from 'bluesquare-components';
import { WidgetCard } from '../../../../components/WidgetCard';
import { useGetInterventionCostBreakdownLineCategories } from '../../../interventions/hooks/useGetInterventionCostBreakdownLineCategories';
import { MESSAGES } from '../../../messages';
import { usePlanningContext } from '../../contexts/PlanningContext';
import { useBudgetIssuesWarning } from '../../hooks/useBudgetIssuesWarning';
import { useInterventionCategoryColors } from '../../hooks/useInterventionCategoryColors';
import {
    aggregateInterventionCosts,
    aggregateOrgUnitCosts,
} from '../../libs/budget-aggregation';
import { InterventionCostBarChart } from '../widgets/InterventionCostBarChart';

export const CostPerInterventionSummary: FC = () => {
    const { formatMessage } = useSafeIntl();
    const budgetIssuesWarning = useBudgetIssuesWarning();
    const { budgets, orgUnits, currency } = usePlanningContext();
    const { data: costCategories = [], isLoading } =
        useGetInterventionCostBreakdownLineCategories();

    const orgUnitIds = useMemo(
        () => new Set(orgUnits.map(ou => ou.id)),
        [orgUnits],
    );

    const interventions = useMemo(
        () =>
            aggregateInterventionCosts(
                aggregateOrgUnitCosts(budgets, orgUnitIds),
            ),
        [budgets, orgUnitIds],
    );

    const { orderedInterventions, colorByInterventionId } =
        useInterventionCategoryColors(interventions);

    return (
        <WidgetCard
            title={formatMessage(MESSAGES.costPerInterventionTitle)}
            warning={budgetIssuesWarning}
            icon={VaccinesOutlined}
            isLoading={isLoading}
            bodySx={{ display: 'flex', flexDirection: 'column' }}
        >
            <InterventionCostBarChart
                interventions={orderedInterventions}
                colorByInterventionId={colorByInterventionId}
                costCategories={costCategories}
                currency={currency}
                isLoading={isLoading}
            />
        </WidgetCard>
    );
};
