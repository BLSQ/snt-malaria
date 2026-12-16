import React, { FC, memo, useCallback, useMemo } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import Box from '@mui/material/Box/Box';
import IconButton from '@mui/material/IconButton/IconButton';
import Tooltip from '@mui/material/Tooltip/Tooltip';
import Typography from '@mui/material/Typography/Typography';
import { getCurrencyAffixes, useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { NumberInput } from '../../../../components/NumberInput';
import { useInterventionContext } from '../../../interventions/contexts/InterventionContext';
import { useFormatImpactCostDriver } from '../../../interventions/hooks/useImpactCostDriver';
import { InterventionCostBreakdownLine } from '../../../interventions/types';
import {
    COST_DRIVER_ICONS,
    COST_ITEM_DRIVER_MESSAGES,
    formatConversionDirection,
    getCostDriver,
} from '../../../interventions/utils/costBreakdownLine';
import { MESSAGES } from '../../../messages';
import { LineHandler, PartialLineHandler } from '../types';
import { COST_ITEMS_COLUMNS, costItemsRowLayout } from './costItemsColumns';

type EditableField = 'unit_cost' | 'conversion_factor' | 'buffer' | 'coverage';

type Props = {
    line: InterventionCostBreakdownLine;
    onUpdate: PartialLineHandler;
    onEdit: LineHandler;
    onDelete: LineHandler;
};

const ellipsis = {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
};

const caption = {
    color: 'text.secondary',
    lineHeight: 1.3,
    ...ellipsis,
};

const styles = {
    row: {
        ...costItemsRowLayout,
        py: 1,
        '&:hover': { backgroundColor: 'action.hover' },
        '&:hover .costItemAction, &:focus-within .costItemAction': {
            opacity: 1,
        },
    },
    nameCell: {
        ...COST_ITEMS_COLUMNS.name,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
    },
    unitCost: COST_ITEMS_COLUMNS.unitCost,
    unitCostCaption: { ...COST_ITEMS_COLUMNS.unitCostCaption, ...caption },
    costDriver: COST_ITEMS_COLUMNS.costDriver,
    factor: COST_ITEMS_COLUMNS.factor,
    factorCaption: { ...COST_ITEMS_COLUMNS.factorCaption, ...caption },
    buffer: COST_ITEMS_COLUMNS.buffer,
    coverage: COST_ITEMS_COLUMNS.coverage,
    driverIcon: { color: 'text.secondary', display: 'flex' },
    costDriverLabel: { display: 'block', ...ellipsis },
    name: ellipsis,
    mutedCaption: { color: 'text.disabled', lineHeight: 1.3, ...ellipsis },
    actions: { ...COST_ITEMS_COLUMNS.actions, display: 'flex' },
    edit: {
        opacity: 0,
        transition: 'opacity 0.2s',
        color: 'text.disabled',
        '&:hover': { color: 'primary.main' },
    },
    delete: {
        opacity: 0,
        transition: 'opacity 0.2s',
        color: 'text.disabled',
        '&:hover': { color: 'error.main' },
    },
} satisfies SxStyles;

const CostItemRowComponent: FC<Props> = ({
    line,
    onUpdate,
    onEdit,
    onDelete,
}) => {
    const { formatMessage } = useSafeIntl();
    const { currency, defaultBufferPercent } = useInterventionContext();
    const formatImpactCostDriver = useFormatImpactCostDriver();
    const currencyAffixes = getCurrencyAffixes(currency);
    const driver = getCostDriver(line);
    const DriverIcon = COST_DRIVER_ICONS[driver];
    let costDriverLabel = line.population_layer_label ?? '';
    if (driver === 'impact') {
        costDriverLabel = formatImpactCostDriver(line) ?? '';
    } else if (driver === 'fixed') {
        costDriverLabel = formatMessage(MESSAGES.fixedCount);
    }

    const handleEdit = useCallback(() => onEdit(line), [onEdit, line]);
    const handleDelete = useCallback(() => onDelete(line), [onDelete, line]);
    const handleFieldCommit = useMemo(() => {
        const commitField = (field: EditableField) => (value: number | null) =>
            onUpdate(line.id, { [field]: value });
        return {
            unitCost: commitField('unit_cost'),
            conversionFactor: commitField('conversion_factor'),
            buffer: commitField('buffer'),
            coverage: commitField('coverage'),
        };
    }, [onUpdate, line.id]);
    return (
        <Box sx={styles.row}>
            <Box sx={styles.nameCell}>
                <Tooltip
                    title={formatMessage(COST_ITEM_DRIVER_MESSAGES[driver])}
                >
                    <Box component="span" sx={styles.driverIcon}>
                        <DriverIcon fontSize="small" />
                    </Box>
                </Tooltip>
                <Box minWidth={0}>
                    <Typography variant="body2" sx={styles.name}>
                        {line.name}
                    </Typography>
                    <Typography
                        variant="caption"
                        component="div"
                        sx={styles.mutedCaption}
                    >
                        {line.category_label}
                    </Typography>
                </Box>
            </Box>

            <NumberInput
                value={line.unit_cost}
                onCommit={handleFieldCommit.unitCost}
                minDecimals={2}
                maxDecimals={2}
                min={0}
                compact
                sx={styles.unitCost}
                prefix={currencyAffixes.prefix}
                suffix={currencyAffixes.suffix}
                ariaLabel={formatMessage(MESSAGES.budgetingCostLineUnitCost)}
            />
            <Typography variant="caption" sx={styles.unitCostCaption}>
                {formatMessage(MESSAGES.perUnit, {
                    unit: line.unit_type_label,
                })}
            </Typography>

            <Box sx={styles.costDriver}>
                <Tooltip title={costDriverLabel}>
                    <Typography variant="body2" sx={styles.costDriverLabel}>
                        {costDriverLabel}
                    </Typography>
                </Tooltip>
            </Box>

            <NumberInput
                value={line.conversion_factor}
                onCommit={handleFieldCommit.conversionFactor}
                maxDecimals={6}
                min={0}
                sx={styles.factor}
                disabled={!line.is_proportional}
                ariaLabel={formatMessage(
                    MESSAGES.budgetingCostLineConversionFactor,
                )}
            />
            <Typography variant="caption" sx={styles.factorCaption}>
                {line.is_proportional
                    ? formatConversionDirection(
                          formatMessage,
                          line.unit_type_label,
                          line.conversion_factor,
                          line.invert_conversion_factor,
                          driver === 'impact',
                      )
                    : formatMessage(MESSAGES.fixedCost)}
            </Typography>

            <NumberInput
                value={line.buffer}
                onCommit={handleFieldCommit.buffer}
                maxDecimals={2}
                min={0}
                sx={styles.buffer}
                suffix="%"
                isNullable
                placeholder={String(defaultBufferPercent)}
                ariaLabel={formatMessage(MESSAGES.budgetingCostLineBuffer)}
            />

            <NumberInput
                value={line.coverage}
                onCommit={handleFieldCommit.coverage}
                maxDecimals={2}
                min={0}
                sx={styles.coverage}
                suffix={line.is_proportional ? '%' : undefined}
                max={line.is_proportional ? 100 : undefined}
                ariaLabel={formatMessage(
                    line.is_proportional
                        ? MESSAGES.coverageLabel
                        : MESSAGES.quantityLabel,
                )}
            />

            <Box sx={styles.actions}>
                <Tooltip title={formatMessage(MESSAGES.editCostItem)}>
                    <IconButton
                        size="small"
                        className="costItemAction"
                        sx={styles.edit}
                        onClick={handleEdit}
                        aria-label={formatMessage(MESSAGES.editCostItem)}
                    >
                        <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
                <Tooltip title={formatMessage(MESSAGES.deleteCostItem)}>
                    <IconButton
                        size="small"
                        className="costItemAction"
                        sx={styles.delete}
                        onClick={handleDelete}
                        aria-label={formatMessage(MESSAGES.deleteCostItem)}
                    >
                        <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            </Box>
        </Box>
    );
};

export const CostItemRow = memo(CostItemRowComponent);
