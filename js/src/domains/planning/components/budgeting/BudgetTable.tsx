import React, { FC, useCallback, useEffect, useMemo, useState } from 'react';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import Paper from '@mui/material/Paper/Paper';
import Table from '@mui/material/Table/Table';
import TableBody from '@mui/material/TableBody/TableBody';
import TableCell from '@mui/material/TableCell/TableCell';
import TableContainer from '@mui/material/TableContainer/TableContainer';
import TableFooter from '@mui/material/TableFooter/TableFooter';
import TableHead from '@mui/material/TableHead/TableHead';
import TableRow from '@mui/material/TableRow/TableRow';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { EmptyPlaceholder } from '../../../../components/EmptyPlaceholder';
import { useGetBudgetSettings } from '../../../../hooks/useGetBudgetSettings';
import { useGetCostBreakdownLines } from '../../../interventions/hooks/useGetCostBreakdownLines';
import { InterventionCostBreakdownLine } from '../../../interventions/types';
import { MESSAGES } from '../../../messages';
import { usePlanningContext } from '../../contexts/PlanningContext';
import { getColorRange } from '../../libs/color-utils';
import {
    bufferPercentToMultiplier,
    DEFAULT_BUFFER_MULTIPLIER,
} from '../../libs/cost-utils';
import {
    AffectedImpactIssue,
    getAffectedImpactIssues,
    getImpactIssueYears,
} from '../../libs/impact-issues';
import {
    BudgetIntervention,
    BudgetInterventionCostLine,
} from '../../types/budget';
import { InterventionPlan } from '../../types/interventionAssignments';
import { BudgetRow, BudgetRowData } from './BudgetRow';
import { BudgetTotalRow } from './BudgetTotalRow';
import { CostLineRowData } from './CostLineRow';

const styles = {
    container: {
        maxHeight: '100%',
        ' .MuiTableFooter-root': {
            position: 'sticky',
            insetBlockEnd: 0,
        },
    },
} satisfies SxStyles;

