import React, {
    FC,
    MouseEvent,
    ReactNode,
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import Box from '@mui/material/Box/Box';
import { alpha } from '@mui/material/styles';
import type { SvgIconProps } from '@mui/material/SvgIcon/SvgIcon';
import Tooltip from '@mui/material/Tooltip/Tooltip';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import {
    HoverSwapTile,
    hoverSwapTileTrigger,
} from '../../../../../components/HoverSwapTile';
import { useDismissOnOutsideInteraction } from '../../../../../hooks/useDismissOnOutsideInteraction';
import { MESSAGES } from '../../../../messages';
import {
    cardFlashTransition,
    flashingStyles,
    flashTransition,
    TOKEN_BACKGROUND_VAR,
} from './styles';

const CARD_ACTION_CLASS = 'ruleItemAction';
const TILE_SIZE = 32;
const ACTION_FIELDS = `& .${CARD_ACTION_CLASS} .MuiInputBase-root`;

// Events from portaled children (e.g. an open dropdown menu) bubble through the React tree too.
const isCardBodyEvent = ({ target, currentTarget }: MouseEvent<HTMLElement>) =>
    target instanceof Element &&
    currentTarget.contains(target) &&
    !target.closest(`.${CARD_ACTION_CLASS}`);

const styles = {
    card: {
        scrollMargin: theme => theme.spacing(1),
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        minHeight: 52,
        py: 1,
        pr: 1.5,
        pl: '10px',
        ...hoverSwapTileTrigger,
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        backgroundColor: 'background.paper',
        transition: cardFlashTransition(),
        [ACTION_FIELDS]: {
            transition: flashTransition(),
        },
    },
    clickableCard: {
        cursor: 'pointer',
        transition: cardFlashTransition(150),
        '&:hover': {
            borderColor: theme => alpha(theme.palette.primary.main, 0.6),
        },
    },
    selectedCard: {
        borderColor: 'primary.main',
        backgroundColor: 'primary.light',
        '&:hover': { borderColor: 'primary.main' },
        [TOKEN_BACKGROUND_VAR]: theme => theme.palette.background.paper,
        [`${ACTION_FIELDS}:not(.Mui-error) .MuiOutlinedInput-notchedOutline`]: {
            borderColor: 'primary.main',
        },
    },
    flashingCard: {
        ...flashingStyles,
        [ACTION_FIELDS]: {
            borderColor: 'primary.main',
            backgroundColor: 'primary.light',
        },
        [`${ACTION_FIELDS} .MuiOutlinedInput-notchedOutline`]: {
            borderColor: 'primary.main',
        },
    },
    leading: { mr: '-2px', display: 'inline-flex' },
    iconTile: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: TILE_SIZE,
        height: TILE_SIZE,
        borderRadius: 2,
        backgroundColor: 'primary.light',
        color: 'primary.main',
    },
    selectedIconTile: {
        backgroundColor: 'primary.main',
        color: 'primary.contrastText',
    },
    icon: { fontSize: 20 },
    clickHint: { display: 'block', mt: 0.5, opacity: 0.8 },
    actions: { display: 'contents' },
    labels: {
        flex: '1 1 auto',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.25,
    },
    title: {
        lineHeight: 1.3,
    },
    caption: {
        lineHeight: 1.3,
        color: 'text.secondary',
    },
    selectedCaption: {
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        color: 'primary.main',
    },
    selectedCaptionIcon: { fontSize: 14 },
    removeButton: {
        color: 'text.secondary',
        '&:hover': {
            color: 'error.main',
            backgroundColor: theme => alpha(theme.palette.error.main, 0.08),
        },
    },
} satisfies SxStyles;

type Props = {
    Icon: FC<SvgIconProps>;
    title: string;
    caption?: string;
    selectedCaption?: string;
    onRemove: () => void;
    onClick?: () => void;
    onSelect?: () => void;
    onDeselect?: () => void;
    keepSelectedOn?: (event: Event) => boolean;
    clickHint?: string;
    isSelected?: boolean;
    isFlashing?: boolean;
    children?: ReactNode;
};

