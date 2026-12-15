import React, { forwardRef } from 'react';
import WarningRoundedIcon from '@mui/icons-material/WarningRounded';
import { SxStyles } from 'Iaso/types/general';

const styles = {
    icon: { flex: '0 0 auto', color: 'warning.main' },
} satisfies SxStyles;

type Props = {
    size?: number;
};

export const WarningIndicatorIcon = forwardRef<SVGSVGElement, Props>(
    ({ size = 16, ...props }, ref) => (
        <WarningRoundedIcon
            ref={ref}
            sx={[styles.icon, { fontSize: size }]}
            {...props}
        />
    ),
);

WarningIndicatorIcon.displayName = 'WarningIndicatorIcon';
