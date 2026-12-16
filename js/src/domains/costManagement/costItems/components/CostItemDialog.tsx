import React, { FC, useCallback, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert/Alert';
import Box from '@mui/material/Box/Box';
import ToggleButton from '@mui/material/ToggleButton/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup/ToggleButtonGroup';
import Typography from '@mui/material/Typography/Typography';
import { ConfirmCancelModal, useSafeIntl } from 'bluesquare-components';
import InputComponent from 'Iaso/components/forms/InputComponent';
import { SxStyles } from 'Iaso/types/general';
import { useInterventionContext } from '../../../interventions/contexts/InterventionContext';
import { useImpactCostDriverOptions } from '../../../interventions/hooks/useImpactCostDriver';
import { InterventionCostBreakdownLinePayload } from '../../../interventions/types';
import {
    COST_DRIVER_ICONS,
    CostDriver,
    formatConversionDirection,
    getCostDriver,
    getDefaultCoverage,
} from '../../../interventions/utils/costBreakdownLine';
import { MESSAGES } from '../../../messages';
import { CostItemGroup } from '../types';

type Props = {
    group: CostItemGroup;
    initialLine: InterventionCostBreakdownLinePayload;
    onSave: (line: InterventionCostBreakdownLinePayload) => Promise<void>;
    onClose: () => void;
};

const {
    population: PopulationIcon,
    impact: ImpactIcon,
    fixed: FixedIcon,
} = COST_DRIVER_ICONS;

const PERCENT_INPUT_OPTIONS = { decimalScale: 2, min: 0, suffix: '%' };
const COVERAGE_INPUT_OPTIONS = { ...PERCENT_INPUT_OPTIONS, max: 100 };
const QUANTITY_INPUT_OPTIONS = { decimalScale: 2, min: 0 };

const styles = {
    subtitle: { color: 'text.secondary', mb: 2 },
    fields: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 2,
        alignItems: 'start',
    },
    section: { mt: 2.5 },
    driverLabel: { display: 'block', color: 'text.secondary', mb: 0.75 },
    driverToggle: { height: 40, width: '100%' },
    driverButton: { flex: 1, gap: 1, textTransform: 'none' },
    impactHelper: { display: 'block', color: 'text.secondary', mt: 0.75 },
    conversionFields: {
        display: 'grid',
        gridTemplateColumns: '1fr 120px 1fr',
        gap: 2,
        alignItems: 'start',
        mt: 2.5,
    },
    fixedUnitFields: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 2,
        mt: 2.5,
    },
    values: {
        display: 'grid',
        gridAutoFlow: 'column',
        gridAutoColumns: '1fr',
        gap: 2,
        mt: 2,
    },
    note: { color: 'text.secondary', mt: 2 },
    basisResetWarning: { mt: 2 },
} satisfies SxStyles;

const hasDriverValue = (
    line: InterventionCostBreakdownLinePayload,
    driver: CostDriver,
) => {
    if (driver === 'population') {
        return line.population_layer !== null;
    }
    if (driver === 'impact') {
        return line.impact_metric !== null && line.impact_age_group !== null;
    }
    return true;
};

const isValidLine = (
    line: InterventionCostBreakdownLinePayload,
    driver: CostDriver,
) => {
    const coverage = Number(line.coverage);
    return (
        line.name.trim() !== '' &&
        Boolean(line.unit_type) &&
        line.unit_cost !== undefined &&
        line.unit_cost !== null &&
        coverage >= 0 &&
        (driver === 'fixed' || coverage <= 100) &&
        hasDriverValue(line, driver)
    );
};

const toDriverPayload = (
    line: InterventionCostBreakdownLinePayload,
    driver: CostDriver,
): InterventionCostBreakdownLinePayload => ({
    ...line,
    is_proportional: driver !== 'fixed',
    population_layer: driver === 'population' ? line.population_layer : null,
    impact_metric: driver === 'impact' ? line.impact_metric : null,
    impact_age_group: driver === 'impact' ? line.impact_age_group : null,
});

