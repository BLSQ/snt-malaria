import GroupsIcon from '@mui/icons-material/Groups';
import InsightsIcon from '@mui/icons-material/Insights';
import NumbersIcon from '@mui/icons-material/Numbers';
import { useSafeIntl } from 'bluesquare-components';
import { DropdownOptions } from 'Iaso/types/utils';
import { pluralize } from '../../../utils/pluralize';
import { MESSAGES } from '../../messages';
import { InterventionCostBreakdownLine } from '../types';

type FormatMessage = ReturnType<typeof useSafeIntl>['formatMessage'];

export type CostDriver = 'population' | 'impact' | 'fixed';

export const getCostDriver = ({
    is_proportional,
    impact_metric,
}: Pick<
    InterventionCostBreakdownLine,
    'is_proportional' | 'impact_metric'
>): CostDriver => {
    if (!is_proportional) {
        return 'fixed';
    }
    return impact_metric ? 'impact' : 'population';
};

export const COST_DRIVER_ICONS: Record<CostDriver, typeof GroupsIcon> = {
    population: GroupsIcon,
    impact: InsightsIcon,
    fixed: NumbersIcon,
};

export const COST_ITEM_DRIVER_MESSAGES = {
    population: MESSAGES.costItemProportionalLabel,
    impact: MESSAGES.costItemImpactLabel,
    fixed: MESSAGES.costItemFixedLabel,
} satisfies Record<CostDriver, unknown>;

export const COST_LINE_DRIVER_MESSAGES = {
    population: {
        label: MESSAGES.budgetingCostLineProportionalLabel,
        description: MESSAGES.budgetingCostLineProportionalTooltip,
    },
    impact: {
        label: MESSAGES.budgetingCostLineImpactLabel,
        description: MESSAGES.budgetingCostLineImpactTooltip,
    },
    fixed: {
        label: MESSAGES.budgetingCostLineFixedLabel,
        description: MESSAGES.budgetingCostLineFixedTooltip,
    },
} satisfies Record<CostDriver, unknown>;

// "Item" is the seeded default unit; accounts that renamed or removed it
// fall back to their first unit.
const DEFAULT_COST_UNIT_LABEL = 'Item';

export const getDefaultCostUnitType = (
    costUnitTypeOptions: DropdownOptions<string>[],
): DropdownOptions<string> | undefined =>
    costUnitTypeOptions.find(
        option => option.label === DEFAULT_COST_UNIT_LABEL,
    ) ?? costUnitTypeOptions[0];

export const formatConversionDirection = (
    formatMessage: FormatMessage,
    unitLabel: string,
    conversionFactor: number | string,
    isInverted: boolean,
    isImpactDriven = false,
): string => {
    if (isInverted) {
        return formatMessage(
            isImpactDriven
                ? MESSAGES.budgetingCostLineCasesPerUnit
                : MESSAGES.budgetingCostLinePeoplePerUnit,
            { unit: unitLabel },
        );
    }
    return formatMessage(
        isImpactDriven
            ? MESSAGES.budgetingCostLineUnitPerCase
            : MESSAGES.budgetingCostLineUnitPerPeople,
        { unit: pluralize(unitLabel, Number(conversionFactor) || 1) },
    );
};

/** Coverage is a percentage for population-based items and a yearly quantity for fixed items. */
export const getDefaultCoverage = (isProportional: boolean) =>
    isProportional ? 100 : 1;
