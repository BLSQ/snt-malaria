import React, { FC, ReactElement, ReactNode } from 'react';
import Alert from '@mui/material/Alert/Alert';
import Box from '@mui/material/Box/Box';
import Card from '@mui/material/Card/Card';
import { SxStyles } from 'Iaso/types/general';
import { CardStyled } from '../../../components/CardStyled';
import { PaperFullHeight } from '../../../components/styledComponents';
import { usePlanningContext } from '../contexts/PlanningContext';
import { RuleFormActions, ScenarioRule } from '../types/scenarioRule';
import { InterventionAssignmentTable } from './assignmentTable/InterventionAssignmentTable';
import { BudgetTable } from './budgeting/BudgetTable';
import { ScenarioComparisonTab } from './comparisonTab/ScenarioComparisonTab';
import { InterventionPlanMap } from './interventionPlanMap/InterventionPlanMap';
import { ScenarioSummaryTab } from './ScenarioSummaryTab';

const styles = {
    card: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
    },
    overridesScroll: {
        position: 'absolute',
        inset: theme => theme.spacing(0, 0, 2),
        overflow: 'auto',
        px: 2,
    },
} satisfies SxStyles;

type Props = {
    renderHeader: (tabActions?: ReactNode) => ReactElement;
    matchedOrgUnitIds: number[];
    matchedIdsByMetric?: Record<string, number[]>;
    previewRule?: Partial<ScenarioRule>;
    ruleFormActions?: RuleFormActions;
    scenarioRules: ScenarioRule[];
    isBudgetLoaded: boolean;
    budgetErrorMessage?: string;
};

export const PlanningMainColumn: FC<Props> = ({
    renderHeader,
    matchedOrgUnitIds,
    matchedIdsByMetric,
    previewRule,
    ruleFormActions,
    scenarioRules,
    isBudgetLoaded,
    budgetErrorMessage,
}) => {
    const { activeTab, setOverridesTabContainer } = usePlanningContext();

    if (activeTab === 'summary') {
        return <ScenarioSummaryTab header={renderHeader()} />;
    }
    if (activeTab === 'comparison') {
        return <ScenarioComparisonTab header={renderHeader} />;
    }
    return (
        <PaperFullHeight>
            <Card sx={styles.card}>
                <CardStyled
                    header={renderHeader()}
                    flushContent={
                        activeTab === 'overrides' || activeTab === 'list'
                    }
                >
                    {activeTab === 'map' && (
                        <InterventionPlanMap
                            matchedOrgUnitIds={matchedOrgUnitIds}
                            matchedIdsByMetric={matchedIdsByMetric}
                            previewRule={previewRule}
                            ruleFormActions={ruleFormActions}
                        />
                    )}
                    {activeTab === 'list' && (
                        <InterventionAssignmentTable
                            matchedOrgUnitIds={matchedOrgUnitIds}
                            previewRule={previewRule}
                            scenarioRules={scenarioRules}
                        />
                    )}
                    {activeTab === 'overrides' && (
                        <Box
                            ref={setOverridesTabContainer}
                            sx={styles.overridesScroll}
                        />
                    )}
                    {activeTab === 'budget' &&
                        (budgetErrorMessage ? (
                            <Alert severity="error">{budgetErrorMessage}</Alert>
                        ) : (
                            isBudgetLoaded && <BudgetTable />
                        ))}
                </CardStyled>
            </Card>
        </PaperFullHeight>
    );
};
