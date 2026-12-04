import React, { FC } from 'react';
import Box from '@mui/material/Box/Box';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { ColorDot } from '../../../components/ColorDot';
import { MESSAGES } from '../../messages';
import { ScenarioDisplay } from '../types';

const DOT_SIZE = 10;

const styles = {
    dots: {
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        flexShrink: 0,
    },
} satisfies SxStyles;

type Props = {
    scenarios: ScenarioDisplay[];
    deployedScenarioIds: Set<number>;
};

export const ScenarioDots: FC<Props> = ({ scenarios, deployedScenarioIds }) => {
    const { formatMessage } = useSafeIntl();
    const deployedScenarioLabels = scenarios
        .filter(scenario => deployedScenarioIds.has(scenario.id))
        .map(scenario => scenario.label)
        .join(', ');

    return (
        <Box
            component="span"
            role="img"
            aria-label={formatMessage(
                MESSAGES.interventionPlanDeployedInScenarios,
                { scenarios: deployedScenarioLabels },
            )}
            sx={styles.dots}
        >
            {scenarios.map(scenario => (
                <ColorDot
                    key={scenario.id}
                    size={DOT_SIZE}
                    color={
                        deployedScenarioIds.has(scenario.id)
                            ? scenario.color
                            : undefined
                    }
                />
            ))}
        </Box>
    );
};
