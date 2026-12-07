import React, { FC, useCallback } from 'react';
import NumbersOutlinedIcon from '@mui/icons-material/NumbersOutlined';
import PercentOutlinedIcon from '@mui/icons-material/PercentOutlined';
import Box from '@mui/material/Box/Box';
import ToggleButton from '@mui/material/ToggleButton/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup/ToggleButtonGroup';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { ToggleButtonLabel } from '../../../components/ToggleButtonLabel';
import { MESSAGES } from '../../messages';
import { DeltaMode } from '../types';

type Props = {
    deltaMode: DeltaMode;
    onDeltaModeChange: (mode: DeltaMode) => void;
};

const styles = {
    label: {
        color: 'text.primary',
        mb: 1,
    },
    toggleButton: { flex: 1 },
} satisfies SxStyles;

export const DeltaModeSelection: FC<Props> = ({
    deltaMode,
    onDeltaModeChange,
}) => {
    const { formatMessage } = useSafeIntl();

    const handleChange = useCallback(
        (_event: React.MouseEvent<HTMLElement>, nextMode: DeltaMode | null) => {
            if (nextMode) onDeltaModeChange(nextMode);
        },
        [onDeltaModeChange],
    );

    return (
        <Box>
            <Typography variant="caption" sx={styles.label}>
                {formatMessage(MESSAGES.deltaModeLabel)}
            </Typography>
            <ToggleButtonGroup
                value={deltaMode}
                exclusive
                fullWidth
                size="small"
                onChange={handleChange}
            >
                <ToggleButton value="relative" sx={styles.toggleButton}>
                    <ToggleButtonLabel
                        icon={PercentOutlinedIcon}
                        label={formatMessage(MESSAGES.deltaModeRelative)}
                    />
                </ToggleButton>
                <ToggleButton value="absolute" sx={styles.toggleButton}>
                    <ToggleButtonLabel
                        icon={NumbersOutlinedIcon}
                        label={formatMessage(MESSAGES.deltaModeAbsolute)}
                    />
                </ToggleButton>
            </ToggleButtonGroup>
        </Box>
    );
};
