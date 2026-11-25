import { CountableImpactMetricKey } from '../../compareCustomize/types';

export type InterventionCostBreakdownLine = {
    name: string;
    category: string;
    category_label: string;
    unit_type: string;
    unit_type_label: string;
    unit_cost: number;
    id: number;
    intervention: number;
    population_layer: number | null;
    population_layer_label: string | null;
    impact_metric: CountableImpactMetricKey | null;
    impact_age_group: string | null;
    is_proportional: boolean;
    conversion_factor: number | string;
    invert_conversion_factor: boolean;
    // Percentage for population-based items, yearly quantity for fixed items.
    coverage: number | string;
    // Percentage, unlike the budget settings multiplier.
    buffer: number | string | null;
};

export type InterventionCostBreakdownLinePayload = Omit<
    InterventionCostBreakdownLine,
    'id' | 'category_label' | 'unit_type_label' | 'population_layer_label'
> & { id?: number };
