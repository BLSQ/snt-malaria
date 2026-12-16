import React, { FC } from 'react';
import Box from '@mui/material/Box/Box';
import type { SvgIconProps } from '@mui/material/SvgIcon/SvgIcon';
import { SxStyles } from 'Iaso/types/general';
import { WarningIndicatorIcon } from './WarningIndicatorIcon';

const styles = {
    label: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
    },
    icon: { fontSize: 18 },
} satisfies SxStyles;

type Props = {
    icon: FC<SvgIconProps>;
    label: string;
    hasWarning?: boolean;
};

export const ToggleButtonLabel: FC<Props> = ({
    icon: Icon,
    label,
    hasWarning = false,
}) => (
    <Box component="span" sx={styles.label}>
        <Icon sx={styles.icon} />
        {label}
        {hasWarning && <WarningIndicatorIcon />}
    </Box>
);
