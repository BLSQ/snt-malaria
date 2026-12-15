import React, {
    createContext,
    Dispatch,
    SetStateAction,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { OrgUnit } from 'Iaso/domains/orgUnits/types/orgUnit';
import { SidePanelProvider } from '../../../components/sidePanel/SidePanelProvider';
import { useGetBudgetSettings } from '../../../hooks/useGetBudgetSettings';
import { MetricTypeCategory } from '../../dataLayers/types/metrics';
import { InterventionCategory } from '../../interventions/types';
import { sortByStringProp } from '../../planning/libs/list-utils';
import { Scenario } from '../../scenarios/types';
import type { ExtraSlotState } from '../components/comparisonTab/useComparisonSlots';
import { useImpactIssueCostItems } from '../hooks/useImpactIssueCostItems';
import {
    AffectedImpactIssue,
    getAffectedImpactIssues,
    getImpactIssueYears,
    ImpactIssueYears,
} from '../libs/impact-issues';
import { getScenarioYears } from '../libs/override-utils';
import { Budget, BudgetImpactIssue } from '../types/budget';
import {
    InterventionAssignmentResponse,
    InterventionPlan,
} from '../types/interventionAssignments';
import { PlanningTab } from '../types/planningTab';
import { ScenarioRule } from '../types/scenarioRule';

type PlanningContextType = {
    scenarioId: number;
    scenario?: Scenario;
    scenarioYears: number[];
    displayOrgUnitId?: number;
    canEditScenario: boolean; // This is oriented user, does he have the necessary permissions to edit the scenario
    isScenarioEditable: boolean; // This is oriented scenario, is it locked or not, if it's locked it can't be edited even if the user has permissions
    isEditing: boolean;
    editingRule: ScenarioRule | undefined;
    isDuplicatingRule: boolean;
    orgUnits: OrgUnit[];
    metricTypeCategories: MetricTypeCategory[];
    interventionCategories: InterventionCategory[];
    interventionAssignments: InterventionAssignmentResponse[];
    interventionPlans: InterventionPlan[];
    budgets: Budget[];
    impactIssueYears: ImpactIssueYears[];
    /** Every issue of the budget, naming the cost items it affects with their intervention. */
    affectedBudgetIssues: AffectedImpactIssue[];
    currency: string;
    startEditingRule: (rule?: ScenarioRule) => void;
    startDuplicatingRule: (rule: ScenarioRule) => void;
    stopEditingRule: () => void;
    activeTab: PlanningTab;
    setActiveTab: (tab: PlanningTab) => void;
    focusedOverrideInterventionId: number | undefined;
    /** Increments on every focusOverride call, so focusing the same intervention again re-triggers it. */
    overrideFocusRequest: number;
    focusOverride: (interventionId: number) => void;
    selectOverride: (interventionId: number) => void;
    mapLayerMetricTypeId: number | undefined;
    setMapLayerMetricTypeId: (metricTypeId: number | undefined) => void;
    criterionPreviewMetricTypeId: number | undefined;
    showCriterionPreview: (metricTypeId: number) => void;
    hideCriterionPreview: (metricTypeId: number) => void;
    overridesTabContainer: HTMLElement | null;
    setOverridesTabContainer: (element: HTMLElement | null) => void;
    // Comparison tab's slot selection, kept here (rather than local to the
    // tab) so it survives switching away from and back to the tab. Reset
    // whenever scenarioId changes, see the effect below.
    comparisonCurrentYear: number | undefined;
    setComparisonCurrentYear: Dispatch<SetStateAction<number | undefined>>;
    comparisonExtraSlots: ExtraSlotState[];
    setComparisonExtraSlots: Dispatch<SetStateAction<ExtraSlotState[]>>;
};

const keepListTab = (tab: PlanningTab): PlanningTab =>
    tab === 'list' ? 'list' : 'map';

const PlanningContext = createContext<PlanningContextType>({
    scenarioId: 0,
    scenario: undefined,
    scenarioYears: [],
    displayOrgUnitId: undefined,
    canEditScenario: false,
    isScenarioEditable: false,
    isEditing: false,
    editingRule: undefined,
    isDuplicatingRule: false,
    orgUnits: [],
    metricTypeCategories: [],
    interventionCategories: [],
    interventionAssignments: [],
    interventionPlans: [],
    budgets: [],
    impactIssueYears: [],
    affectedBudgetIssues: [],
    currency: '',
    startEditingRule: () => {},
    startDuplicatingRule: () => {},
    stopEditingRule: () => {},
    activeTab: 'map',
    setActiveTab: () => {},
    focusedOverrideInterventionId: undefined,
    overrideFocusRequest: 0,
    focusOverride: () => {},
    selectOverride: () => {},
    mapLayerMetricTypeId: undefined,
    setMapLayerMetricTypeId: () => {},
    criterionPreviewMetricTypeId: undefined,
    showCriterionPreview: () => {},
    hideCriterionPreview: () => {},
    overridesTabContainer: null,
    setOverridesTabContainer: () => {},
    comparisonCurrentYear: undefined,
    setComparisonCurrentYear: () => {},
    comparisonExtraSlots: [],
    setComparisonExtraSlots: () => {},
});

export const usePlanningContext = () => useContext(PlanningContext);

export const PlanningProvider = ({
    scenarioId,
    scenario,
    displayOrgUnitId,
    canEditScenario,
    orgUnits,
    metricTypeCategories,
    interventionCategories,
    interventionAssignments,
    budgets,
    budgetImpactIssues,
    children,
}: {
    scenarioId: number;
    scenario?: Scenario;
    displayOrgUnitId?: number;
    canEditScenario: boolean;
    orgUnits: OrgUnit[];
    metricTypeCategories: MetricTypeCategory[];
    interventionCategories: InterventionCategory[];
    interventionAssignments: InterventionAssignmentResponse[];
    budgets: Budget[];
    budgetImpactIssues: BudgetImpactIssue[];
    children: React.ReactNode;
}) => {
    const [interventionPlans, setInterventionPlans] = useState<
        InterventionPlan[]
    >([]);
    const isScenarioEditable = scenario
        ? !scenario.is_locked && canEditScenario
        : canEditScenario;

    const scenarioYears = useMemo(() => getScenarioYears(scenario), [scenario]);

    const impactIssueYears = useMemo(
        () =>
            getImpactIssueYears(
                budgetImpactIssues,
                budgets.map(budget => budget.year),
            ),
        [budgetImpactIssues, budgets],
    );
    const impactIssueCostItems = useImpactIssueCostItems(
        interventionCategories,
    );
    const affectedBudgetIssues = useMemo(
        () => getAffectedImpactIssues(impactIssueYears, impactIssueCostItems),
        [impactIssueYears, impactIssueCostItems],
    );
    const { data: budgetSettings } = useGetBudgetSettings();
    const currency = budgetSettings?.local_currency ?? '';

    useEffect(() => {
        const plans = new Map<number, InterventionPlan>();
        interventionAssignments.forEach(assignment => {
            const intervention = plans.get(assignment.intervention.id) || {
                intervention: assignment.intervention,
                name: assignment.intervention.name,
                org_units: [],
            };
            intervention.org_units.push({
                id: assignment.org_unit.id,
                name: assignment.org_unit.name,
                intervention_assignment_id: assignment.id,
            });
            plans.set(assignment.intervention.id, intervention);
        });
        setInterventionPlans(
            plans ? sortByStringProp(Array.from(plans.values()), 'name') : [],
        );
    }, [interventionAssignments, setInterventionPlans]);

    const [activeTab, setActiveTab] = useState<PlanningTab>('map');
    // Locked scenarios open on the summary tab, on first load only.
    const didInitActiveTab = useRef(false);
    useEffect(() => {
        if (scenario && !didInitActiveTab.current) {
            didInitActiveTab.current = true;
            if (scenario.is_locked) {
                setActiveTab('summary');
            }
        }
    }, [scenario]);

    const [focusedOverrideInterventionId, setFocusedOverrideInterventionId] =
        useState<number | undefined>();
    const [overrideFocusRequest, setOverrideFocusRequest] = useState(0);
    const [mapLayerMetricTypeId, setMapLayerMetricTypeId] = useState<
        number | undefined
    >();
    const [criterionPreviewMetricTypeId, setCriterionPreviewMetricTypeId] =
        useState<number | undefined>();
    const focusOverride = useCallback((interventionId: number) => {
        setFocusedOverrideInterventionId(interventionId);
        setOverrideFocusRequest(request => request + 1);
        setCriterionPreviewMetricTypeId(undefined);
        setActiveTab('overrides');
    }, []);

    const showCriterionPreview = useCallback((metricTypeId: number) => {
        setCriterionPreviewMetricTypeId(metricTypeId);
        setActiveTab('map');
    }, []);

    const hideCriterionPreview = useCallback(
        (metricTypeId: number) =>
            setCriterionPreviewMetricTypeId(current =>
                current === metricTypeId ? undefined : current,
            ),
        [],
    );

    const [overridesTabContainer, setOverridesTabContainer] =
        useState<HTMLElement | null>(null);

    const [ruleForm, setRuleForm] = useState<
        { rule?: ScenarioRule; isDuplicate: boolean } | undefined
    >();
    const isEditing = ruleForm !== undefined;
    const editingRule = ruleForm?.rule;
    const isDuplicatingRule = ruleForm?.isDuplicate ?? false;
    const startEditingRule = useCallback((rule?: ScenarioRule) => {
        setRuleForm({ rule, isDuplicate: false });
        setActiveTab(keepListTab);
    }, []);
    const startDuplicatingRule = useCallback((rule: ScenarioRule) => {
        setRuleForm({ rule, isDuplicate: true });
        setActiveTab(keepListTab);
    }, []);
    const stopEditingRule = useCallback(() => {
        setRuleForm(undefined);
        setFocusedOverrideInterventionId(undefined);
        setMapLayerMetricTypeId(undefined);
        setCriterionPreviewMetricTypeId(undefined);
        setActiveTab(keepListTab);
    }, []);

    const [comparisonCurrentYear, setComparisonCurrentYear] = useState<
        number | undefined
    >(undefined);
    const [comparisonExtraSlots, setComparisonExtraSlots] = useState<
        ExtraSlotState[]
    >([]);
    const previousScenarioIdRef = useRef(scenarioId);
    useEffect(() => {
        if (previousScenarioIdRef.current !== scenarioId) {
            previousScenarioIdRef.current = scenarioId;
            setComparisonCurrentYear(undefined);
            setComparisonExtraSlots([]);
        }
    }, [scenarioId]);

    return (
        <PlanningContext.Provider
            value={{
                scenarioId,
                scenario,
                scenarioYears,
                displayOrgUnitId,
                canEditScenario,
                isScenarioEditable,
                orgUnits,
                metricTypeCategories,
                interventionCategories,
                interventionAssignments,
                interventionPlans,
                isEditing,
                editingRule,
                isDuplicatingRule,
                budgets,
                impactIssueYears,
                affectedBudgetIssues,
                currency,
                startEditingRule,
                startDuplicatingRule,
                stopEditingRule,
                activeTab,
                setActiveTab,
                focusedOverrideInterventionId,
                overrideFocusRequest,
                focusOverride,
                selectOverride: setFocusedOverrideInterventionId,
                mapLayerMetricTypeId,
                setMapLayerMetricTypeId,
                criterionPreviewMetricTypeId,
                showCriterionPreview,
                hideCriterionPreview,
                overridesTabContainer,
                setOverridesTabContainer,
                comparisonCurrentYear,
                setComparisonCurrentYear,
                comparisonExtraSlots,
                setComparisonExtraSlots,
            }}
        >
            <SidePanelProvider
                defaultOpen={!scenario?.is_locked}
                locked={isEditing}
            >
                {children}
            </SidePanelProvider>
        </PlanningContext.Provider>
    );
};
