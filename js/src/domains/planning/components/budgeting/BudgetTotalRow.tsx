import React, { FC } from 'react';
import TableCell from '@mui/material/TableCell/TableCell';
import TableRow from '@mui/material/TableRow/TableRow';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { ProgressBar } from '../../../../components/LinearProgress';
import { MESSAGES } from '../../../messages';
import { usePlanningContext } from '../../contexts/PlanningContext';
import { formatCost } from '../../libs/cost-utils';
import { AffectedImpactIssue } from '../../libs/impact-issues';
import { ImpactIssuesIndicator } from './ImpactIssuesIndicator';

const styles = {
    row: { backgroundColor: '#f0f0f0' },
    emphasis: { fontWeight: 'bold' },
    supEmphasis: { fontWeight: 'bold', fontSize: '1.2rem' },
} satisfies SxStyles;

export const BudgetTotalRow: FC<{
    yearRange: number[];
    colors: string[];
    totalCosts: {
        totalCost: number;
        yearlyTotal: Record<number, number>;
        interventionTotals: { label: string; totalCost: number }[];
        affectedImpactIssues: AffectedImpactIssue[];
    };
}> = ({ yearRange, colors, totalCosts }) => {
    const { formatMessage } = useSafeIntl();
    const { currency } = usePlanningContext();
    return (
        <TableRow sx={styles.row}>
            <TableCell align="left" colSpan={2}>
                <Typography
                    variant="body1"
                    component="span"
                    sx={styles.emphasis}
                >
                    {formatMessage(MESSAGES.total)}
                </Typography>
            </TableCell>
            {yearRange.map(year => (
                <TableCell key={`total_cost_year_${year}`} align="center">
                    <ImpactIssuesIndicator
                        affectedIssues={totalCosts.affectedImpactIssues}
                        year={year}
                    >
                        <Typography
                            variant="body1"
                            component="span"
                            sx={styles.emphasis}
                        >
                            {formatCost(
                                totalCosts.yearlyTotal[year] || 0,
                                currency,
                            )}
                        </Typography>
                    </ImpactIssuesIndicator>
                </TableCell>
            ))}
            <TableCell align="right">
                <ImpactIssuesIndicator
                    affectedIssues={totalCosts.affectedImpactIssues}
                >
                    <Typography
                        variant="body1"
                        component="span"
                        sx={styles.emphasis}
                    >
                        {formatCost(totalCosts.totalCost, currency)}
                    </Typography>
                </ImpactIssuesIndicator>
            </TableCell>
            <TableCell align="right">
                <ProgressBar
                    values={totalCosts.interventionTotals.map(
                        intervention => intervention.totalCost,
                    )}
                    colors={colors}
                    max={totalCosts.totalCost}
                    tooltips={totalCosts.interventionTotals.map(
                        intervention => intervention.label,
                    )}
                />
            </TableCell>
        </TableRow>
    );
};
