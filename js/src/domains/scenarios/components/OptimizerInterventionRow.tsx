import React, { FC, MouseEvent, useCallback, useMemo, useState } from 'react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LayersIcon from '@mui/icons-material/Layers';
import Box from '@mui/material/Box/Box';
import IconButton from '@mui/material/IconButton/IconButton';
import MenuItem from '@mui/material/MenuItem/MenuItem';
import Select from '@mui/material/Select/Select';
import { SelectChangeEvent } from '@mui/material/Select/SelectInput';
import { alpha } from '@mui/material/styles';
import ToggleButton from '@mui/material/ToggleButton/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup/ToggleButtonGroup';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { LegendTypes } from '../../../constants/legend';
import { MetricType, MetricTypeCategory } from '../../dataLayers/types/metrics';
import { Intervention } from '../../interventions/types/intervention';
import { MESSAGES } from '../../messages';
import { AddItemButton } from '../../planning/components/scenarioRule/scenarioRuleForm/AddItemButton';
import { getOperatorSymbol } from '../../planning/components/scenarioRule/scenarioRuleForm/CriterionOperatorSelect';
import { getMetricTypeOptions } from '../../planning/components/scenarioRule/scenarioRuleForm/MatchingCriteriaForm';
import {
    getScaleLabel,
    MatchingCriterionForm,
} from '../../planning/components/scenarioRule/scenarioRuleForm/MatchingCriterionForm';
import { RuleItemCard } from '../../planning/components/scenarioRule/scenarioRuleForm/RuleItemCard';
import { compactInputStyles } from '../../planning/components/scenarioRule/scenarioRuleForm/styles';
import { defaultMatchingCriteria } from '../../planning/hooks/useScenarioRuleFormState';
import { MetricTypeCriterion } from '../../planning/types/scenarioRule';
import {
    OptimizerInterventionSetting,
    OptimizerPriorityOrder,
    OptimizerRole,
} from '../hooks/useOptimizeForBudget';

const ROLES: OptimizerRole[] = ['never', 'optimize', 'always'];

const ROLE_MESSAGES = {
    always: MESSAGES.optimizerRoleAlways,
    optimize: MESSAGES.optimizerRoleOptimize,
    never: MESSAGES.optimizerRoleNever,
};

const styles = {
    openWrapper: {
        borderRadius: 2,
        backgroundColor: 'grey.100',
    },
    row: {
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        minHeight: 60,
        py: 1.5,
        pr: 1.5,
        pl: 2,
        borderRadius: 2,
        cursor: 'pointer',
        '&:hover': {
            backgroundColor: theme => alpha(theme.palette.primary.main, 0.04),
        },
    },
    neverRow: {
        cursor: 'default',
    },
    labels: {
        flex: '1 1 auto',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
    },
    neverName: {
        color: 'text.secondary',
    },
    summary: {
        color: 'text.secondary',
    },
    chevronButton: {
        width: 36,
        height: 36,
        color: 'text.secondary',
    },
    chevron: {
        transition: theme =>
            theme.transitions.create('transform', { duration: 150 }),
    },
    openChevron: {
        transform: 'rotate(180deg)',
    },
    panel: {
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
        pt: 1,
        px: 2,
        pb: 2,
    },
    panelSection: {
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
    },
    panelHeading: {
        display: 'flex',
        alignItems: 'baseline',
        gap: 1,
    },
    hint: {
        color: 'text.secondary',
    },
    addButton: {
        alignSelf: 'flex-start',
    },
    orderSelect: {
        ...compactInputStyles,
        width: 168,
    },
} satisfies SxStyles;

type Props = {
    intervention: Intervention;
    setting: OptimizerInterventionSetting;
    metricTypeCategories: MetricTypeCategory[];
    disabled: boolean;
    onChange: (
        interventionId: number,
        setting: OptimizerInterventionSetting,
    ) => void;
};

const shortLayerName = (metricType?: MetricType) =>
    (metricType?.name ?? '').replace(/ \(.*\)$/, '');

const isOrdinal = (metricType?: MetricType) =>
    metricType?.legend_type === LegendTypes.ORDINAL;

const noErrors = () => [];

