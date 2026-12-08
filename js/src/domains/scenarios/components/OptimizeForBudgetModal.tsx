import React, { FC, useCallback, useMemo, useState } from 'react';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import CloseIcon from '@mui/icons-material/Close';
import Box from '@mui/material/Box/Box';
import Button from '@mui/material/Button/Button';
import Checkbox from '@mui/material/Checkbox/Checkbox';
import Dialog from '@mui/material/Dialog/Dialog';
import IconButton from '@mui/material/IconButton/IconButton';
import MenuItem from '@mui/material/MenuItem/MenuItem';
import Select, { SelectChangeEvent } from '@mui/material/Select/Select';
import Typography from '@mui/material/Typography/Typography';
import { makeFullModal, useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { NumberInput } from '../../../components/NumberInput';
import { useGetBudgetSettings } from '../../../hooks/useGetBudgetSettings';
import { ImpactMetricKey } from '../../compareCustomize/types';
import { useMetricConfig } from '../../compareCustomize/utils/metricConfig';
import { useGetGrants } from '../../costManagement/grants/hooks/useGetGrants';
import { useGetMetricCategories } from '../../dataLayers/hooks/useGetMetrics';
import { useGetImpactRefs } from '../../interventions/hooks/useGetImpactRefs';
import { useGetInterventionCategories } from '../../interventions/hooks/useGetInterventionCategories';
import { MESSAGES } from '../../messages';
import {
    OptimizeForBudgetObjective,
    OptimizerInterventionSetting,
    OptimizerRole,
    useOptimizeForBudget,
} from '../hooks/useOptimizeForBudget';
import { OptimizerInterventionSettings } from './OptimizerInterventionSettings';

const DEFAULT_OBJECTIVE: OptimizeForBudgetObjective = ImpactMetricKey.Cases;

const DEFAULT_SETTING: OptimizerInterventionSetting = {
    role: 'optimize',
    criteria: [],
    priorityOrder: 'high_first',
};

const OBJECTIVES: OptimizeForBudgetObjective[] = [
    ImpactMetricKey.Cases,
    ImpactMetricKey.SevereCases,
    ImpactMetricKey.UncomplicatedCases,
    ImpactMetricKey.DirectDeaths,
    ImpactMetricKey.PrevalenceRate,
];

const styles = {
    paper: {
        width: 760,
        maxWidth: 'calc(100% - 32px)',
        height: 'calc(100% - 64px)',
        maxHeight: 1104,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
    },
    header: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: 2,
        pt: 2.5,
        pr: 2,
        pb: 2,
        pl: 3,
        borderBottom: 1,
        borderColor: 'divider',
    },
    headerText: {
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
    },
    description: {
        color: 'text.secondary',
        lineHeight: 1.5,
    },
    closeButton: {
        width: 40,
        height: 40,
        color: 'text.secondary',
    },
    body: {
        flex: '1 1 auto',
        minHeight: 0,
        overflowY: 'auto',
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
    },
    section: {
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
    },
    goalFields: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: 2,
    },
    field: {
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
    },
    fieldLabel: {
        color: 'text.secondary',
    },
    select: {
        height: 40,
    },
    budgetInput: {
        height: 40,
        width: '100%',
        px: 1.75,
        typography: 'body2',
    },
    budgetHelp: {
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        color: 'text.secondary',
    },
    resetButton: {
        minWidth: 0,
        px: 0.5,
        py: 0,
        typography: 'caption',
        fontWeight: 'medium',
    },
    envelopes: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1.5,
        cursor: 'pointer',
    },
    envelopesCheckbox: {
        p: 0,
        mt: '1px',
    },
    envelopesText: {
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
    },
    secondary: {
        color: 'text.secondary',
    },
    footer: {
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        py: 1.5,
        pr: 2,
        pl: 3,
        borderTop: 1,
        borderColor: 'divider',
    },
    footerSummary: {
        flex: 1,
        minWidth: 0,
        color: 'text.secondary',
    },
} satisfies SxStyles;

type ActionProps = {
    onClick: () => void;
};

const OptimizeForBudgetAction: FC<ActionProps> = ({ onClick }) => {
    const { formatMessage } = useSafeIntl();
    return (
        <Button
            variant="outlined"
            size="small"
            onClick={onClick}
            startIcon={<AutoFixHighIcon />}
        >
            {formatMessage(MESSAGES.createByBudget)}
        </Button>
    );
};

