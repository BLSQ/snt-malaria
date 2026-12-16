import React, {
    FC,
    ReactElement,
    ReactNode,
    useCallback,
    useMemo,
} from 'react';
import Box from '@mui/material/Box/Box';
import Card from '@mui/material/Card/Card';
import CardHeader from '@mui/material/CardHeader/CardHeader';
import Grid from '@mui/material/Grid/Grid';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { PaperFullHeight } from '../../../../components/styledComponents';
import { buildMetricEntries } from '../../../compareCustomize/components/MetricCard';
import { getScenarioColor } from '../../../compareCustomize/utils/colors';
import { MESSAGES } from '../../../messages';
import { useGetScenarios } from '../../../scenarios/hooks/useGetScenarios';
import { usePlanningContext } from '../../contexts/PlanningContext';
import { ScenarioComparisonProvider } from '../../contexts/ScenarioComparisonContext';
import { useGetAccountSettings } from '../../hooks/useGetAccountSettings';
import { usePopulationByOrgUnit } from '../../hooks/usePopulationByOrgUnit';
import { getSlotTotalCost } from '../../libs/comparison-aggregation';
import { formatBigNumber } from '../../libs/cost-utils';
import { AddScenarioButton } from './AddScenarioButton';
import { ScenarioSlotWidget } from './ScenarioSlotWidget';
import { ComparisonSlot } from './types';
import { isAllYears, useComparisonSlots } from './useComparisonSlots';
import { useScenarioComparisonData } from './useScenarioComparisonData';
import { BudgetByInterventionWidget } from './widgets/BudgetByInterventionWidget';
import { CommoditiesWidget } from './widgets/CommoditiesWidget';
import { CostDifferenceWidget } from './widgets/CostDifferenceWidget';
import { DistrictsCoveredWidget } from './widgets/DistrictsCoveredWidget';
import { PopulationCoverageWidget } from './widgets/PopulationCoverageWidget';
import { TotalCostPerYearWidget } from './widgets/TotalCostPerYearWidget';

const CHART_HEIGHT = 360;

const styles = {
    column: {
        flex: 1,
        width: '100%',
        height: 0,
        minHeight: 0,
        maxHeight: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
    },
    headerCard: {
        mb: 1,
        flexShrink: 0,
    },
    header: {
        py: 2,
        minHeight: '81px',
    },
    scrollArea: {
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
    },
    slotsRow: {
        flexShrink: 0,
    },
    // `height`, not `minHeight`: descendant WidgetCard/Grid height:100%
    // chains need a genuinely definite size to resolve against.
    widget: {
        flexShrink: 0,
        height: CHART_HEIGHT,
        display: 'flex',
        flexDirection: 'column',
    },
} satisfies SxStyles;

type Props = {
    header: (tabActions?: ReactNode) => ReactElement;
};

