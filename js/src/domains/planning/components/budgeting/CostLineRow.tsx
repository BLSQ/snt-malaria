import React, { FC, useMemo } from 'react';
import InfoIcon from '@mui/icons-material/InfoOutlined';
import Box from '@mui/material/Box/Box';
import IconButton from '@mui/material/IconButton/IconButton';
import Stack from '@mui/material/Stack/Stack';
import TableCell from '@mui/material/TableCell/TableCell';
import TableRow from '@mui/material/TableRow/TableRow';
import Tooltip from '@mui/material/Tooltip/Tooltip';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { pluralize } from '../../../../utils/pluralize';
import { CountableImpactMetricKey } from '../../../compareCustomize/types';
import { useFormatImpactCostDriver } from '../../../interventions/hooks/useImpactCostDriver';
import {
    COST_DRIVER_ICONS,
    COST_LINE_DRIVER_MESSAGES,
    CostDriver,
    formatConversionDirection,
    getCostDriver,
} from '../../../interventions/utils/costBreakdownLine';
import { MESSAGES } from '../../../messages';
import { usePlanningContext } from '../../contexts/PlanningContext';
import {
    bufferMultiplierToPercent,
    formatCost,
    formatQuantity,
} from '../../libs/cost-utils';
import { AffectedImpactIssue } from '../../libs/impact-issues';
import { ImpactIssuesIndicator } from './ImpactIssuesIndicator';

export type CostLineRowData = {
    id: number;
    label: string;
    subLabel: string;
    isProportional: boolean;
    totalCost: number;
    quantity: number;
    yearCosts: Record<number, number>;
    unitCost: number;
    unitName: string;
    conversionFactor: number | null;
    invertedConversionFactor: boolean | null;
    targetPopulation: string | null;
    impactMetric: CountableImpactMetricKey | null;
    impactAgeGroup: string | null;
    affectedImpactIssues: AffectedImpactIssue[];
    buffer: number;
};

type Props = {
    costLine: CostLineRowData;
    yearRange: number[];
};

