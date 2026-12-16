import React, { ReactNode } from 'react';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import Box from '@mui/material/Box/Box';
import { blueGrey } from '@mui/material/colors';
import MenuItem from '@mui/material/MenuItem/MenuItem';
import Select from '@mui/material/Select/Select';
import Tooltip from '@mui/material/Tooltip/Tooltip';
import Typography from '@mui/material/Typography/Typography';
import { LoadingSpinner } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { HighlightChip } from './HighlightChip';
import { WarningIndicatorIcon } from './WarningIndicatorIcon';

export type WidgetCardDropdown<T extends string | number> = {
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
    placeholder?: string;
    disabled?: boolean;
};

export type WidgetCardWarning = {
    label: string;
    details: ReactNode;
};

type Props<T extends string | number = string | number> = {
    title: string;
    tooltip?: string;
    warning?: WidgetCardWarning;
    icon?: React.ElementType;
    iconSx?: Record<string, unknown>;
    actions?: ReactNode;
    // Optional built-in header select(s) (pill style); use instead of
    // `actions`. Pass an array to render several selects side by side.
    dropdown?: WidgetCardDropdown<T> | WidgetCardDropdown<T>[];
    cardSx?: Record<string, unknown>;
    headerSx?: Record<string, unknown>;
    bodySx?: Record<string, unknown>;
    isLoading?: boolean;
    children?: ReactNode;
};

const styles = {
    card: {
        backgroundColor: 'common.white',
        borderRadius: 4,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        p: 2,
        gap: 2,
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
    },
    titleWrapper: {
        display: 'flex',
        alignItems: 'center',
        gap: 1,
    },
    iconBox: {
        backgroundColor: blueGrey[50],
        p: 0.5,
        borderRadius: 2,
        lineHeight: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: '1rem',
        fontWeight: 500,
        color: 'text.primary',
    },
    warningChip: {
        display: 'inline-flex',
        cursor: 'default',
    },
    body: {
        position: 'relative',
        flex: 1,
        minHeight: 0,
    },
    loadingOverlay: {
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'common.white',
        opacity: 0.7,
        zIndex: 1100,
    },
} satisfies SxStyles;

export const WidgetCard = <T extends string | number = string | number>({
    title,
    tooltip,
    warning,
    icon,
    iconSx,
    actions,
    dropdown,
    children,
    cardSx,
    headerSx,
    bodySx,
    isLoading,
}: Props<T>) => {
    let dropdowns: WidgetCardDropdown<T>[] = [];
    if (dropdown) {
        dropdowns = Array.isArray(dropdown) ? dropdown : [dropdown];
    }

    return (
        <Box sx={{ ...styles.card, ...cardSx }}>
            <Box sx={{ ...styles.header, ...headerSx }}>
                <Box sx={styles.titleWrapper}>
                    {icon && (
                        <Box sx={styles.iconBox}>
                            {React.createElement(icon, {
                                sx: { color: blueGrey[400], ...iconSx },
                            })}
                        </Box>
                    )}
                    <Typography sx={styles.title}>{title}</Typography>
                    {tooltip && (
                        <Tooltip title={tooltip} arrow>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <HelpOutlineIcon
                                    sx={{
                                        color: blueGrey[300],
                                        fontSize: '1rem',
                                        cursor: 'help',
                                    }}
                                />
                            </Box>
                        </Tooltip>
                    )}
                    {warning && (
                        <Tooltip title={warning.details}>
                            <Box component="span" sx={styles.warningChip}>
                                <HighlightChip
                                    variant="warning"
                                    icon={<WarningIndicatorIcon size={14} />}
                                    label={warning.label}
                                />
                            </Box>
                        </Tooltip>
                    )}
                </Box>
                {dropdowns.length > 0 ? (
                    <Box sx={{ display: 'flex', gap: 1 }}>
                        {dropdowns.map(d => {
                            // Size the dropdown to its longest option (in `ch`,
                            // plus room for the arrow and padding) so it
                            // doesn't resize when the selection changes.
                            const dropdownMinWidth = `calc(${d.options.reduce(
                                (max, option) =>
                                    Math.max(max, option.label.length),
                                d.placeholder?.length ?? 0,
                            )}ch + 2.5rem)`;
                            const dropdownKey = d.options
                                .map(option => option.value)
                                .join('-');
                            return (
                                <Select
                                    key={dropdownKey}
                                    size="small"
                                    value={d.value ?? ''}
                                    onChange={event =>
                                        d.onChange(event.target.value as T)
                                    }
                                    displayEmpty
                                    disabled={d.disabled}
                                    sx={{
                                        minWidth: dropdownMinWidth,
                                        ...(d.value === '' ||
                                        d.value === undefined ||
                                        d.value === null
                                            ? { color: 'text.secondary' }
                                            : {}),
                                    }}
                                >
                                    {d.placeholder !== undefined && (
                                        <MenuItem
                                            value=""
                                            disabled
                                            sx={{ color: 'text.secondary' }}
                                        >
                                            {d.placeholder}
                                        </MenuItem>
                                    )}
                                    {d.options.map(option => (
                                        <MenuItem
                                            key={String(option.value)}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </MenuItem>
                                    ))}
                                </Select>
                            );
                        })}
                    </Box>
                ) : (
                    actions
                )}
            </Box>
            <Box sx={{ ...styles.body, ...bodySx }}>
                {children}
                {isLoading && (
                    <Box sx={styles.loadingOverlay}>
                        <LoadingSpinner
                            size={32}
                            absolute
                            fixed={false}
                            transparent
                        />
                    </Box>
                )}
            </Box>
        </Box>
    );
};
