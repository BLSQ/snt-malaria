import React, { FC, ReactNode } from 'react';
import WarningIcon from '@mui/icons-material/Warning';
import Box from '@mui/material/Box/Box';
import Stack from '@mui/material/Stack/Stack';
import Tooltip from '@mui/material/Tooltip/Tooltip';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { MESSAGES } from '../../../messages';
import {
    AffectedImpactIssue,
    formatYearRange,
    formatYears,
    getAffectedImpactIssuesInYear,
} from '../../libs/impact-issues';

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
    issueTitle: { fontWeight: 'medium' },
} satisfies SxStyles;

const ImpactIssueDetails: FC<{ affected: AffectedImpactIssue }> = ({
    affected: { issue, years },
}) => {
    const { formatMessage } = useSafeIntl();
    const formatDistricts = (districts: string[]) => {
        const listed = districts.slice(0, MAX_LISTED_DISTRICTS).join(', ');
        const hiddenCount = districts.length - MAX_LISTED_DISTRICTS;
        return hiddenCount > 0
            ? `${listed} ${formatMessage(MESSAGES.impactWarningMoreDistricts, { count: hiddenCount })}`
            : listed;
    };

    let title: string;
    let details: string | undefined;
    switch (issue.kind) {
        case 'no_impact_provider':
            title = formatMessage(MESSAGES.noImpactProviderConfigured);
            break;
        case 'impact_provider_error':
            title = formatMessage(MESSAGES.impactWarningProviderError);
            break;
        case 'years_not_covered':
            title = formatMessage(MESSAGES.impactWarningYearsNotCovered, {
                years: formatYears(years),
            });
            details = issue.covered_years
                ? formatMessage(MESSAGES.impactWarningCoveredYears, {
                      years: formatYearRange(issue.covered_years),
                  })
                : formatMessage(MESSAGES.impactWarningNoImpactData);
            break;
        case 'org_units_not_found':
            title = formatMessage(MESSAGES.orgUnitsNotFoundTitle, {
                count: issue.org_units.length,
            });
            details = formatDistricts(
                issue.org_units.map(orgUnit => orgUnit.org_unit_name),
            );
            break;
        default:
            title = formatMessage(
                issue.kind === 'unmatched_intervention_mix'
                    ? MESSAGES.impactWarningUnmatchedMix
                    : MESSAGES.impactWarningWithoutImpactRef,
                {
                    interventions: issue.interventions
                        .map(intervention => intervention.name)
                        .join(' + '),
                },
            );
            details = formatDistricts(
                issue.org_units.map(orgUnit => orgUnit.org_unit_name),
            );
    }

    return (
        <Box>
            <Typography variant="body2" sx={styles.issueTitle}>
                {title}
            </Typography>
            {details && (
                <Typography variant="caption" component="div">
                    {details}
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