export const BudgetTable: FC = ({}) => {
    const [budgetRows, setBudgetRows] = useState<BudgetRowData[]>([]);
    const { formatMessage } = useSafeIntl();
    const { interventionPlans, budgets, budgetImpactIssues } =
        usePlanningContext();
    const { data: costLines } = useGetCostBreakdownLines();
    const { data: budgetSettings } = useGetBudgetSettings();
    const defaultBufferMultiplier = Number(
        budgetSettings?.buffer ?? DEFAULT_BUFFER_MULTIPLIER,
    );
    const [totalCosts, setTotalCosts] = useState<{
        totalCost: number;
        yearlyTotal: Record<number, number>;
        interventionTotals: { label: string; totalCost: number }[];
        affectedImpactIssues: AffectedImpactIssue[];
    }>({
        totalCost: 0,
        yearlyTotal: {},
        interventionTotals: [],
        affectedImpactIssues: [],
    });

    const { costBreakdownLineRecord, defaultCostRowDataByIntervention } =
        useMemo(() => {
            const lineRecord: Record<number, InterventionCostBreakdownLine> =
                {};
            const defaultRowsByIntervention: Record<number, CostLineRowData[]> =
                {};
            if (costLines) {
                costLines.forEach(line => {
                    lineRecord[line.id] = line;
                    if (!defaultRowsByIntervention[line.intervention]) {
                        defaultRowsByIntervention[line.intervention] = [];
                    }
                    defaultRowsByIntervention[line.intervention].push({
                        id: line.id,
                        label: line.name,
                        subLabel: '',
                        isProportional: line.is_proportional,
                        totalCost: 0,
                        quantity: 0,
                        yearCosts: {},
                        unitCost: Number(line.unit_cost),
                        unitName: line.unit_type_label,
                        conversionFactor:
                            line.conversion_factor != null
                                ? Number(line.conversion_factor)
                                : null,
                        invertedConversionFactor: line.invert_conversion_factor,
                        targetPopulation: null,
                        impactMetric: line.impact_metric,
                        impactAgeGroup: line.impact_age_group,
                        affectedImpactIssues: [],
                        buffer:
                            line.buffer === null
                                ? defaultBufferMultiplier
                                : bufferPercentToMultiplier(
                                      Number(line.buffer),
                                  ),
                    });
                });
            }

            return {
                costBreakdownLineRecord: lineRecord,
                defaultCostRowDataByIntervention: defaultRowsByIntervention,
            };
        }, [costLines, defaultBufferMultiplier]);

    const yearRange = useMemo(
        () =>
            budgets.reduce((range, budget) => {
                if (!range.includes(budget.year)) {
                    range.push(budget.year);
                }
                return range;
            }, [] as number[]),
        [budgets],
    );

    const impactIssueYears = useMemo(
        () => getImpactIssueYears(budgetImpactIssues, yearRange),
        [budgetImpactIssues, yearRange],
    );

    const interventionCosts = useMemo(
        () =>
            budgets.reduce(
                (acc, budget) => {
                    budget.interventions.forEach(intervention => {
                        const key: number = intervention.id;
                        if (!acc[key]) {
                            acc[key] = [];
                        }
                        acc[key].push({
                            ...intervention,
                            year: budget.year,
                        } as BudgetIntervention & { year: number });
                    });
                    return acc;
                },
                {} as Record<number, (BudgetIntervention & { year: number })[]>,
            ),
        [budgets],
    );

    const populateInterventionCost = useCallback(
        (plan: InterventionPlan) => {
            const orgUnitCount = plan.org_units.length || 0;
            const preListedCostBreakdowns = (
                defaultCostRowDataByIntervention[plan.intervention.id] || []
            ).map(costLine => ({
                ...costLine,
                totalCost: 0,
                quantity: 0,
                yearCosts: {},
            }));

            return {
                interventionId: plan.intervention.id,
                interventionLabel: plan.intervention.short_name,
                orgUnitCount,
                yearCosts: {} as Record<number, number>,
                totalCost: 0,
                costBreakdowns: preListedCostBreakdowns,
                affectedImpactIssues: [] as AffectedImpactIssue[],
            };
        },
        [defaultCostRowDataByIntervention],
    );

    const applyBudgetSnapshot = (
        row: CostLineRowData,
        costLine: BudgetInterventionCostLine,
        year: number,
    ) => {
        row.totalCost += costLine.total_cost;
        row.yearCosts[year] = (row.yearCosts[year] || 0) + costLine.total_cost;
        row.quantity += costLine.quantity;
        row.unitCost = costLine.unit_cost ?? row.unitCost;
        row.unitName = costLine.cost_unit_name ?? row.unitName;
        row.isProportional = costLine.is_proportional;
        row.conversionFactor = costLine.conversion_factor;
        row.targetPopulation = costLine.target_population;
        row.impactMetric = costLine.impact_metric;
        row.impactAgeGroup = costLine.impact_age_group;
        row.invertedConversionFactor = costLine.invert_conversion_factor;
        row.buffer = costLine.buffer ?? row.buffer;
    };

    const populateCostLine = useCallback(
        (
            costLine: BudgetInterventionCostLine,
            year: number,
        ): CostLineRowData => {
            const breakdownLine = costBreakdownLineRecord[costLine.id];
            return {
                id: costLine.id,
                label: breakdownLine?.name ?? '',
                subLabel: '',
                isProportional: costLine.is_proportional,
                totalCost: costLine.total_cost,
                quantity: costLine.quantity,
                yearCosts: { [year]: costLine.total_cost },
                unitCost: costLine.unit_cost ?? 0,
                unitName: costLine.cost_unit_name ?? '',
                conversionFactor: costLine.conversion_factor,
                invertedConversionFactor: costLine.invert_conversion_factor,
                targetPopulation: costLine.target_population,
                impactMetric: costLine.impact_metric,
                impactAgeGroup: costLine.impact_age_group,
                affectedImpactIssues: [],
                buffer: costLine.buffer ?? defaultBufferMultiplier,
            };
        },
        [costBreakdownLineRecord, defaultBufferMultiplier],
    );

    useEffect(() => {
        const rows = [] as BudgetRowData[];
        const costs = {
            totalCost: 0,
            yearlyTotal: {} as Record<number, number>,
            interventionTotals: [] as { label: string; totalCost: number }[],
            affectedImpactIssues: [] as AffectedImpactIssue[],
        };
        const costItemNamesWithIntervention = new Map<number, string>();
        interventionPlans.forEach(plan => {
            const yearlyInterventions =
                interventionCosts[plan.intervention.id] || [];
            const row = populateInterventionCost(plan);
            const costLineById = new Map(
                row.costBreakdowns.map(cl => [cl.id, cl]),
            );

            yearlyInterventions.forEach(intervention => {
                row.yearCosts[intervention.year] = intervention.total_cost;
                row.totalCost += intervention.total_cost;
                costs.totalCost += intervention.total_cost;
                costs.yearlyTotal[intervention.year] =
                    (costs.yearlyTotal[intervention.year] || 0) +
                    intervention.total_cost;

                intervention.cost_breakdown.forEach(costLine => {
                    const existing = costLineById.get(costLine.id);
                    if (existing) {
                        applyBudgetSnapshot(
                            existing,
                            costLine,
                            intervention.year,
                        );
                    } else {
                        const newRow = populateCostLine(
                            costLine,
                            intervention.year,
                        );
                        row.costBreakdowns.push(newRow);
                        costLineById.set(newRow.id, newRow);
                    }
                });
            });

            row.costBreakdowns.forEach(line => {
                line.affectedImpactIssues = getAffectedImpactIssues(
                    impactIssueYears,
                    new Map([[line.id, line.label]]),
                );
                costItemNamesWithIntervention.set(
                    line.id,
                    `${line.label} (${row.interventionLabel})`,
                );
            });
            row.affectedImpactIssues = getAffectedImpactIssues(
                impactIssueYears,
                new Map(row.costBreakdowns.map(line => [line.id, line.label])),
            );

            costs.interventionTotals.push({
                label: row.interventionLabel,
                totalCost: row.totalCost,
            });

            rows.push(row);
        });
        costs.affectedImpactIssues = getAffectedImpactIssues(
            impactIssueYears,
            costItemNamesWithIntervention,
        );

        setBudgetRows(rows);
        setTotalCosts(costs);
    }, [
        interventionPlans,
        interventionCosts,
        impactIssueYears,
        setBudgetRows,
        defaultCostRowDataByIntervention,
        populateCostLine,
        populateInterventionCost,
    ]);

    const colors = useMemo(() => {
        return getColorRange(budgetRows.length);
    }, [budgetRows]);

    return budgetRows.length > 0 ? (
        <TableContainer sx={styles.container} component={Paper}>
            <Table
                stickyHeader
                aria-label={formatMessage(MESSAGES.budgetingTableAriaLabel)}
            >
                <TableHead>
                    <TableRow>
                        <TableCell></TableCell>
                        <TableCell align="center">
                            {formatMessage(MESSAGES.budgetingDistricts)}
                        </TableCell>
                        {yearRange.map(year => (
                            <TableCell
                                key={`budget_header_${year}`}
                                align="center"
                            >
                                <Typography variant="body2" component="span">
                                    {year}
                                </Typography>
                            </TableCell>
                        ))}
                        <TableCell align="right">
                            {formatMessage(MESSAGES.budgetingTotalCost)}
                        </TableCell>
                        <TableCell align="center">
                            {formatMessage(MESSAGES.budgetingCostChart)}
                        </TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {budgetRows.map((row, index) => (
                        <BudgetRow
                            key={row.interventionId}
                            yearRange={yearRange}
                            intervention={row}
                            combinedTotalCost={totalCosts.totalCost}
                            color={colors[index]}
                        />
                    ))}
                </TableBody>
                <TableFooter>
                    <BudgetTotalRow
                        yearRange={yearRange}
                        totalCosts={totalCosts}
                        colors={colors}
                    />
                </TableFooter>
            </Table>
        </TableContainer>
    ) : (
        <EmptyPlaceholder
            icon={PaymentsOutlinedIcon}
            message={formatMessage(MESSAGES.budgetingNoData)}
        />
    );
};
