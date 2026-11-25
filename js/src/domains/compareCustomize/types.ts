export type ScenarioId = number | '';

export type ScenarioDisplay = {
    id: number;
    label: string;
    color: string;
};

export type ImpactMetricWithConfidenceInterval = {
    value: number | null;
    lower: number | null;
    upper: number | null;
};

export type OrgUnitRef = {
    org_unit_id: number;
    org_unit_name: string;
};

/**
 * Field names of metrics that come directly from the impact API response
 * (`ScenarioImpactMetrics`, `YearImpactMetrics`, `OrgUnitImpactMetrics`).
 * Use this when looking up values on impact payloads.
 */
export const ImpactMetricKey = {
    DirectDeaths: 'direct_deaths',
    Cases: 'number_cases',
    UncomplicatedCases: 'number_uncomplicated_cases',
    SevereCases: 'number_severe_cases',
    Incidence: 'incidence',
    UncomplicatedIncidence: 'uncomplicated_incidence',
    SevereIncidence: 'severe_incidence',
    PrevalenceRate: 'prevalence_rate',
} as const;

export type ImpactMetricKey =
    (typeof ImpactMetricKey)[keyof typeof ImpactMetricKey];

/** The metrics that count people, which a cost item can be driven by. */
export type CountableImpactMetricKey =
    | typeof ImpactMetricKey.Cases
    | typeof ImpactMetricKey.UncomplicatedCases
    | typeof ImpactMetricKey.SevereCases
    | typeof ImpactMetricKey.DirectDeaths;

/** Shared impact metric fields on scenario, year, and org-unit payloads. */
export type ImpactMetrics = {
    [K in ImpactMetricKey]: ImpactMetricWithConfidenceInterval;
};

/**
 * All metrics the UI can display, indexed for the unified MetricConfig registry
 * (see `useMetricConfig`). Superset of `ImpactMetricKey` plus metrics derived
 * from other sources (currently `OrgUnitTotalCost`, computed from the budget API).
 *
 * Use `MetricKey` for anything driven by `MetricConfig` (dropdown, formatter,
 * color direction). Use `ImpactMetricKey` when reading raw fields off impact
 * payloads.
 */
export const MetricKey = {
    ...ImpactMetricKey,
    OrgUnitTotalCost: 'org_unit_total_cost',
} as const;

export type MetricKey = (typeof MetricKey)[keyof typeof MetricKey];

export const IMPACT_METRIC_KEYS: readonly ImpactMetricKey[] =
    Object.values(ImpactMetricKey);

export type OrgUnitImpactMetrics = ImpactMetrics & {
    org_unit_id: number;
    org_unit_name: string;
};

export type YearImpactMetrics = ImpactMetrics & {
    year: number;
    org_units: OrgUnitImpactMetrics[];
};

export type ImpactProviderMeta = {
    provider_key: string;
    metric_annotations: Partial<Record<ImpactMetricKey, string>>;
    version: string | null;
    countable_metrics: CountableImpactMetricKey[];
};

export type InterventionRef = {
    id: number;
    name: string;
};

export type UnmatchedInterventionMix = {
    interventions: InterventionRef[];
    org_units: OrgUnitRef[];
};

export type InterventionWithoutImpactRef = {
    intervention: InterventionRef;
    org_units: OrgUnitRef[];
};

export type ScenarioImpactMetrics = ImpactMetrics & {
    scenario_id: number;
    by_year: YearImpactMetrics[];
    org_units: OrgUnitImpactMetrics[];
    org_units_not_found: OrgUnitRef[];
    unmatched_intervention_mixes: UnmatchedInterventionMix[];
    interventions_without_impact_ref: InterventionWithoutImpactRef[];
};

export type YearMode = 'range' | 'single';

export type DeltaMode = 'relative' | 'absolute';

export type CaseMode = 'cases' | 'incidence';

export type ScenarioYearRange = {
    scenario: ScenarioDisplay;
    yearRange: [number, number];
};

export type MatchWarningOrgUnit = OrgUnitRef & {
    scenarios: ScenarioDisplay[];
};

export type MatchWarningGroup = {
    key: string;
    interventionNames: string[];
    scenarios: ScenarioDisplay[];
    orgUnitNames: string[];
};

export type ImpactYearRange = {
    min_year: number | null;
    max_year: number | null;
};

export type ImpactAgeGroups = {
    age_groups: string[];
};

export const toNumericId = (id: ScenarioId): number | undefined =>
    id !== '' ? Number(id) : undefined;
