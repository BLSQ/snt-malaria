import { InterventionCostBreakdownLine } from './interventionCostBreakdownLine';

export type Intervention = {
    id: number;
    name: string;
    short_name: string;
    code: string;
    description: string;
    intervention_category: number;
    target_population: string[];
    grant: number | null;
    impact_ref?: string;
};

export type InterventionPayload = {
    id?: number;
    name: string;
    short_name: string;
    code: string;
    description: string;
    intervention_category: number | null;
};
export type InterventionDetails = {
    id: number;
    name: string;
    code: string;
    impact_ref: string;
    grant: number | null;
    cost_breakdown_lines: InterventionCostBreakdownLine[];
};

export type ImpactRefOption = {
    ref: string;
    label: string;
};

export type ImpactRefs = {
    refs: ImpactRefOption[];
};

export type InterventionUsageRule = {
    id: number;
    name: string;
    color: string;
    interventions: number[];
};

export type InterventionUsageScenario = {
    id: number;
    name: string;
    is_locked: boolean;
    rules: InterventionUsageRule[];
};
