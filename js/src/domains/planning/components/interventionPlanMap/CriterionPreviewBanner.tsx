import React, { FC } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import VisibilityIcon from '@mui/icons-material/Visibility';
import Box from '@mui/material/Box/Box';
import IconButton from '@mui/material/IconButton/IconButton';
import { alpha } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip/Tooltip';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { MESSAGES } from '../../../messages';

const styles = {
    banner: {
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        maxWidth: 560,
        height: 36,
        boxSizing: 'border-box',
        pl: 1.25,
        pr: 1,
        borderRadius: 2,
        backgroundColor: 'primary.main',
        color: 'primary.contrastText',
    },
    icon: { flex: '0 0 auto', fontSize: 18 },
    title: { flex: '0 0 auto', fontWeight: 'medium' },
    divider: {
        flex: '0 0 auto',
        width: '1px',
        height: 20,
        backgroundColor: theme => alpha(theme.palette.common.white, 0.4),
    },
    summary: { minWidth: 0 },
    closeButton: {
        flex: '0 0 auto',
        p: '2px',
        color: 'inherit',
        '&:hover': {
            backgroundColor: theme => alpha(theme.palette.common.white, 0.16),
        },
    },
    closeIcon: { fontSize: 18 },
} satisfies SxStyles;

type Props = {
    summary?: string;
    onClose: () => void;
};

export const CriterionPreviewBanner: FC<Props> = ({ summary, onClose }) => {
    const { formatMessage } = useSafeIntl();
    const closeLabel = formatMessage(MESSAGES.closeCriterionPreview);

    return (
        <Box sx={styles.banner}>
            <VisibilityIcon sx={styles.icon} />
            <Typography variant="body2" sx={styles.title}>
                {formatMessage(MESSAGES.criterionPreview)}
            </Typography>
            {summary && (
                <>
                    <Box sx={styles.divider} />
                    <Typography variant="body2" noWrap sx={styles.summary}>
                        {summary}
                    </Typography>
                </>
            )}
            <Tooltip title={closeLabel}>
                <IconButton
                    aria-label={closeLabel}
                    onClick={onClose}
                    sx={styles.closeButton}
                >
                    <CloseIcon sx={styles.closeIcon} />
                </IconButton>
            </Tooltip>
        </Box>
    );
};
