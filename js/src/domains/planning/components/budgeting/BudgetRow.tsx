import React, { FC } from 'react';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import IconButton from '@mui/material/IconButton/IconButton';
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
import { CostLineRow, CostLineRowData } from './CostLineRow';
import { ImpactIssuesIndicator } from './ImpactIssuesIndicator';

export type BudgetRowData = {
    interventionId: number;
    interventionLabel: string;
    orgUnitCount: number;
    yearCosts: {
        [year: number]: number;
    };
    totalCost: number;
    costBreakdowns: CostLineRowData[];
    affectedImpactIssues: AffectedImpactIssue[];
};

type Props = {
    yearRange: number[];
    intervention: BudgetRowData;
    combinedTotalCost: number;
    color: string;
};

const styles = {
    emphasis: { fontWeight: 'bold' },
    supEmphasis: { fontWeight: 'bold', fontSize: '1.2rem' },
} satisfies SxStyles;

export const BudgetRow: FC<Props> = ({
    yearRange,
    intervention,
    combinedTotalCost,
    color,
}) => {
    const [open, setOpen] = React.useState(false);
    const { formatMessage } = useSafeIntl();

    const { currency } = usePlanningContext();
    return (
        <>
            <TableRow>
                <TableCell>
                    <IconButton
                        aria-label={formatMessage(MESSAGES.budgetingExpandRow)}
                        size="small"
                        sx={{ mr: 1 }}
                        onClick={() => setOpen(!open)}
                    >
                        {open ? (
                            <KeyboardArrowUpIcon />
                        ) : (
                            <KeyboardArrowDownIcon />
                        )}
                    </IconButton>
                    <Typography
                        variant="body1"
                        component="span"
                        sx={styles.emphasis}
                    >
                        {intervention.interventionLabel}
                    </Typography>
                </TableCell>
                <TableCell align="center">
                    <Typography variant="body2">
                        {intervention.orgUnitCount}
                    </Typography>
                </TableCell>
                {yearRange.map((year: number) => (
                    <TableCell
                        key={`budget_row_${intervention.interventionId}_year_${year}`}
                        align="center"
                    >
                        <ImpactIssuesIndicator
                            affectedIssues={intervention.affectedImpactIssues}
                            year={year}
                        >
                            <Typography
                                variant="body1"
                                component="span"
                                sx={{ ...styles.emphasis }}
                            >
                                {formatCost(
                                    intervention.yearCosts[year] || 0,
                                    currency,
                                )}
                            </Typography>
                        </ImpactIssuesIndicator>
                    </TableCell>
                ))}

                <TableCell align="right">
                    <ImpactIssuesIndicator
                        affectedIssues={intervention.affectedImpactIssues}
                    >
                        <Typography
                            variant="body1"
                            component="span"
                            sx={styles.supEmphasis}
                        >
                            {formatCost(intervention.totalCost, currency)}
                        </Typography>
                    </ImpactIssuesIndicator>
                </TableCell>
                <TableCell align="center">
                    <ProgressBar
                        values={[intervention.totalCost]}
                        colors={[color]}
                        max={combinedTotalCost || 0} // Replace with the actual max value if available
                    />
                </TableCell>
            </TableRow>
            {open &&
                intervention.costBreakdowns.map(line => (
                    <CostLineRow
                        key={`cost_line_${line.id}`}
                        yearRange={yearRange}
                        costLine={line}
                    />
                ))}
        </>
    );
};
