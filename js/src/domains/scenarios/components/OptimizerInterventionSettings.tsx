import React, { FC } from 'react';
import Box from '@mui/material/Box/Box';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { FormattedMessage } from 'react-intl';
import { SxStyles } from 'Iaso/types/general';
import { MetricTypeCategory } from '../../dataLayers/types/metrics';
import { InterventionCategory } from '../../interventions/types/interventionCategories';
import { MESSAGES } from '../../messages';
import { OptimizerInterventionSetting } from '../hooks/useOptimizeForBudget';
import { OptimizerInterventionRow } from './OptimizerInterventionRow';

const styles = {
    section: {
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
    },
    intro: {
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
    },
    help: {
        color: 'text.secondary',
        lineHeight: 1.5,
    },
    roleName: {
        fontWeight: 'medium',
        color: 'text.primary',
    },
    category: {
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
        mt: 1,
    },
    categoryHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        pt: 0,
        pr: 0.5,
        pb: 0.75,
        pl: 2,
    },
    categoryName: {
        fontWeight: 'medium',
        lineHeight: 1.5,
        whiteSpace: 'nowrap',
    },
    categoryRule: {
        flex: '1 1 auto',
        height: '1px',
        backgroundColor: 'divider',
    },
    categoryUsage: {
        color: 'text.secondary',
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'tabular-nums',
    },
} satisfies SxStyles;

type Props = {
    interventionCategories: InterventionCategory[];
    metricTypeCategories: MetricTypeCategory[];
    getSetting: (interventionId: number) => OptimizerInterventionSetting;
    onChange: (
        interventionId: number,
        setting: OptimizerInterventionSetting,
    ) => void;
    disabled: boolean;
};

export const OptimizerInterventionSettings: FC<Props> = ({
    interventionCategories,
    metricTypeCategories,
    getSetting,
    onChange,
    disabled,
}) => {
    const { formatMessage } = useSafeIntl();
    const roleName = (message: typeof MESSAGES.optimizerRoleAlways) => (
        <Box component="b" sx={styles.roleName}>
            {formatMessage(message)}
        </Box>
    );
    return (
        <Box component="section" sx={styles.section}>
            <Box sx={styles.intro}>
                <Typography
                    variant="subtitle1"
                    component="h3"
                    fontWeight="medium"
                >
                    {formatMessage(MESSAGES.interventionTitle)}
                </Typography>
                <Typography variant="caption" component="p" sx={styles.help}>
                    <FormattedMessage
                        {...MESSAGES.optimizerInterventionsHelp}
                        values={{
                            always: roleName(MESSAGES.optimizerRoleAlways),
                            optimize: roleName(MESSAGES.optimizerRoleOptimize),
                            never: roleName(MESSAGES.optimizerRoleNever),
                        }}
                    />{' '}
                    {formatMessage(
                        MESSAGES.optimizerInterventionsConditionsHelp,
                    )}
                </Typography>
            </Box>
            {interventionCategories.map(category => (
                <Box key={category.id} sx={styles.category}>
                    <Box sx={styles.categoryHeader}>
                        <Typography
                            variant="body1"
                            component="h4"
                            sx={styles.categoryName}
                        >
                            {category.name}
                        </Typography>
                        <Box component="span" sx={styles.categoryRule} />
                        <Typography variant="caption" sx={styles.categoryUsage}>
                            {formatMessage(MESSAGES.optimizerCategoryUsage, {
                                used: String(
                                    category.interventions.filter(
                                        intervention =>
                                            getSetting(intervention.id).role !==
                                            'never',
                                    ).length,
                                ),
                                total: String(category.interventions.length),
                            })}
                        </Typography>
                    </Box>
                    {category.interventions.map(intervention => (
                        <OptimizerInterventionRow
                            key={intervention.id}
                            intervention={intervention}
                            setting={getSetting(intervention.id)}
                            metricTypeCategories={metricTypeCategories}
                            disabled={disabled}
                            onChange={onChange}
                        />
                    ))}
                </Box>
            ))}
        </Box>
    );
};
