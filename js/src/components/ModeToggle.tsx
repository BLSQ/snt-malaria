import React, { FC, useCallback } from 'react';
import Box from '@mui/material/Box/Box';
import type { SvgIconProps } from '@mui/material/SvgIcon/SvgIcon';
import ToggleButton from '@mui/material/ToggleButton/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup/ToggleButtonGroup';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import type { IntlMessage } from 'bluesquare-components/dist/types/types/types';
import { SxStyles } from 'Iaso/types/general';
import { ToggleButtonLabel } from './ToggleButtonLabel';

export type ModeToggleOption<T extends string> = {
    value: T;
    icon: FC<SvgIconProps>;
    label: IntlMessage;
};

type Props<T extends string> = {
    label: IntlMessage;
    value: T;
    options: ModeToggleOption<T>[];
    onChange: (value: T) => void;
};

const styles = {
    label: {
        color: 'text.primary',
        mb: 1,
    },
    toggleButton: { flex: 1 },
} satisfies SxStyles;

export const ModeToggle = <T extends string>({
    label,
    value,
    options,
    onChange,
}: Props<T>) => {
    const { formatMessage } = useSafeIntl();
    const handleChange = useCallback(
        (_event: React.MouseEvent<HTMLElement>, nextValue: T | null) => {
            if (nextValue) onChange(nextValue);
        },
        [onChange],
    );

    return (
        <Box>
            <Typography variant="caption" sx={styles.label}>
                {formatMessage(label)}
            </Typography>
            <ToggleButtonGroup
                value={value}
                exclusive
                fullWidth
                size="small"
                onChange={handleChange}
            >
                {options.map(option => (
                    <ToggleButton
                        key={option.value}
                        value={option.value}
                        sx={styles.toggleButton}
                    >
                        <ToggleButtonLabel
                            icon={option.icon}
                            label={formatMessage(option.label)}
                        />
                    </ToggleButton>
                ))}
            </ToggleButtonGroup>
        </Box>
    );
};
