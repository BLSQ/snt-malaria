import React, { FC } from 'react';
import Box from '@mui/material/Box/Box';
import { SxStyles } from 'Iaso/types/general';

const styles = {
    dot: {
        flex: '0 0 auto',
        borderRadius: '50%',
        boxSizing: 'border-box',
    },
    emptyDot: {
        border: 1,
        borderColor: 'action.disabled',
    },
} satisfies SxStyles;

type Props = {
    /** Without a colour the dot is an empty ring. */
    color?: string;
    size?: number;
};

export const ColorDot: FC<Props> = ({ color, size = 8 }) => (
    <Box
        component="span"
        sx={[
            styles.dot,
            { width: size, height: size },
            color ? { backgroundColor: color } : styles.emptyDot,
        ]}
    />
);