type Props = {
    isOpen: boolean;
    closeDialog: () => void;
    onOptimized: (scenarioId: number) => void;
};

const OptimizeForBudgetDialog: FC<Props> = ({
    isOpen,
    closeDialog,
    onOptimized,
}) => {
    const { formatMessage } = useSafeIntl();
    const metricConfig = useMetricConfig();
    const { data: grants } = useGetGrants();
    const { data: budgetSettings } = useGetBudgetSettings();
    const { data: interventionCategories } = useGetInterventionCategories();
    const { data: impactRefs } = useGetImpactRefs();
    const { data: metricTypeCategories } = useGetMetricCategories('any');
    const { mutate: optimizeForBudget, isLoading } = useOptimizeForBudget();

    const [objective, setObjective] =
        useState<OptimizeForBudgetObjective>(DEFAULT_OBJECTIVE);
    const [editedBudget, setEditedBudget] = useState<number | null>();
    const [respectGrants, setRespectGrants] = useState<boolean>(true);
    const [interventionSettings, setInterventionSettings] = useState<
        Record<number, OptimizerInterventionSetting>
    >({});

    const grantTotal = useMemo(
        () =>
            grants?.reduce(
                (total, grant) => total + Number(grant.amount ?? 0),
                0,
            ),
        [grants],
    );
    const budget = editedBudget === undefined ? grantTotal : editedBudget;

    const optimizableCategories = useMemo(() => {
        const knownRefs = new Set(
            impactRefs?.refs.map(option => option.ref) ?? [],
        );
        return (interventionCategories ?? [])
            .map(category => ({
                ...category,
                interventions: category.interventions.filter(intervention =>
                    knownRefs.has((intervention.impact_ref ?? '').trim()),
                ),
            }))
            .filter(category => category.interventions.length);
    }, [interventionCategories, impactRefs]);

    const getSetting = useCallback(
        (interventionId: number) =>
            interventionSettings[interventionId] ?? DEFAULT_SETTING,
        [interventionSettings],
    );

    const roleCounts = useMemo(() => {
        const counts: Record<OptimizerRole, number> = {
            always: 0,
            optimize: 0,
            never: 0,
        };
        optimizableCategories.forEach(category =>
            category.interventions.forEach(intervention => {
                counts[getSetting(intervention.id).role] += 1;
            }),
        );
        return counts;
    }, [optimizableCategories, getSetting]);

    const handleSettingChange = useCallback(
        (interventionId: number, setting: OptimizerInterventionSetting) =>
            setInterventionSettings(settings => ({
                ...settings,
                [interventionId]: setting,
            })),
        [],
    );
    const handleObjectiveChange = useCallback(
        (event: SelectChangeEvent<OptimizeForBudgetObjective>) =>
            setObjective(event.target.value as OptimizeForBudgetObjective),
        [],
    );
    const resetBudget = useCallback(() => setEditedBudget(undefined), []);
    const toggleRespectGrants = useCallback(
        () => setRespectGrants(respect => !respect),
        [],
    );

    const handleClose = useCallback(() => {
        setObjective(DEFAULT_OBJECTIVE);
        setEditedBudget(undefined);
        setRespectGrants(true);
        setInterventionSettings({});
        closeDialog();
    }, [closeDialog]);

    const handleConfirm = useCallback(() => {
        if (!budget) {
            return;
        }
        optimizeForBudget(
            { budget, objective, respectGrants, interventionSettings },
            {
                onSuccess: result => {
                    handleClose();
                    onOptimized(result.id);
                },
            },
        );
    }, [
        budget,
        objective,
        respectGrants,
        interventionSettings,
        optimizeForBudget,
        handleClose,
        onOptimized,
    ]);

    const isBudgetEdited =
        editedBudget !== undefined && editedBudget !== grantTotal;

    return (
        <Dialog
            open={isOpen}
            onClose={isLoading ? undefined : handleClose}
            maxWidth={false}
            aria-labelledby="optimize-for-budget-title"
            data-test="optimize-for-budget-modal"
            PaperProps={{ sx: styles.paper }}
        >
            <Box sx={styles.header}>
                <Box sx={styles.headerText}>
                    <Typography
                        id="optimize-for-budget-title"
                        variant="h6"
                        component="h2"
                    >
                        {formatMessage(MESSAGES.createByBudget)}
                    </Typography>
                    <Typography variant="body2" sx={styles.description}>
                        {formatMessage(MESSAGES.optimizerDescription)}
                    </Typography>
                </Box>
                <IconButton
                    aria-label={formatMessage(MESSAGES.close)}
                    onClick={handleClose}
                    disabled={isLoading}
                    sx={styles.closeButton}
                >
                    <CloseIcon />
                </IconButton>
            </Box>

            <Box sx={styles.body}>
                <Box component="section" sx={styles.section}>
                    <Typography
                        variant="subtitle1"
                        component="h3"
                        fontWeight="medium"
                    >
                        {formatMessage(MESSAGES.optimizerGoal)}
                    </Typography>
                    <Box sx={styles.goalFields}>
                        <Box component="label" sx={styles.field}>
                            <Typography
                                variant="caption"
                                sx={styles.fieldLabel}
                            >
                                {formatMessage(MESSAGES.metricToReduce)}
                            </Typography>
                            <Select
                                size="small"
                                value={objective}
                                onChange={handleObjectiveChange}
                                disabled={isLoading}
                                sx={styles.select}
                            >
                                {OBJECTIVES.map(metric => (
                                    <MenuItem key={metric} value={metric}>
                                        {metricConfig[metric].label}
                                    </MenuItem>
                                ))}
                            </Select>
                        </Box>
                        <Box sx={styles.field}>
                            <Typography
                                variant="caption"
                                sx={styles.fieldLabel}
                            >
                                {formatMessage(MESSAGES.totalBudget)}
                            </Typography>
                            <NumberInput
                                value={budget ?? null}
                                onCommit={setEditedBudget}
                                commitOn="change"
                                isNullable
                                prefix={budgetSettings?.local_currency}
                                ariaLabel={formatMessage(MESSAGES.totalBudget)}
                                disabled={isLoading}
                                sx={styles.budgetInput}
                            />
                            <Typography
                                variant="caption"
                                component="span"
                                sx={styles.budgetHelp}
                            >
                                {formatMessage(MESSAGES.optimizeForBudgetHelp)}
                                {isBudgetEdited && (
                                    <Button
                                        size="small"
                                        onClick={resetBudget}
                                        disabled={isLoading}
                                        sx={styles.resetButton}
                                    >
                                        {formatMessage(MESSAGES.optimizerReset)}
                                    </Button>
                                )}
                            </Typography>
                        </Box>
                    </Box>
                    <Box component="label" sx={styles.envelopes}>
                        <Checkbox
                            size="small"
                            checked={respectGrants}
                            onChange={toggleRespectGrants}
                            disabled={isLoading}
                            sx={styles.envelopesCheckbox}
                        />
                        <Box sx={styles.envelopesText}>
                            <Typography variant="body2">
                                {formatMessage(MESSAGES.respectGrantEnvelopes)}
                            </Typography>
                            <Typography variant="caption" sx={styles.secondary}>
                                {formatMessage(MESSAGES.optimizerEnvelopesHelp)}
                            </Typography>
                        </Box>
                    </Box>
                </Box>

                <OptimizerInterventionSettings
                    interventionCategories={optimizableCategories}
                    metricTypeCategories={metricTypeCategories ?? []}
                    getSetting={getSetting}
                    onChange={handleSettingChange}
                    disabled={isLoading}
                />
            </Box>

            <Box sx={styles.footer}>
                <Typography variant="caption" sx={styles.footerSummary}>
                    {formatMessage(MESSAGES.optimizerFooterSummary, {
                        always: String(roleCounts.always),
                        optimize: String(roleCounts.optimize),
                        never: String(roleCounts.never),
                    })}
                </Typography>
                <Button onClick={handleClose} disabled={isLoading}>
                    {formatMessage(MESSAGES.cancel)}
                </Button>
                <Button
                    variant="contained"
                    onClick={handleConfirm}
                    disabled={!budget || budget <= 0 || isLoading}
                >
                    {formatMessage(
                        isLoading
                            ? MESSAGES.optimizingForBudget
                            : MESSAGES.createByBudget,
                    )}
                </Button>
            </Box>
        </Dialog>
    );
};

export const OptimizeForBudgetModal = makeFullModal(
    OptimizeForBudgetDialog,
    OptimizeForBudgetAction,
);
