import React, { FC, useCallback } from 'react';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import Box from '@mui/material/Box/Box';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import {
    InterventionOption,
    InterventionOptionGroup,
    InterventionSelect,
} from '../../../components/InterventionSelect';
import { WidgetCard } from '../../../components/WidgetCard';
import { MESSAGES } from '../../messages';
import { useComparisonDataContext } from '../ComparisonDataContext';
import { InterventionPlanMap } from './maps/InterventionPlanMap';
import { ScenarioDots } from './ScenarioDots';

type Props = {
    selectedInterventionId: number;
    interventionGroups: InterventionOptionGroup[];
    scenarioIdsByInterventionId: Map<number, Set<number>>;
    onInterventionSelect: (value: number) => void;
};

const styles = {
    mapCardWrapper: {
        height: '50vh',
    },
    mapBody: {
        flex: 1,
        minHeight: 0,
        position: 'relative',
        padding: 0,
        height: '100%',
    },
} satisfies SxStyles;

export const InterventionMaps: FC<Props> = ({
    selectedInterventionId,
    interventionGroups,
    scenarioIdsByInterventionId,
    onInterventionSelect,
}) => {
    const { scenarios } = useComparisonDataContext();
    const { formatMessage } = useSafeIntl();

    const renderScenarioDots = useCallback(
        ({ id }: InterventionOption) => {
            const deployedScenarioIds = scenarioIdsByInterventionId.get(id);
            return (
                <ScenarioDots
                    scenarios={scenarios.map(
                        ({ id: scenarioId, label, color }) => ({
                            id: scenarioId,
                            label,
                            color: deployedScenarioIds?.has(scenarioId)
                                ? color
                                : undefined,
                        }),
                    )}
                />
            );
        },
        [scenarios, scenarioIdsByInterventionId],
    );

    return (
        <Box sx={styles.mapCardWrapper}>
            <WidgetCard
                title={formatMessage(MESSAGES.interventionPlanTitle)}
                icon={AccountTreeOutlinedIcon}
                actions={
                    <InterventionSelect
                        value={selectedInterventionId}
                        groups={interventionGroups}
                        disabled={!interventionGroups.length}
                        onChange={onInterventionSelect}
                        renderOptionTail={renderScenarioDots}
                    />
                }
                bodySx={{ flex: 1, minHeight: 0 }}
            >
                <Box sx={styles.mapBody}>
                    <Box display="flex" gap={2} height="100%">
                        {scenarios.map(scenario => (
                            <Box
                                key={`slot-${scenario.id}`}
                                flex={1}
                                minWidth={0}
                                sx={{
                                    transition:
                                        'flex 500ms ease, opacity 500ms ease',
                                }}
                            >
                                <InterventionPlanMap
                                    key={`map-${scenario.id}`}
                                    mapId={`intervention_plan_map_${scenario.id}`}
                                    scenarioId={scenario.id}
                                    selectedInterventionId={
                                        selectedInterventionId
                                    }
                                    titleDotColor={scenario.color}
                                    titleText={scenario.label}
                                    selectedColor={scenario.color}
                                />
                            </Box>
                        ))}
                    </Box>
                </Box>
            </WidgetCard>
        </Box>
    );
};
