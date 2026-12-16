import React, { FC, ReactNode } from 'react';
import Box from '@mui/material/Box/Box';
import Stack from '@mui/material/Stack/Stack';
import Tooltip from '@mui/material/Tooltip/Tooltip';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { WarningIndicatorIcon } from '../../../../components/WarningIndicatorIcon';
import { MESSAGES } from '../../../messages';
import {
    AffectedImpactIssue,
    formatImpactIssue,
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
} satisfies SxStyles;

const ImpactIssueDetails: FC<{ affected: AffectedImpactIssue }> = ({
    affected,
}) => {
    const { formatMessage } = useSafeIntl();
    const { issue } = affected;
    const districts = 'org_units' in issue ? issue.org_units : [];
    const hiddenDistrictCount = districts.length - MAX_LISTED_DISTRICTS;
    const listsDistricts =
        issue.kind === 'org_units_not_found' ||
        issue.kind === 'unmatched_intervention_mix';

    return (
        <Box>
            <Typography variant="body2">
                {formatImpactIssue(formatMessage, affected, 'costItems')}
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

export const ImpactIssuesList: FC<{
    affectedIssues: AffectedImpactIssue[];
}> = ({ affectedIssues }) => (
    <Stack gap={1}>
        {React.Children.toArray(
            affectedIssues.map(affected => (
                <ImpactIssueDetails affected={affected} />
            )),
        )}
    </Stack>
);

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
            <Tooltip title={<ImpactIssuesList affectedIssues={shownIssues} />}>
                <WarningIndicatorIcon />
            </Tooltip>
            {children}
        </Box>
    );
};
