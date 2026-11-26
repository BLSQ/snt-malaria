import React, { FC, ReactNode } from 'react';
import WarningIcon from '@mui/icons-material/Warning';
import Box from '@mui/material/Box/Box';
import Stack from '@mui/material/Stack/Stack';
import Tooltip from '@mui/material/Tooltip/Tooltip';
import Typography from '@mui/material/Typography/Typography';
import { IntlMessage, useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import {
    formatYearRange,
    formatYears,
} from '../../../compareCustomize/utils/yearRange';
import { MESSAGES } from '../../../messages';
import {
    AffectedImpactIssue,
    getAffectedImpactIssuesInYear,
    getCoveredYearRange,
} from '../../libs/impact-issues';
import { BudgetImpactIssue } from '../../types/budget';

type Props = {
    affectedIssues: AffectedImpactIssue[];
    /** Omitted for a total over all years. */
    year?: number;
    children: ReactNode;
};

const MAX_LISTED_DISTRICTS = 8;

const styles = {
    cost: { display: 'inline-flex', alignItems: 'center', gap: 0.5 },
    icon: { fontSize: 16, color: 'warning.main' },
} satisfies SxStyles;

const getIssueMessage = (issue: BudgetImpactIssue): IntlMessage => {
    switch (issue.kind) {
        case 'no_impact_provider':
            return MESSAGES.impactIssueNoProvider;
        case 'impact_provider_error':
            return MESSAGES.impactIssueProviderError;
        case 'years_not_covered':
            return getCoveredYearRange(issue)
                ? MESSAGES.impactIssueYearsNotCovered
                : MESSAGES.impactIssueNoImpactData;
        case 'org_units_not_found':
            return MESSAGES.impactIssueOrgUnitsNotFound;
        case 'unmatched_intervention_mix':
            return MESSAGES.impactIssueUnmatchedMix;
        case 'intervention_without_impact_ref':
            return MESSAGES.impactIssueWithoutImpactRef;
    }
};

const ImpactIssueDetails: FC<{ affected: AffectedImpactIssue }> = ({
    affected,
}) => {
    const { formatMessage } = useSafeIntl();
    const { issue, years, costItems } = affected;
    const coveredRange =
        issue.kind === 'years_not_covered'
            ? getCoveredYearRange(issue)
            : undefined;
    const districts = 'org_units' in issue ? issue.org_units : [];
    const hiddenDistrictCount = districts.length - MAX_LISTED_DISTRICTS;
    const listsDistricts =
        issue.kind === 'org_units_not_found' ||
        issue.kind === 'unmatched_intervention_mix';

    return (
        <Box>
            <Typography variant="body2">
                {formatMessage(getIssueMessage(issue), {
                    costItems: costItems.join(', '),
                    itemCount: costItems.length,
                    districtCount: districts.length,
                    years: formatYears(years),
                    coveredYears: coveredRange
                        ? formatYearRange(coveredRange)
                        : '',
                    interventions:
                        'interventions' in issue
                            ? issue.interventions
                                  .map(intervention => intervention.name)
                                  .join(' + ')
                            : '',
                })}
            </Typography>
            {listsDistricts && (
                <Typography variant="caption" component="div">
                    {districts
                        .slice(0, MAX_LISTED_DISTRICTS)
                        .map(orgUnit => orgUnit.org_unit_name)
                        .join(', ')}
                    {hiddenDistrictCount > 0 &&
                        ` ${formatMessage(MESSAGES.impactIssueMoreDistricts, { count: hiddenDistrictCount })}`}
                </Typography>
            )}
        </Box>
    );
};

export const ImpactIssuesIndicator: FC<Props> = ({
    affectedIssues,
    year,
    children,
}) => {
    const shownIssues =
        year === undefined
            ? affectedIssues
            : getAffectedImpactIssuesInYear(affectedIssues, year);
    if (shownIssues.length === 0) {
        return <>{children}</>;
    }
    return (
        <Box component="span" sx={styles.cost}>
            <Tooltip
                title={
                    <Stack gap={1}>
                        {React.Children.toArray(
                            shownIssues.map(affected => (
                                <ImpactIssueDetails affected={affected} />
                            )),
                        )}
                    </Stack>
                }
            >
                <WarningIcon sx={styles.icon} />
            </Tooltip>
            {children}
        </Box>
    );
};