export const RuleItemCard: FC<Props> = ({
    Icon,
    title,
    caption,
    selectedCaption,
    onRemove,
    onClick,
    onSelect,
    onDeselect,
    keepSelectedOn,
    clickHint,
    isSelected = false,
    isFlashing = false,
    children,
}) => {
    const { formatMessage } = useSafeIntl();
    const [isHintOpen, setIsHintOpen] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);
    const showSelectedCaption = isSelected && Boolean(selectedCaption);
    const shownCaption = showSelectedCaption ? selectedCaption : caption;
    useEffect(() => {
        if (isFlashing) {
            cardRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
            });
        }
    }, [isFlashing]);
    const handleRemove = useCallback(
        (event: MouseEvent) => {
            event.stopPropagation();
            onRemove();
        },
        [onRemove],
    );
    const handleMouseOver = useCallback(
        (event: MouseEvent<HTMLElement>) =>
            setIsHintOpen(isCardBodyEvent(event)),
        [],
    );
    const handleMouseLeave = useCallback(() => setIsHintOpen(false), []);
    const insideInteractionHandlers = useDismissOnOutsideInteraction(
        isSelected ? onDeselect : undefined,
        keepSelectedOn,
    );
    const handleClick = useCallback(
        (event: MouseEvent<HTMLElement>) => {
            if (isCardBodyEvent(event)) {
                onClick?.();
            }
        },
        [onClick],
    );

    return (
        <Tooltip
            open={isHintOpen}
            title={
                clickHint ? (
                    <>
                        {title}
                        <Box component="span" sx={styles.clickHint}>
                            {clickHint}
                        </Box>
                    </>
                ) : (
                    title
                )
            }
            disableHoverListener
            disableFocusListener
            disableTouchListener
        >
            <Box
                ref={cardRef}
                sx={[
                    styles.card,
                    Boolean(onClick || onSelect) && styles.clickableCard,
                    isSelected && styles.selectedCard,
                    isFlashing && styles.flashingCard,
                ]}
                onClick={handleClick}
                onPointerDown={onSelect}
                onFocus={onSelect}
                {...insideInteractionHandlers}
                onMouseOver={handleMouseOver}
                onMouseLeave={handleMouseLeave}
            >
                <Box sx={styles.leading}>
                    <HoverSwapTile
                        size={TILE_SIZE}
                        tile={
                            <Box
                                component="span"
                                sx={[
                                    styles.iconTile,
                                    isSelected && styles.selectedIconTile,
                                ]}
                            >
                                <Icon sx={styles.icon} />
                            </Box>
                        }
                        actionIcon={<DeleteIcon sx={styles.icon} />}
                        actionLabel={formatMessage(MESSAGES.remove)}
                        onAction={handleRemove}
                        actionClassName={CARD_ACTION_CLASS}
                        actionSx={styles.removeButton}
                    />
                </Box>
                <Box sx={styles.labels}>
                    <Typography
                        variant="body2"
                        fontWeight="medium"
                        noWrap
                        sx={styles.title}
                    >
                        {title}
                    </Typography>
                    {shownCaption && (
                        <Typography
                            variant="caption"
                            noWrap
                            sx={[
                                styles.caption,
                                showSelectedCaption && styles.selectedCaption,
                            ]}
                        >
                            {showSelectedCaption && (
                                <VisibilityIcon
                                    sx={styles.selectedCaptionIcon}
                                />
                            )}
                            {shownCaption}
                        </Typography>
                    )}
                </Box>
                {children && (
                    <Box className={CARD_ACTION_CLASS} sx={styles.actions}>
                        {children}
                    </Box>
                )}
            </Box>
        </Tooltip>
    );
};
