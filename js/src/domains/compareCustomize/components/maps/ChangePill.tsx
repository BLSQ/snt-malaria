import React, { FC } from 'react';
import { green, red } from '@mui/material/colors';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { getChange } from '../../utils/impactCalculations';

const styles = {
    pill: {
        display: 'inline-flex',
        alignItems: 'center',
        height: 22,
        padding: '0 8px',
        borderRadius: 999,
        fontVariantNumeric: 'tabular-nums',
        backgroundColor: 'grey.100',
        color: 'text.primary',
    },
    densePill: {
        height: 20,
        padding: '0 6px',
    },
    favorablePill: {
        backgroundColor: green[50],
        color: 'success.main',
    },
    unfavorablePill: {
        backgroundColor: red[50],
        color: 'error.main',
    },
} satisfies SxStyles;

type Props = {
    baseline: number;
    comparison: number;
    /** When true, an increase is favorable. */
    positiveIsGreen: boolean;
    /** When set, shows the absolute change formatted with it instead of the relative change. */
    formatAbsoluteChange?: (change: number) => string;
    dense?: boolean;
};

/** The comparison's change from the baseline, e.g. "+54%"; nothing when a relative change is undefined. */
export const ChangePill: FC<Props> = ({
    baseline,
    comparison,
    positiveIsGreen,
    formatAbsoluteChange,
    dense = false,
}) => {
    const { formatNumber } = useSafeIntl();
    const change = getChange(
        { baseline, comparison },
        formatAbsoluteChange ? 'absolute' : 'relative',
    );
    if (change === undefined) return null;
    const delta = comparison - baseline;
    const isFavorable = delta === 0 ? undefined : delta > 0 === positiveIsGreen;
    return (
        <Typography
            variant="caption"
            component="span"
            sx={[
                styles.pill,
                dense && styles.densePill,
                isFavorable === true && styles.favorablePill,
                isFavorable === false && styles.unfavorablePill,
            ]}
        >
            {formatAbsoluteChange
                ? formatAbsoluteChange(change)
                : formatNumber(change, {
                      style: 'percent',
                      maximumFractionDigits: 0,
                      signDisplay: 'exceptZero',
                  })}
        </Typography>
    );
};
