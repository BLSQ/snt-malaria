import React, { FC } from 'react';
import Box from '@mui/material/Box/Box';
import { green, red } from '@mui/material/colors';
import { SxStyles } from 'Iaso/types/general';
import { formatSignedPercentValue } from '../../planning/libs/cost-utils';
import { DeltaMode } from '../types';
import { getChange } from '../utils/impactCalculations';

export type DeltaChipProps = {
    label: string;
    variant: 'green' | 'red';
};

export type DeltaChipOptions = {
    deltaMode: DeltaMode;
    /** Defaults to a signed whole percentage, e.g. "+12%". */
    formatDelta?: (delta: number) => string;
    /**
     * Controls the chip colour polarity:
     *
     * - `true`  — a positive delta is green (good). Use when higher is better
     *
     * - `false` — a positive delta is red (bad). Use when lower is better
     */
    positiveIsGreen: boolean;
};

/**
 * Builds `DeltaChipProps` comparing `value` to `baseline`.
 * Returns `undefined` when either input is missing, the delta is zero,
 * or a relative delta would divide by zero.
 */
export const getDeltaChip = (
    value: number | undefined,
    baseline: number | undefined,
    {
        deltaMode,
        positiveIsGreen,
        formatDelta = formatSignedPercentValue,
    }: DeltaChipOptions,
): DeltaChipProps | undefined => {
    if (!value || !baseline) return undefined;

    const delta = getChange({ baseline, comparison: value }, deltaMode);
    if (!delta) return undefined;

    const isPositive = delta > 0;
    return {
        label: formatDelta(delta),
        variant: positiveIsGreen === isPositive ? 'green' : 'red',
    };
};

const styles = {
    root: {
        ml: 'auto',
        py: 0.5,
        px: 1,
        borderRadius: 4,
        typography: 'body1',
    },
    green: {
        backgroundColor: green[50],
        color: 'success.main',
    },
    red: {
        backgroundColor: red[50],
        color: 'error.main',
    },
} satisfies SxStyles;

export const DeltaChip: FC<DeltaChipProps> = ({ label, variant }) => (
    <Box component="span" sx={[styles.root, styles[variant]]}>
        {label}
    </Box>
);
