import React, { FC, useCallback, useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box/Box';
import Grid from '@mui/material/Grid/Grid';
import { LoadingSpinner, useSafeIntl } from 'bluesquare-components';
import TopBar from 'Iaso/components/nav/TopBarComponent';
import { SxStyles } from 'Iaso/types/general';
import { OrgUnitTreeSelect } from '../../components/orgUnitTree/OrgUnitTreeSelect';
import {
    MainColumn,
    PageContainer,
    PaperContainer,
    PaperFullHeight,
    SidebarColumn,
    SidebarLayout,
} from '../../components/styledComponents';
import { useOrgUnitSelection } from '../../hooks/useOrgUnitSelection';
import { MESSAGES } from '../messages';
import { useGetScenarios } from '../scenarios/hooks/useGetScenarios';
import { ComparisonDataProvider } from './ComparisonDataContext';
import { ComparisonCharts } from './components/ComparisonCharts';
import { ConfigurationPanel } from './components/ConfigurationPanel';
import { ImpactProviderInfo } from './components/ImpactProviderInfo';
import { ImpactWarnings } from './components/ImpactWarnings';
import { InterventionMaps } from './components/InterventionMaps';
import { MetricsSummary } from './components/MetricsSummary';
import { useComparisonData } from './hooks/useComparisonData';
import { useGetImpactAgeGroups } from './hooks/useGetImpactAgeGroups';
import { useGetImpactProviderMeta } from './hooks/useGetImpactProviderMeta';
import { useGetImpactYearRange } from './hooks/useGetImpactYearRange';
import { useMatchWarnings } from './hooks/useMatchWarnings';
import { usePrefetchYearsImpact } from './hooks/usePrefetchYearsImpact';
import { useScenarioInterventions } from './hooks/useScenarioInterventions';
import { useScenarioSelections } from './hooks/useScenarioSelections';
import {
    CaseMode,
    DeltaMode,
    ScenarioDisplay,
    ScenarioYearRange,
    toNumericId,
    YearMode,
} from './types';
import { getScenarioColor } from './utils/colors';
import { intersectYearRanges } from './utils/yearRange';

const styles = {
    pageContainer: {
        overflow: 'hidden',
    },
    leftColumn: {
        height: '100%',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        '&::-webkit-scrollbar': {
            width: 0,
            height: 0,
        },
    },
    rightColumn: {
        overflow: 'hidden',
    },
} satisfies SxStyles;

export const CompareCustomize: FC = () => {
    const { formatMessage } = useSafeIntl();
    const { data: scenarios, isLoading } = useGetScenarios();
    const {
        selectedIds: selectedOrgUnitIds,
        appliedIds: appliedOrgUnitIds,
        setSelectedIds,
    } = useOrgUnitSelection();
    const {
        baselineScenarioId,
        comparisonScenarioIds,
        scenarioOptions,
        comparisonOptions,
        handleBaselineSelect,
        handleComparisonSelect,
        handleAddComparison,
        handleRemoveComparison,
    } = useScenarioSelections(scenarios);

    const {
        selectedInterventionId,
        interventionGroups,
        scenarioIdsByInterventionId,
        handleInterventionSelect,
    } = useScenarioInterventions({
        baselineScenarioId,
        comparisonScenarioIds,
        orgUnitIds: selectedOrgUnitIds,
    });

    const displayScenarios: ScenarioDisplay[] = useMemo(() => {
        const scenarioMap = new Map(
            scenarioOptions.map(option => [option.value, option.label]),
        );
        const ids = [baselineScenarioId, ...comparisonScenarioIds]
            .map(toNumericId)
            .filter((id): id is number => id !== undefined);
        return ids.map((id, index) => ({
            id,
            label:
                scenarioMap.get(id) ??
                formatMessage(MESSAGES.scenarioFallbackLabel, { value: id }),
            color: getScenarioColor(index),
        }));
    }, [
        baselineScenarioId,
        comparisonScenarioIds,
        scenarioOptions,
        formatMessage,
    ]);

    // Year range state
    const yearRangeQuery = useGetImpactYearRange();
    const [selectedYearRange, setSelectedYearRange] = useState<
        [number, number] | undefined
    >(undefined);
    const [yearMode, setYearMode] = useState<YearMode>('range');
    const [deltaMode, setDeltaMode] = useState<DeltaMode>('relative');
    const [caseMode, setCaseMode] = useState<CaseMode>('cases');
    const [selectedSingleYear, setSelectedSingleYear] = useState<
        number | undefined
    >(undefined);

    const scenariosYearRange = useMemo((): [number, number] | undefined => {
        if (!scenarios?.length) return undefined;
        const ids = [baselineScenarioId, ...comparisonScenarioIds]
            .map(toNumericId)
            .filter((id): id is number => id !== undefined);
        if (ids.length === 0) return undefined;
        const selected = ids
            .map(id => scenarios.find(s => s.id === id))
            .filter((s): s is NonNullable<typeof s> => s != null);
        if (selected.length === 0) return undefined;
        const maxStart = Math.max(...selected.map(s => s.start_year));
        const minEnd = Math.min(...selected.map(s => s.end_year));
        if (maxStart > minEnd) return undefined;
        return [maxStart, minEnd];
    }, [scenarios, baselineScenarioId, comparisonScenarioIds]);

    const scenarioYearRanges = useMemo(
        (): ScenarioYearRange[] =>
            displayScenarios.flatMap(display => {
                const scenario = scenarios?.find(s => s.id === display.id);
                if (!scenario) return [];
                return [
                    {
                        scenario: display,
                        yearRange: [scenario.start_year, scenario.end_year],
                    },
                ];
            }),
        [displayScenarios, scenarios],
    );

    const impactYearRange = useMemo((): [number, number] | undefined => {
        const { min_year: minYear, max_year: maxYear } =
            yearRangeQuery.data ?? {};
        if (minYear == null || maxYear == null) return undefined;
        return [minYear, maxYear];
    }, [yearRangeQuery.data]);

    const effectiveYearRange = useMemo((): [number, number] | undefined => {
        if (!scenariosYearRange || !impactYearRange) return undefined;
        return intersectYearRanges(scenariosYearRange, impactYearRange);
    }, [scenariosYearRange, impactYearRange]);

    const isYearRangeLoading =
        displayScenarios.length > 0 &&
        (isLoading || yearRangeQuery.isLoading || yearRangeQuery.isFetching);
    const showYearRangeError =
        displayScenarios.length > 0 &&
        !isYearRangeLoading &&
        yearRangeQuery.isSuccess &&
        !effectiveYearRange;

    useEffect(() => {
        if (!effectiveYearRange) return;
        setSelectedYearRange(prev => {
            if (
                prev &&
                prev[0] === effectiveYearRange[0] &&
                prev[1] === effectiveYearRange[1]
            ) {
                return prev;
            }
            return effectiveYearRange;
        });
        setSelectedSingleYear(prev =>
            prev !== undefined &&
            prev >= effectiveYearRange[0] &&
            prev <= effectiveYearRange[1]
                ? prev
                : undefined,
        );
    }, [effectiveYearRange]);

    const rangeFrom = effectiveYearRange
        ? (selectedYearRange?.[0] ?? effectiveYearRange[0])
        : undefined;
    const rangeTo = effectiveYearRange
        ? (selectedYearRange?.[1] ?? effectiveYearRange[1])
        : undefined;
    const isSingleYear = yearMode === 'single';
    const singleYear = selectedSingleYear ?? rangeTo;
    const yearFrom = isSingleYear ? singleYear : rangeFrom;
    const yearTo = isSingleYear ? singleYear : rangeTo;

    // Age group state
    const ageGroupsQuery = useGetImpactAgeGroups();
    const [selectedAgeGroup, setSelectedAgeGroup] = useState<
        string | undefined
    >(undefined);

    useEffect(() => {
        if (
            ageGroupsQuery.data &&
            ageGroupsQuery.data.age_groups.length > 0 &&
            selectedAgeGroup === undefined
        ) {
            setSelectedAgeGroup(ageGroupsQuery.data.age_groups[0]);
        }
    }, [ageGroupsQuery.data, selectedAgeGroup]);

    const handleAgeGroupChange = useCallback(
        (_key: string, value: unknown) => {
            setSelectedAgeGroup(value as string | undefined);
        },
        [setSelectedAgeGroup],
    );

    const {
        baselineScenarioNumericId,
        budgetsByScenarioId,
        impactsByScenarioId,
        isBudgetLoading,
        isImpactLoading,
    } = useComparisonData({
        baselineScenarioId,
        comparisonScenarioIds,
        yearFrom,
        yearTo,
        selectedAgeGroup,
        orgUnitIds: appliedOrgUnitIds,
    });

    const budgetIssueKinds = useMemo(
        () =>
            new Set(
                [...budgetsByScenarioId.values()].flatMap(
                    budget =>
                        budget?.impact_issues.map(issue => issue.kind) ?? [],
                ),
            ),
        [budgetsByScenarioId],
    );

    const scenarioNumericIds = useMemo(
        () => displayScenarios.map(s => s.id),
        [displayScenarios],
    );
    usePrefetchYearsImpact(
        yearFrom,
        yearTo,
        effectiveYearRange,
        scenarioNumericIds,
        selectedAgeGroup,
        isImpactLoading,
        appliedOrgUnitIds,
        isSingleYear,
    );

    const {
        orgUnitsNotFound,
        unmatchedInterventionMixes,
        interventionsWithoutImpactRef,
    } = useMatchWarnings({
        impactsByScenarioId,
        displayScenarios,
    });

    const { data: providerMeta } = useGetImpactProviderMeta();

    return (
        <>
            {isLoading && <LoadingSpinner />}
            <TopBar
                title={formatMessage(MESSAGES.compareCustomizeTitle)}
                disableShadow
            />
            <ComparisonDataProvider
                scenarios={displayScenarios}
                baselineScenarioId={baselineScenarioNumericId}
                impactsByScenarioId={impactsByScenarioId}
                budgetsByScenarioId={budgetsByScenarioId}
                isImpactLoading={isImpactLoading}
                isBudgetLoading={isBudgetLoading}
                yearFrom={yearFrom}
                isSingleYear={isSingleYear}
                selectedOrgUnitIds={selectedOrgUnitIds}
                providerMeta={providerMeta}
                deltaMode={deltaMode}
                caseMode={caseMode}
            >
                <PageContainer sx={styles.pageContainer}>
                    <SidebarLayout>
                        <MainColumn>
                            <PaperContainer sx={{ height: '100%' }}>
                                <Box sx={styles.leftColumn}>
                                    <Grid container spacing={1}>
                                        <Grid item xs={12}>
                                            <InterventionMaps
                                                selectedInterventionId={
                                                    selectedInterventionId
                                                }
                                                interventionGroups={
                                                    interventionGroups
                                                }
                                                scenarioIdsByInterventionId={
                                                    scenarioIdsByInterventionId
                                                }
                                                onInterventionSelect={
                                                    handleInterventionSelect
                                                }
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <MetricsSummary />
                                        </Grid>
                                        <ComparisonCharts />
                                    </Grid>
                                </Box>
                            </PaperContainer>
                        </MainColumn>
                        <SidebarColumn>
                            <PaperFullHeight sx={styles.rightColumn}>
                                <ConfigurationPanel
                                    baselineScenarioId={baselineScenarioId}
                                    comparisonScenarioIds={
                                        comparisonScenarioIds
                                    }
                                    scenarioOptions={scenarioOptions}
                                    comparisonOptions={comparisonOptions}
                                    onBaselineSelect={handleBaselineSelect}
                                    onComparisonSelect={handleComparisonSelect}
                                    onAddComparison={handleAddComparison}
                                    onRemoveComparison={handleRemoveComparison}
                                    yearRange={effectiveYearRange}
                                    selectedYearRange={selectedYearRange}
                                    onYearRangeChange={setSelectedYearRange}
                                    yearMode={yearMode}
                                    onYearModeChange={setYearMode}
                                    selectedSingleYear={singleYear}
                                    onSingleYearChange={setSelectedSingleYear}
                                    isYearRangeLoading={isYearRangeLoading}
                                    ageGroups={ageGroupsQuery.data?.age_groups}
                                    selectedAgeGroup={selectedAgeGroup}
                                    onAgeGroupChange={handleAgeGroupChange}
                                    deltaMode={deltaMode}
                                    onDeltaModeChange={setDeltaMode}
                                    caseMode={caseMode}
                                    onCaseModeChange={setCaseMode}
                                    orgUnitSelector={
                                        <OrgUnitTreeSelect
                                            selectedIds={selectedOrgUnitIds}
                                            onChange={setSelectedIds}
                                        />
                                    }
                                >
                                    <ImpactProviderInfo
                                        providerMeta={providerMeta}
                                    />
                                    <ImpactWarnings
                                        showYearRangeError={showYearRangeError}
                                        scenarioYearRanges={scenarioYearRanges}
                                        impactYearRange={impactYearRange}
                                        orgUnitsNotFound={orgUnitsNotFound}
                                        unmatchedInterventionMixes={
                                            unmatchedInterventionMixes
                                        }
                                        interventionsWithoutImpactRef={
                                            interventionsWithoutImpactRef
                                        }
                                        budgetIssueKinds={budgetIssueKinds}
                                    />
                                </ConfigurationPanel>
                            </PaperFullHeight>
                        </SidebarColumn>
                    </SidebarLayout>
                </PageContainer>
            </ComparisonDataProvider>
        </>
    );
};
