import React, { FC } from 'react';
import Box from '@mui/material/Box/Box';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { ColorDot } from '../../../components/ColorDot';
import { MESSAGES } from '../../messages';

const DOT_SIZE = 10;

const styles = {
    dots: {
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        flexShrink: 0,
    },
} satisfies SxStyles;

export type ScenarioDot = {
    id: number;
    label: string;
    /** Without a colour the dot is an empty ring. */
    color?: string;
};

type Props = {
    scenarios: ScenarioDot[];
};

export const ScenarioDots: FC<Props> = ({ scenarios }) => {
    const { formatMessage } = useSafeIntl();
    const colouredScenarioLabels = scenarios
        .filter(scenario => scenario.color)
        .map(scenario => scenario.label)
        .join(', ');

    return (
        <Box
            component="span"
            role="img"
            aria-label={formatMessage(
                MESSAGES.interventionPlanDeployedInScenarios,
                { scenarios: colouredScenarioLabels },
            )}
            sx={styles.dots}
        >
            {scenarios.map(scenario => (
                <ColorDot
                    key={scenario.id}
                    size={DOT_SIZE}
                    color={scenario.color}
                />
            ))}
        </Box>
    );
};