export const OptimizerInterventionRow: FC<Props> = ({
    intervention,
    setting,
    metricTypeCategories,
    disabled,
    onChange,
}) => {
    const { formatMessage } = useSafeIntl();
    const [isOpen, setIsOpen] = useState(false);

    const metricTypes = useMemo(
        () => metricTypeCategories.flatMap(category => category.items),
        [metricTypeCategories],
    );
    const getMetricType = useCallback(
        (metricTypeId?: number) =>
            metricTypes.find(metricType => metricType.id === metricTypeId),
        [metricTypes],
    );
    const priorityMetricType = getMetricType(setting.priorityMetricTypeId);

    const isNever = setting.role === 'never';
    const isOptimized = setting.role === 'optimize';
    const isPanelOpen = isOpen && !isNever;

    const conditionOptions = useMemo(
        () =>
            getMetricTypeOptions(
                metricTypeCategories,
                new Set(
                    setting.criteria.map(criterion => criterion.metric_type),
                ),
            ),
        [metricTypeCategories, setting.criteria],
    );
    const priorityLayerOptions = useMemo(
        () => getMetricTypeOptions(metricTypeCategories, new Set()),
        [metricTypeCategories],
    );

    const summary = useMemo(() => {
        if (isNever) {
            return formatMessage(MESSAGES.optimizerLeftOut);
        }
        const where = setting.criteria.length
            ? setting.criteria
                  .map(
                      criterion =>
                          `${shortLayerName(getMetricType(criterion.metric_type))} ${getOperatorSymbol(criterion.operator)} ${criterion.string_value || (criterion.value ?? '')}`,
                  )
                  .join(', ')
            : formatMessage(MESSAGES.optimizerEligibleEverywhere);
        return isOptimized && priorityMetricType
            ? `${where} · ${formatMessage(MESSAGES.optimizerPriorityBy, {
                  layer: priorityMetricType.name.toLowerCase(),
              })}`
            : where;
    }, [
        formatMessage,
        getMetricType,
        isNever,
        isOptimized,
        priorityMetricType,
        setting.criteria,
    ]);

    const update = useCallback(
        (changes: Partial<OptimizerInterventionSetting>) =>
            onChange(intervention.id, { ...setting, ...changes }),
        [intervention.id, onChange, setting],
    );

    const toggleOpen = useCallback(() => {
        if (!isNever) {
            setIsOpen(open => !open);
        }
    }, [isNever]);
    const handleToggleClick = useCallback(
        (event: MouseEvent) => {
            event.stopPropagation();
            toggleOpen();
        },
        [toggleOpen],
    );
    const stopPropagation = useCallback(
        (event: MouseEvent) => event.stopPropagation(),
        [],
    );
    const handleRoleChange = useCallback(
        (_event: MouseEvent<HTMLElement>, role: OptimizerRole | null) => {
            if (role) {
                update({ role });
            }
        },
        [update],
    );

    const addCriterion = useCallback(
        (metricTypeId: number) =>
            update({
                criteria: [
                    ...setting.criteria,
                    { ...defaultMatchingCriteria, metric_type: metricTypeId },
                ],
            }),
        [setting.criteria, update],
    );
    const updateCriterion = useCallback(
        (index: number, changes: Partial<MetricTypeCriterion>) =>
            update({
                criteria: setting.criteria.map((criterion, criterionIndex) =>
                    criterionIndex === index
                        ? { ...criterion, ...changes }
                        : criterion,
                ),
            }),
        [setting.criteria, update],
    );
    const removeCriterion = useCallback(
        (index: number) =>
            update({
                criteria: setting.criteria.filter(
                    (_criterion, criterionIndex) => criterionIndex !== index,
                ),
            }),
        [setting.criteria, update],
    );

    const addPriorityLayer = useCallback(
        (metricTypeId: number) =>
            update({
                priorityMetricTypeId: metricTypeId,
                priorityOrder: 'high_first',
            }),
        [update],
    );
    const removePriorityLayer = useCallback(
        () => update({ priorityMetricTypeId: undefined }),
        [update],
    );
    const handlePriorityOrderChange = useCallback(
        (event: SelectChangeEvent<OptimizerPriorityOrder>) =>
            update({
                priorityOrder: event.target.value as OptimizerPriorityOrder,
            }),
        [update],
    );

    const interventionName = intervention.short_name || intervention.name;
    const toggleLabel = formatMessage(
        isPanelOpen
            ? MESSAGES.optimizerHideConditions
            : MESSAGES.optimizerShowConditions,
        { intervention: interventionName },
    );

    return (
        <Box sx={isPanelOpen ? styles.openWrapper : undefined}>
            <Box
                sx={[styles.row, isNever && styles.neverRow]}
                onClick={toggleOpen}
            >
                <Box sx={styles.labels}>
                    <Typography
                        variant="body2"
                        fontWeight="medium"
                        sx={isNever ? styles.neverName : undefined}
                    >
                        {interventionName}
                    </Typography>
                    <Typography variant="caption" noWrap sx={styles.summary}>
                        {summary}
                    </Typography>
                </Box>
                <ToggleButtonGroup
                    value={setting.role}
                    exclusive
                    size="small"
                    onChange={handleRoleChange}
                    onClick={stopPropagation}
                    disabled={disabled}
                >
                    {ROLES.map(role => (
                        <ToggleButton key={role} value={role}>
                            {formatMessage(ROLE_MESSAGES[role])}
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>
                <IconButton
                    aria-label={toggleLabel}
                    aria-expanded={isPanelOpen}
                    title={toggleLabel}
                    disabled={isNever}
                    onClick={handleToggleClick}
                    sx={styles.chevronButton}
                >
                    <ExpandMoreIcon
                        sx={[styles.chevron, isPanelOpen && styles.openChevron]}
                    />
                </IconButton>
            </Box>

            {isPanelOpen && (
                <Box sx={styles.panel}>
                    <Box sx={styles.panelSection}>
                        <Box sx={styles.panelHeading}>
                            <Typography variant="body2" fontWeight="medium">
                                {formatMessage(MESSAGES.optimizerEligibleWhere)}
                            </Typography>
                            <Typography variant="caption" sx={styles.hint}>
                                {formatMessage(
                                    setting.criteria.length
                                        ? MESSAGES.optimizerEligibleWhereHint
                                        : MESSAGES.optimizerNoConditionsHint,
                                )}
                            </Typography>
                        </Box>
                        {setting.criteria.map((criterion, index) => {
                            const metricType = getMetricType(
                                criterion.metric_type,
                            );
                            return (
                                <MatchingCriterionForm
                                    key={criterion.metric_type}
                                    metricTypeCriterion={criterion}
                                    metricType={metricType}
                                    onUpdateField={(field, value) =>
                                        updateCriterion(index, {
                                            [field]: value,
                                        })
                                    }
                                    onRemove={() => removeCriterion(index)}
                                    getErrors={noErrors}
                                />
                            );
                        })}
                        <Box sx={styles.addButton}>
                            <AddItemButton
                                label={MESSAGES.optimizerAddCondition}
                                options={conditionOptions}
                                onClick={addCriterion}
                                hasItems
                            />
                        </Box>
                    </Box>

                    {isOptimized && (
                        <Box sx={styles.panelSection}>
                            <Box sx={styles.panelHeading}>
                                <Typography variant="body2" fontWeight="medium">
                                    {formatMessage(MESSAGES.optimizerPriority)}
                                </Typography>
                                <Typography variant="caption" sx={styles.hint}>
                                    {formatMessage(
                                        priorityMetricType
                                            ? MESSAGES.optimizerPriorityHint
                                            : MESSAGES.optimizerNoPriorityHint,
                                    )}
                                </Typography>
                            </Box>
                            {priorityMetricType ? (
                                <RuleItemCard
                                    Icon={LayersIcon}
                                    title={priorityMetricType.name}
                                    caption={getScaleLabel(priorityMetricType)}
                                    onRemove={removePriorityLayer}
                                >
                                    <Select
                                        size="small"
                                        value={setting.priorityOrder}
                                        onChange={handlePriorityOrderChange}
                                        inputProps={{
                                            'aria-label': formatMessage(
                                                MESSAGES.optimizerOrder,
                                            ),
                                        }}
                                        sx={styles.orderSelect}
                                    >
                                        {priorityOrderOptions(
                                            priorityMetricType,
                                            formatMessage,
                                        ).map(option => (
                                            <MenuItem
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </RuleItemCard>
                            ) : (
                                <Box sx={styles.addButton}>
                                    <AddItemButton
                                        label={
                                            MESSAGES.optimizerAddPriorityLayer
                                        }
                                        options={priorityLayerOptions}
                                        onClick={addPriorityLayer}
                                        hasItems
                                    />
                                </Box>
                            )}
                        </Box>
                    )}
                </Box>
            )}
        </Box>
    );
};

const priorityOrderOptions = (
    metricType: MetricType,
    formatMessage: ReturnType<typeof useSafeIntl>['formatMessage'],
): { value: OptimizerPriorityOrder; label: string }[] => {
    const domain = (metricType.legend_config?.domain ?? []).map(String);
    const isOrdinalScale = isOrdinal(metricType) && domain.length > 0;
    return [
        {
            value: 'high_first',
            label: isOrdinalScale
                ? formatMessage(MESSAGES.optimizerValueFirst, {
                      value: domain[domain.length - 1],
                  })
                : formatMessage(MESSAGES.optimizerHighestFirst),
        },
        {
            value: 'low_first',
            label: isOrdinalScale
                ? formatMessage(MESSAGES.optimizerValueFirst, {
                      value: domain[0],
                  })
                : formatMessage(MESSAGES.optimizerLowestFirst),
        },
    ];
};