const styles = {
    costLineRow: { backgroundColor: '#f9f9f9', p: 1 },
    labelCell: { p: 2 },
    // Match the intervention chevron IconButton footprint so icon and label stay aligned.
    costDriverIconButton: {
        width: 34,
        height: 34,
        mr: 1,
        cursor: 'default',
        '&:hover': { backgroundColor: 'transparent' },
    },
    costDriverIcon: {
        fontSize: 18,
        color: 'text.secondary',
    },
    tooltip: { maxWidth: 750, width: 300, p: 1.5 },
    tooltipShort: { p: 1.5 },
    tooltipLabel: { whiteSpace: 'nowrap', width: 100 },
    tooltipLongText: {
        flex: 1,
        minWidth: 0,
        maxWidth: 200,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
} satisfies SxStyles;

export const CostLineRow: FC<Props> = ({ costLine, yearRange }) => {
    const { currency } = usePlanningContext();

    return (
        <TableRow sx={styles.costLineRow}>
            <TableCell align="left" colSpan={2} sx={styles.labelCell}>
                <CostDriverIcon
                    driver={getCostDriver({
                        is_proportional: costLine.isProportional,
                        impact_metric: costLine.impactMetric,
                    })}
                />
                <Typography variant="body2" component="span">
                    {costLine.label}
                </Typography>
            </TableCell>
            {yearRange.map(year => (
                <TableCell
                    key={`cost_line_${costLine.label}_${year}`}
                    align="center"
                >
                    <ImpactIssuesIndicator
                        affectedIssues={costLine.affectedImpactIssues}
                        year={year}
                    >
                        <Typography variant="body2" component="span">
                            {formatCost(
                                costLine.yearCosts[year] || 0,
                                currency,
                            )}
                        </Typography>
                    </ImpactIssuesIndicator>
                </TableCell>
            ))}
            <TableCell align="right">
                <ImpactIssuesIndicator
                    affectedIssues={costLine.affectedImpactIssues}
                >
                    <Typography variant="body2" component="span">
                        {formatCost(costLine.totalCost, currency)}
                    </Typography>
                </ImpactIssuesIndicator>
                {costLine.unitName && costLine.quantity > 0 && (
                    <Typography
                        variant="caption"
                        color="text.secondary"
                        component="div"
                    >
                        {formatQuantity(costLine.quantity)}{' '}
                        {pluralize(costLine.unitName, costLine.quantity)}
                    </Typography>
                )}
            </TableCell>
            <TableCell align="center">
                <CostLineTooltip costLine={costLine} />
            </TableCell>
        </TableRow>
    );
};

type CostDriverTooltipProps = {
    driver: CostDriver;
    children: React.ReactElement;
    /** When true, show the short definition only (no description). */
    short?: boolean;
};

const useCostDriverTooltipContent = (
    driver: CostDriver,
    short: boolean,
): React.ReactNode => {
    const { formatMessage } = useSafeIntl();
    const name = formatMessage(COST_LINE_DRIVER_MESSAGES[driver].label);
    if (short) {
        return name;
    }
    const description = formatMessage(
        COST_LINE_DRIVER_MESSAGES[driver].description,
    );
    return (
        <>
            <b>{name}</b>: {description}
        </>
    );
};

const CostDriverTooltip: FC<CostDriverTooltipProps> = ({
    driver,
    children,
    short = false,
}) => {
    const tooltipContent = useCostDriverTooltipContent(driver, short);
    return (
        <Tooltip
            arrow={true}
            placement="top-end"
            componentsProps={{
                tooltip: { sx: short ? styles.tooltipShort : styles.tooltip },
            }}
            title={<Typography variant="body2">{tooltipContent}</Typography>}
        >
            {children}
        </Tooltip>
    );
};

type CostDriverIconProps = {
    driver: CostDriver;
};

const CostDriverIcon: FC<CostDriverIconProps> = ({ driver }) => {
    const DriverIcon = COST_DRIVER_ICONS[driver];
    return (
        <CostDriverTooltip driver={driver} short>
            <IconButton
                size="small"
                disableRipple
                sx={styles.costDriverIconButton}
            >
                <DriverIcon sx={styles.costDriverIcon} />
            </IconButton>
        </CostDriverTooltip>
    );
};

type TooltipProps = {
    costLine: CostLineRowData;
};

export const CostLineTooltip: FC<TooltipProps> = ({ costLine }) => {
    const { formatMessage } = useSafeIntl();
    const { currency } = usePlanningContext();
    const formatImpactCostDriver = useFormatImpactCostDriver();
    const impactDriverLabel = formatImpactCostDriver({
        impact_metric: costLine.impactMetric,
        impact_age_group: costLine.impactAgeGroup,
    });
    const bufferPercent = bufferMultiplierToPercent(costLine.buffer);
    const unitLabel = useMemo(
        () =>
            (!costLine.unitName &&
                formatMessage(MESSAGES.budgetingCostLineConversionFactor)) ||
            formatConversionDirection(
                formatMessage,
                costLine.unitName,
                costLine.conversionFactor ?? 1,
                Boolean(costLine.invertedConversionFactor),
                Boolean(costLine.impactMetric),
            ),
        [
            costLine.unitName,
            costLine.invertedConversionFactor,
            costLine.conversionFactor,
            costLine.impactMetric,
            formatMessage,
        ],
    );
    return (
        <Tooltip
            arrow={true}
            placement="top-end"
            componentsProps={{
                tooltip: { sx: styles.tooltip },
            }}
            title={
                <Box>
                    <Typography mb={2}>{costLine.label}</Typography>
                    <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2">
                            {formatMessage(MESSAGES.budgetingCostLineUnitCost)}
                            {costLine.unitName && (
                                <>
                                    {' '}
                                    (<b>{costLine.unitName}</b>)
                                </>
                            )}
                        </Typography>
                        <Typography variant="body2" textAlign={'right'}>
                            {currency}
                            {costLine.unitCost.toFixed(2)}
                        </Typography>
                    </Stack>
                    {costLine.targetPopulation && (
                        <Stack direction="row" alignItems="flex-start" gap={2}>
                            <Typography
                                variant="body2"
                                sx={styles.tooltipLabel}
                            >
                                {formatMessage(
                                    MESSAGES.budgetingCostLineTargetPop,
                                )}
                            </Typography>
                            <Tooltip
                                title={costLine.targetPopulation}
                                placement="top"
                                disableInteractive
                            >
                                <Typography
                                    variant="body2"
                                    textAlign="right"
                                    sx={styles.tooltipLongText}
                                >
                                    {costLine.targetPopulation}
                                </Typography>
                            </Tooltip>
                        </Stack>
                    )}
                    {impactDriverLabel && (
                        <Stack direction="row" alignItems="flex-start" gap={2}>
                            <Typography
                                variant="body2"
                                sx={styles.tooltipLabel}
                            >
                                {formatMessage(MESSAGES.impactMetricLabel)}
                            </Typography>
                            <Typography
                                variant="body2"
                                textAlign="right"
                                sx={styles.tooltipLongText}
                            >
                                {impactDriverLabel}
                            </Typography>
                        </Stack>
                    )}
                    {!costLine.isProportional && (
                        <Typography variant="body2">
                            {formatMessage(MESSAGES.fixedCost)}
                        </Typography>
                    )}
                    {costLine.isProportional &&
                        costLine.conversionFactor !== null && (
                            <Stack
                                direction="row"
                                justifyContent="space-between"
                            >
                                <Typography variant="body2">
                                    {unitLabel}
                                </Typography>
                                <Typography variant="body2" textAlign="right">
                                    {costLine.conversionFactor?.toFixed(2)}
                                </Typography>
                            </Stack>
                        )}
                    <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2">
                            {formatMessage(MESSAGES.budgetingCostLineBuffer)}
                        </Typography>
                        <Typography variant="body2" textAlign={'right'}>
                            {bufferPercent}%
                        </Typography>
                    </Stack>
                </Box>
            }
        >
            <InfoIcon fontSize="medium" />
        </Tooltip>
    );
};
