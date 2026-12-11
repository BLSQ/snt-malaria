import React, { FC, ReactNode, useMemo, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import NumbersOutlinedIcon from '@mui/icons-material/NumbersOutlined';
import PercentOutlinedIcon from '@mui/icons-material/PercentOutlined';
import RemoveOutlinedIcon from '@mui/icons-material/RemoveOutlined';
import ShowChartOutlinedIcon from '@mui/icons-material/ShowChartOutlined';
import Box from '@mui/material/Box/Box';
import { blueGrey } from '@mui/material/colors';
import IconButton from '@mui/material/IconButton/IconButton';
import type { Theme } from '@mui/material/styles';
import Typography from '@mui/material/Typography/Typography';
import { SystemStyleObject } from '@mui/system/styleFunctionSx/styleFunctionSx';
import { LoadingSpinner, useSafeIntl } from 'bluesquare-components';
import InputComponent from 'Iaso/components/forms/InputComponent';
import { SxStyles } from 'Iaso/types/general';
import { DropdownOptions } from 'Iaso/types/utils';
import { ColorDot } from '../../../components/ColorDot';
import { ModeToggle, ModeToggleOption } from '../../../components/ModeToggle';
import { MESSAGES } from '../../messages';
import { CaseMode, DeltaMode, ScenarioId, YearMode } from '../types';
import { getScenarioColor } from '../utils/colors';
import { ConfigurationPanelLayoutContext } from './ConfigurationPanelLayoutContext';
import { YearSelection } from './YearSelection';

const DELTA_MODE_OPTIONS: ModeToggleOption<DeltaMode>[] = [
    {
        value: 'relative',
        icon: PercentOutlinedIcon,
        label: MESSAGES.deltaModeRelative,
    },
    {
        value: 'absolute',
        icon: NumbersOutlinedIcon,
        label: MESSAGES.deltaModeAbsolute,
    },
];

const CASE_MODE_OPTIONS: ModeToggleOption<CaseMode>[] = [
    {
        value: 'cases',
        icon: NumbersOutlinedIcon,
        label: MESSAGES.caseModeCases,
    },
    {
        value: 'incidence',
        icon: ShowChartOutlinedIcon,
        label: MESSAGES.caseModeIncidence,
    },
];

type Props = {
    baselineScenarioId: ScenarioId;
    comparisonScenarioIds: ScenarioId[];
    scenarioOptions: DropdownOptions<number>[];
    comparisonOptions: DropdownOptions<number>[];
    onBaselineSelect: (_key: string, value: unknown) => void;
    onComparisonSelect: (
        index: number,
    ) => (_key: string, value: unknown) => void;
    onAddComparison: () => void;
    onRemoveComparison: (index: number) => void;
    yearRange?: [number, number];
    selectedYearRange?: [number, number];
    onYearRangeChange?: (range: [number, number]) => void;
    yearMode?: YearMode;
    onYearModeChange?: (mode: YearMode) => void;
    selectedSingleYear?: number;
    onSingleYearChange?: (year: number) => void;
    isYearRangeLoading?: boolean;
    ageGroups?: string[];
    selectedAgeGroup?: string;
    onAgeGroupChange?: (_key: string, value: unknown) => void;
    deltaMode?: DeltaMode;
    onDeltaModeChange?: (mode: DeltaMode) => void;
    caseMode?: CaseMode;
    onCaseModeChange?: (mode: CaseMode) => void;
    orgUnitSelector?: ReactNode;
    children?: ReactNode;
};

const CARD_PADDING = 2;

export const sectionStyles = {
    section: {
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
    },
    sectionTitle: {
        fontSize: '1rem',
        fontWeight: 500,
        color: 'text.primary',
        mt: 2,
    },
} satisfies SxStyles;

const styles = {
    scenarioRow: {
        display: 'grid',
        alignItems: 'center',
        gridTemplateColumns: theme => `max-content 1fr ${theme.spacing(4)}`,
        columnGap: 2,
        mt: 2,
    },
    scenarioSelectWrap: {
        minWidth: 0,
        '& .MuiInputLabel-shrink': {
            backgroundColor: 'transparent !important',
        },
    },
    iconButton: {
        p: 0.5,
        color: blueGrey[400],
        backgroundColor: 'transparent',
        '&:hover': {
            backgroundColor: blueGrey[50],
        },
    },
    removeButton: {
        width: theme => theme.spacing(4),
        minWidth: theme => theme.spacing(4),
    },
    spacerButton: {
        ml: 1,
        visibility: 'hidden',
        width: theme => theme.spacing(4),
        minWidth: theme => theme.spacing(4),
    },
    ...sectionStyles,
    subLabel: {
        color: 'text.primary',
        mb: 1,
    },
    card: {
        backgroundColor: 'common.white',
        borderRadius: 4,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
        py: CARD_PADDING,
        gap: 2,
    },
    cardHeader: {
        px: CARD_PADDING,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
    },
    cardTitle: {
        fontSize: '1rem',
        fontWeight: 500,
        color: 'text.primary',
    },
    loadingCenter: {
        display: 'flex',
        justifyContent: 'center',
    },
    cardBody: {
        position: 'relative',
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        px: CARD_PADDING,
        overflowX: 'hidden',
        overflowY: 'auto',
    },
    pinnedLayer: {
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 1,
    },
} satisfies SxStyles;

const getContentAbovePinnedStyles = (
    pinnedBottomHeight: string | undefined,
): SystemStyleObject<Theme> => ({
    '& > *': { scrollMarginBottom: pinnedBottomHeight },
});

export const ConfigurationPanel: FC<Props> = ({
    baselineScenarioId,
    comparisonScenarioIds,
    scenarioOptions,
    comparisonOptions,
    onBaselineSelect,
    onComparisonSelect,
    onAddComparison,
    onRemoveComparison,
    yearRange,
    selectedYearRange,
    onYearRangeChange,
    yearMode,
    onYearModeChange,
    selectedSingleYear,
    onSingleYearChange,
    isYearRangeLoading,
    ageGroups,
    selectedAgeGroup,
    onAgeGroupChange,
    deltaMode,
    onDeltaModeChange,
    caseMode,
    onCaseModeChange,
    orgUnitSelector,
    children,
}) => {
    const { formatMessage } = useSafeIntl();
    const [scrollContainer, setScrollContainer] =
        useState<HTMLDivElement | null>(null);
    const [pinnedLayer, setPinnedLayer] = useState<HTMLDivElement | null>(null);
    const [pinnedBottomHeight, setPinnedBottomHeight] = useState<string>();
    const layout = useMemo(
        () => ({ scrollContainer, pinnedLayer, setPinnedBottomHeight }),
        [scrollContainer, pinnedLayer],
    );

    const hasDisplayOptions =
        (yearRange && selectedYearRange && onYearRangeChange) ||
        isYearRangeLoading ||
        (ageGroups &&
            ageGroups.length > 0 &&
            selectedAgeGroup &&
            onAgeGroupChange) ||
        (deltaMode && onDeltaModeChange) ||
        (caseMode && onCaseModeChange);

    return (
        <Box sx={styles.card}>
            <Box sx={styles.cardHeader}>
                <Typography sx={styles.cardTitle}>
                    {formatMessage(MESSAGES.scenariosTitle)}
                </Typography>
                <IconButton
                    size="small"
                    onClick={onAddComparison}
                    sx={styles.iconButton}
                >
                    <AddOutlinedIcon fontSize="medium" />
                </IconButton>
            </Box>
            <Box ref={setScrollContainer} sx={styles.cardBody}>
                <Box sx={styles.scenarioRow}>
                    <ColorDot color={getScenarioColor(0)} size={14} />
                    <Box sx={styles.scenarioSelectWrap}>
                        <InputComponent
                            keyValue="scenario"
                            type="select"
                            labelString={formatMessage(MESSAGES.baselineLabel)}
                            value={baselineScenarioId}
                            options={scenarioOptions}
                            clearable={false}
                            onChange={onBaselineSelect}
                            withMarginTop={false}
                            wrapperSx={{ width: '100%' }}
                        />
                    </Box>
                    <IconButton
                        size="small"
                        sx={[styles.iconButton, styles.spacerButton]}
                    >
                        <RemoveOutlinedIcon fontSize="small" />
                    </IconButton>
                </Box>
                {comparisonScenarioIds.map((id, index) => {
                    const filteredOptions = comparisonOptions.filter(
                        option =>
                            option.value === id ||
                            !comparisonScenarioIds.includes(
                                option.value as number,
                            ),
                    );
                    return (
                        <Box
                            key={`comparison-${id || index}`}
                            sx={styles.scenarioRow}
                        >
                            <ColorDot
                                color={getScenarioColor(index + 1)}
                                size={14}
                            />
                            <Box sx={styles.scenarioSelectWrap}>
                                <InputComponent
                                    keyValue={`compare_${index}`}
                                    type="select"
                                    labelString={formatMessage(
                                        MESSAGES.scenarioLabelWithIndex,
                                        { index: index + 1 },
                                    )}
                                    value={id}
                                    options={filteredOptions}
                                    clearable={false}
                                    onChange={onComparisonSelect(index)}
                                    withMarginTop={false}
                                    wrapperSx={{ width: '100%' }}
                                />
                            </Box>
                            <IconButton
                                size="small"
                                onClick={() => onRemoveComparison(index)}
                                sx={[styles.iconButton, styles.removeButton]}
                            >
                                <RemoveOutlinedIcon fontSize="medium" />
                            </IconButton>
                        </Box>
                    );
                })}
                {hasDisplayOptions && (
                    <Box sx={styles.section}>
                        <Typography sx={styles.sectionTitle}>
                            {formatMessage(MESSAGES.displayOptionsTitle)}
                        </Typography>
                        {isYearRangeLoading && (
                            <Box sx={styles.loadingCenter}>
                                <LoadingSpinner />
                            </Box>
                        )}
                        {!isYearRangeLoading &&
                            yearRange &&
                            onYearRangeChange &&
                            yearMode &&
                            onYearModeChange &&
                            selectedSingleYear !== undefined &&
                            onSingleYearChange && (
                                <YearSelection
                                    yearRange={yearRange}
                                    yearMode={yearMode}
                                    onYearModeChange={onYearModeChange}
                                    selectedYearRange={
                                        selectedYearRange ?? yearRange
                                    }
                                    onYearRangeChange={onYearRangeChange}
                                    selectedSingleYear={selectedSingleYear}
                                    onSingleYearChange={onSingleYearChange}
                                />
                            )}
                        {ageGroups &&
                            ageGroups.length > 0 &&
                            selectedAgeGroup &&
                            onAgeGroupChange && (
                                <Box>
                                    <Typography
                                        variant="caption"
                                        sx={styles.subLabel}
                                    >
                                        {formatMessage(MESSAGES.ageGroupLabel)}
                                    </Typography>
                                    <InputComponent
                                        keyValue="age_group"
                                        type="select"
                                        value={selectedAgeGroup}
                                        options={ageGroups.map(ag => ({
                                            label: ag,
                                            value: ag,
                                        }))}
                                        clearable={false}
                                        onChange={onAgeGroupChange}
                                        withMarginTop={false}
                                    />
                                </Box>
                            )}
                        {deltaMode && onDeltaModeChange && (
                            <ModeToggle
                                label={MESSAGES.deltaModeLabel}
                                value={deltaMode}
                                options={DELTA_MODE_OPTIONS}
                                onChange={onDeltaModeChange}
                            />
                        )}
                        {caseMode && onCaseModeChange && (
                            <ModeToggle
                                label={MESSAGES.caseModeLabel}
                                value={caseMode}
                                options={CASE_MODE_OPTIONS}
                                onChange={onCaseModeChange}
                            />
                        )}
                    </Box>
                )}
                {orgUnitSelector && (
                    <Box
                        sx={[
                            styles.section,
                            getContentAbovePinnedStyles(pinnedBottomHeight),
                        ]}
                    >
                        <Typography sx={styles.sectionTitle}>
                            {formatMessage(MESSAGES.areaTitle)}
                        </Typography>
                        {orgUnitSelector}
                    </Box>
                )}
                <ConfigurationPanelLayoutContext.Provider value={layout}>
                    {children}
                </ConfigurationPanelLayoutContext.Provider>
            </Box>
            <Box ref={setPinnedLayer} sx={styles.pinnedLayer} />
        </Box>
    );
};