export const ScenarioComparisonTab: FC<Props> = ({ header }) => {
    const { formatMessage } = useSafeIntl();
    const { scenario, currency, orgUnits } = usePlanningContext();
    const { data: scenarios } = useGetScenarios();
    const { data: accountSettings } = useGetAccountSettings();
    const { populationByOrgUnit, year: populationYear } =
        usePopulationByOrgUnit({
            metricTypeId: accountSettings?.default_population_id,
        });

    // `orgUnits` is already scoped to the header's org-unit selector (see
    // `PlanningContext`), so every aggregation fed by it respects the same
    // selection as the other tabs instead of always covering the whole
    // country.
    const orgUnitIds = useMemo(
        () => new Set(orgUnits.map(orgUnit => orgUnit.id)),
        [orgUnits],
    );

    const totalDistrictCount = orgUnits.length;
    const totalPopulation = useMemo(() => {
        if (!populationByOrgUnit) {
            return undefined;
        }
        return orgUnits.reduce(
            (total, orgUnit) =>
                total + (populationByOrgUnit.get(orgUnit.id) ?? 0),
            0,
        );
    }, [populationByOrgUnit, orgUnits]);

    const {
        currentYear,
        extraSlots,
        optionsForSlot,
        yearOptionsFor,
        handleCurrentYearChange,
        handleAddSlot,
        handleRemoveSlot,
        handleSlotScenarioChange,
        handleSlotYearChange,
        canAddSlot,
    } = useComparisonSlots(scenario, scenarios);

    const scenarioNameById = useMemo(() => {
        const map = new Map<number, string>();
        (scenarios ?? []).forEach(s => map.set(s.id, s.name));
        return map;
    }, [scenarios]);

    const formatYear = useCallback(
        (year: number) =>
            isAllYears(year)
                ? formatMessage(MESSAGES.comparisonAllYears)
                : String(year),
        [formatMessage],
    );

    const slots: ComparisonSlot[] = useMemo(() => {
        const result: ComparisonSlot[] = [];
        if (scenario) {
            result.push({
                key: 'slot-0',
                scenarioId: scenario.id,
                year: currentYear,
                scenarioName: scenario.name,
                label: `${scenario.name} (${formatYear(currentYear)})`,
                color: getScenarioColor(0),
                isCurrent: true,
            });
        }
        extraSlots.forEach((slot, index) => {
            const scenarioName = scenarioNameById.get(slot.scenarioId) ?? '';
            result.push({
                key: `slot-${index + 1}`,
                scenarioId: slot.scenarioId,
                year: slot.year,
                scenarioName,
                label: `${scenarioName} (${formatYear(slot.year)})`,
                color: getScenarioColor(index + 1),
                isCurrent: false,
            });
        });
        return result;
    }, [scenario, currentYear, extraSlots, scenarioNameById, formatYear]);

    const {
        budgetsBySlotKey,
        totalCostsBySlotKey,
        impactIssuesBySlotKey,
        isBudgetLoading,
    } = useScenarioComparisonData(slots);

    // `slots` is briefly empty while the current scenario is still loading
    // (e.g. right after switching scenarios) -- guard against `12 / 0`.
    const slotColumnWidth = slots.length > 0 ? 12 / slots.length : 12;

    const totalCostEntryBySlotKey = useMemo(() => {
        const totalCostBySlotKey = new Map<string, number | undefined>();
        slots.forEach(slot => {
            totalCostBySlotKey.set(
                slot.key,
                getSlotTotalCost(budgetsBySlotKey.get(slot.key)),
            );
        });
        const entries = buildMetricEntries(
            slots.map(slot => ({ id: slot.key, color: slot.color })),
            totalCostBySlotKey,
            value => value,
            (value: number) => formatBigNumber(value, currency),
            { deltaMode: 'relative', positiveIsGreen: false },
        );
        return new Map(entries.map(entry => [entry.id, entry]));
    }, [slots, budgetsBySlotKey, currency]);

    return (
        <PaperFullHeight sx={styles.column}>
            <Card sx={styles.headerCard}>
                <CardHeader
                    sx={styles.header}
                    title={header(
                        <AddScenarioButton
                            canAddSlot={canAddSlot}
                            onAddSlot={handleAddSlot}
                        />,
                    )}
                />
            </Card>
            <Box sx={styles.scrollArea}>
                <ScenarioComparisonProvider
                    slots={slots}
                    budgetsBySlotKey={budgetsBySlotKey}
                    totalCostsBySlotKey={totalCostsBySlotKey}
                    impactIssuesBySlotKey={impactIssuesBySlotKey}
                    isBudgetLoading={isBudgetLoading}
                    currency={currency}
                    orgUnitIds={orgUnitIds}
                    totalDistrictCount={totalDistrictCount}
                    totalPopulation={totalPopulation}
                    populationYear={populationYear}
                >
                    <Grid container spacing={1} sx={styles.slotsRow}>
                        <Grid item xs={12} md={slotColumnWidth}>
                            <ScenarioSlotWidget
                                color={getScenarioColor(0)}
                                isCurrent
                                currentScenarioLabel={scenario?.name ?? ''}
                                year={currentYear}
                                yearOptions={yearOptionsFor(scenario?.id)}
                                onYearChange={handleCurrentYearChange}
                                metricEntry={totalCostEntryBySlotKey.get(
                                    'slot-0',
                                )}
                            />
                        </Grid>
                        {React.Children.toArray(
                            extraSlots.map((slot, index) => (
                                <Grid item xs={12} md={slotColumnWidth}>
                                    <ScenarioSlotWidget
                                        color={getScenarioColor(index + 1)}
                                        isCurrent={false}
                                        scenarioValue={slot.scenarioId}
                                        scenarioOptions={optionsForSlot(index)}
                                        onScenarioChange={handleSlotScenarioChange(
                                            index,
                                        )}
                                        slotNumber={index + 1}
                                        year={slot.year}
                                        yearOptions={yearOptionsFor(
                                            slot.scenarioId,
                                        )}
                                        onYearChange={handleSlotYearChange(
                                            index,
                                        )}
                                        onRemove={() => handleRemoveSlot(index)}
                                        metricEntry={totalCostEntryBySlotKey.get(
                                            `slot-${index + 1}`,
                                        )}
                                    />
                                </Grid>
                            )),
                        )}
                    </Grid>
                    <Box sx={styles.widget}>
                        <TotalCostPerYearWidget />
                    </Box>
                    <Box sx={styles.widget}>
                        <BudgetByInterventionWidget />
                    </Box>
                    <Box sx={styles.widget}>
                        <CostDifferenceWidget />
                    </Box>
                    <Box sx={styles.widget}>
                        <PopulationCoverageWidget />
                    </Box>
                    <Box sx={styles.widget}>
                        <DistrictsCoveredWidget />
                    </Box>
                    <Box sx={styles.widget}>
                        <CommoditiesWidget />
                    </Box>
                </ScenarioComparisonProvider>
            </Box>
        </PaperFullHeight>
    );
};