export const CostItemDialog: FC<Props> = ({
    group,
    initialLine,
    onSave,
    onClose,
}) => {
    const { formatMessage } = useSafeIntl();
    const {
        costCategoryOptions,
        costUnitTypeOptions,
        populationOptions,
        currency,
        defaultBufferPercent,
    } = useInterventionContext();
    const { isImpactAvailable, impactMetricOptions, ageGroupOptions } =
        useImpactCostDriverOptions();
    const [line, setLine] = useState(initialLine);
    const initialDriver = getCostDriver(initialLine);
    const [driver, setDriver] = useState<CostDriver>(initialDriver);
    const [isSaving, setIsSaving] = useState(false);

    const isNew = initialLine.id === undefined;
    const isProportional = driver !== 'fixed';
    const isImpactDriven = driver === 'impact';
    const isBasisChanged =
        !isNew && isProportional !== initialLine.is_proportional;

    const updateField = useCallback(
        (field: string, value: unknown) =>
            setLine(previous => ({ ...previous, [field]: value })),
        [],
    );

    const handleDriverChange = useCallback(
        (_event: React.MouseEvent, newDriver: CostDriver | null) => {
            if (newDriver === null) {
                return;
            }
            const isNewDriverProportional = newDriver !== 'fixed';
            setDriver(newDriver);
            setLine(previous => ({
                ...previous,
                impact_age_group:
                    newDriver === 'impact'
                        ? (previous.impact_age_group ??
                          ageGroupOptions[0]?.value ??
                          null)
                        : previous.impact_age_group,
                coverage:
                    isNewDriverProportional === isProportional
                        ? previous.coverage
                        : getDefaultCoverage(isNewDriverProportional),
            }));
        },
        [ageGroupOptions, isProportional],
    );

    // A cleared field must be sent as null, not omitted, to fall back to the default buffer.
    const handleBufferChange = useCallback(
        (field: string, value?: number | null) =>
            updateField(field, value ?? null),
        [updateField],
    );

    const handleDirectionChange = useCallback(
        (_key: string, value: string) =>
            updateField('invert_conversion_factor', value === 'inverse'),
        [updateField],
    );

    const unitLabel =
        costUnitTypeOptions.find(
            option => String(option.value) === String(line.unit_type),
        )?.label ?? formatMessage(MESSAGES.unit);

    const directionOptions = useMemo(
        () =>
            [false, true].map(isInverted => ({
                value: isInverted ? 'inverse' : 'direct',
                label: formatConversionDirection(
                    formatMessage,
                    unitLabel,
                    line.conversion_factor,
                    isInverted,
                    isImpactDriven,
                ),
            })),
        [formatMessage, unitLabel, line.conversion_factor, isImpactDriven],
    );

    const handleConfirm = useCallback(async () => {
        setIsSaving(true);
        try {
            await onSave(
                toDriverPayload({ ...line, name: line.name.trim() }, driver),
            );
            onClose();
        } catch {
            setIsSaving(false);
        }
    }, [line, driver, onSave, onClose]);

    const unitField = (
        <InputComponent
            type="select"
            keyValue="unit_type"
            value={line.unit_type}
            onChange={updateField}
            options={costUnitTypeOptions}
            label={MESSAGES.unit}
            required
            clearable={false}
            withMarginTop={false}
        />
    );

    return (
        <ConfirmCancelModal
            open
            maxWidth="sm"
            id="cost-item-dialog"
            dataTestId="cost-item-dialog"
            titleMessage={
                isNew
                    ? MESSAGES.addInterventionCostBreakdownLine
                    : MESSAGES.editCostItem
            }
            onClose={onClose}
            closeDialog={onClose}
            onConfirm={handleConfirm}
            onCancel={onClose}
            confirmMessage={MESSAGES.save}
            cancelMessage={MESSAGES.cancel}
            allowConfirm={isValidLine(line, driver) && !isSaving}
            closeOnConfirm={false}
        >
            <Typography variant="body2" sx={styles.subtitle}>
                {group.intervention.name}, {group.interventionCategory.name}
            </Typography>
            <Box sx={styles.fields}>
                <InputComponent
                    type="text"
                    keyValue="name"
                    value={line.name}
                    onChange={updateField}
                    label={MESSAGES.detailedCostLabel}
                    required
                    withMarginTop={false}
                />
                <InputComponent
                    type="select"
                    keyValue="category"
                    value={line.category}
                    onChange={updateField}
                    options={costCategoryOptions}
                    label={MESSAGES.detailedCostCategoryLabel}
                    clearable={false}
                    withMarginTop={false}
                />
            </Box>

            <Box sx={styles.section}>
                <Typography variant="caption" sx={styles.driverLabel}>
                    {formatMessage(MESSAGES.costDriverLabel)}
                </Typography>
                <ToggleButtonGroup
                    exclusive
                    size="small"
                    color="primary"
                    value={driver}
                    onChange={handleDriverChange}
                    sx={styles.driverToggle}
                    aria-label={formatMessage(MESSAGES.costDriverLabel)}
                >
                    <ToggleButton value="population" sx={styles.driverButton}>
                        <PopulationIcon fontSize="small" />
                        {formatMessage(MESSAGES.fromPopulation)}
                    </ToggleButton>
                    {(isImpactAvailable || initialDriver === 'impact') && (
                        <ToggleButton value="impact" sx={styles.driverButton}>
                            <ImpactIcon fontSize="small" />
                            {formatMessage(MESSAGES.fromImpact)}
                        </ToggleButton>
                    )}
                    <ToggleButton value="fixed" sx={styles.driverButton}>
                        <FixedIcon fontSize="small" />
                        {formatMessage(MESSAGES.fixedCount)}
                    </ToggleButton>
                </ToggleButtonGroup>
            </Box>

            {driver === 'population' && (
                <Box sx={styles.section}>
                    <InputComponent
                        type="select"
                        keyValue="population_layer"
                        value={line.population_layer ?? ''}
                        onChange={updateField}
                        options={populationOptions}
                        label={MESSAGES.targetPopulationLabel}
                        required
                        withMarginTop={false}
                    />
                </Box>
            )}
            {isImpactDriven && (
                <Box sx={styles.section}>
                    <Box sx={styles.fields}>
                        <InputComponent
                            type="select"
                            keyValue="impact_metric"
                            value={line.impact_metric ?? ''}
                            onChange={updateField}
                            options={impactMetricOptions}
                            label={MESSAGES.impactMetricLabel}
                            required
                            clearable={false}
                            withMarginTop={false}
                        />
                        <InputComponent
                            type="select"
                            keyValue="impact_age_group"
                            value={line.impact_age_group ?? ''}
                            onChange={updateField}
                            options={ageGroupOptions}
                            label={MESSAGES.ageGroupLabel}
                            required
                            clearable={false}
                            withMarginTop={false}
                        />
                    </Box>
                    <Typography variant="caption" sx={styles.impactHelper}>
                        {formatMessage(MESSAGES.impactDriverHelper)}
                    </Typography>
                </Box>
            )}
            {isProportional ? (
                <Box sx={styles.conversionFields}>
                    {unitField}
                    <InputComponent
                        type="number"
                        keyValue="conversion_factor"
                        value={line.conversion_factor}
                        onChange={updateField}
                        label={MESSAGES.budgetingCostLineConversionFactor}
                        withMarginTop={false}
                        numberInputOptions={{ decimalScale: 6 }}
                    />
                    <InputComponent
                        type="select"
                        keyValue="invert_conversion_factor"
                        value={
                            line.invert_conversion_factor ? 'inverse' : 'direct'
                        }
                        onChange={handleDirectionChange}
                        options={directionOptions}
                        label={MESSAGES.costLineDirectionLabel}
                        clearable={false}
                        withMarginTop={false}
                    />
                </Box>
            ) : (
                <Box sx={styles.fixedUnitFields}>{unitField}</Box>
            )}

            <Box mt={3}>
                <Typography variant="body1" fontWeight="medium">
                    {formatMessage(MESSAGES.costItemValues)}
                </Typography>
                <Box sx={styles.values}>
                    <InputComponent
                        type="number"
                        keyValue="unit_cost"
                        value={line.unit_cost}
                        onChange={updateField}
                        label={MESSAGES.budgetingCostLineUnitCost}
                        required
                        withMarginTop={false}
                        numberInputOptions={{ decimalScale: 2, currency }}
                    />
                    <InputComponent
                        type="number"
                        keyValue="buffer"
                        value={line.buffer ?? undefined}
                        onChange={handleBufferChange}
                        label={MESSAGES.budgetingCostLineBuffer}
                        placeholder={`${defaultBufferPercent}%`}
                        withMarginTop={false}
                        numberInputOptions={PERCENT_INPUT_OPTIONS}
                    />
                    <InputComponent
                        type="number"
                        keyValue="coverage"
                        value={line.coverage}
                        onChange={updateField}
                        label={
                            isProportional
                                ? MESSAGES.coverageLabel
                                : MESSAGES.quantityLabel
                        }
                        withMarginTop={false}
                        numberInputOptions={
                            isProportional
                                ? COVERAGE_INPUT_OPTIONS
                                : QUANTITY_INPUT_OPTIONS
                        }
                    />
                </Box>
            </Box>

            {!isProportional && (
                <Typography variant="body2" sx={styles.note}>
                    {formatMessage(MESSAGES.fixedCountNote)}
                </Typography>
            )}
            {isBasisChanged && (
                <Alert severity="warning" sx={styles.basisResetWarning}>
                    {formatMessage(MESSAGES.costItemBasisResetWarning)}
                </Alert>
            )}
        </ConfirmCancelModal>
    );
};
