import {
    CountableImpactMetricKey,
    ImpactIssue,
} from '../../compareCustomize/types';
import { InterventionOrgUnit } from './interventionAssignments';

export type Budget = {
    year: number;
    total_cost: number;
    interventions: BudgetIntervention[];
    org_units_costs: BudgetOrgUnit[];
};

export type BudgetImpactIssue = (
    | ImpactIssue
    | { kind: 'no_impact_provider' | 'impact_provider_error' }
) & {
    cost_line_ids: number[];
};

export type BudgetOrgUnit = {
    org_unit_id: number;
    total_cost: number;
    interventions: BudgetIntervention[];
};

export type BudgetIntervention = {
    id: number;
    type: string;
    code: string;
    total_cost: number;
    cost_breakdown: BudgetInterventionCostLine[];
};

export type BudgetInterventionCostLine = {
    total_cost: number;
    quantity: number;
    category: string;
    name: string;
    id: number;
    unit_cost: number | null;
    cost_unit_name: string | null;
    conversion_factor: number | null;
    invert_conversion_factor: boolean;
    // Resolved name of the line's population layer (`population_layer.name`),
    // or null for fixed-cost lines that don't target a population.
    target_population: string | null;
    target_population_layer_id: number | null;
    impact_metric: CountableImpactMetricKey | null;
    impact_age_group: string | null;
    // Population the line's cost was computed against (0 when the line has
    // no population layer). Lines sharing a layer duplicate the same figure
    // rather than splitting it, so don't sum `population` across lines.
    population: number;
    // Whether this line scales with population (population * yearly_value *
    // conversion_ratio), as opposed to a fixed per-intervention cost.
    is_proportional: boolean;
    // The line's configured coverage ratio for this year (e.g. 0.78 for a
    // 78% bed-net coverage target). 0 for lines with no yearly assignment.
    yearly_value: number;
    buffer: number | null;
};

export enum InterventionCostCoverage {
    HUNDRED_PERCENT = 'hundred_percent',
    EIGHTY_PERCENT = 'eighty_percent',
}

export type BudgetCalculationRequest = {
    interventionId: number;
    orgUnits: InterventionOrgUnit[];
    coverage?: InterventionCostCoverage;
};

export type BudgetCalculationResponse = {
    scenario: number;
    results: Budget[];
    fixed_costs_prorated: boolean;
    impact_issues: BudgetImpactIssue[];
};

export type BudgetGrantYearCost = {
    year: number;
    total_cost: number;
};

export type BudgetGrantCost = {
    grant_id: number | null;
    name: string | null;
    short_name: string | null;
    amount: number | null;
    total_cost: number;
    yearly_costs: BudgetGrantYearCost[];
};

export type BudgetByGrantResponse = {
    scenario_id: number;
    grant_costs: BudgetGrantCost[];
};
