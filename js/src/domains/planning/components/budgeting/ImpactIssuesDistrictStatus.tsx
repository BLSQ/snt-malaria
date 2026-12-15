import React, { FC } from 'react';
import Box from '@mui/material/Box/Box';
import Typography from '@mui/material/Typography/Typography';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import { WarningIndicatorIcon } from '../../../../components/WarningIndicatorIcon';
import { overrideColors } from '../../../../constants/overrideColors';
import {
    AffectedImpactIssue,
    affectsOrgUnit,
    formatImpactIssue,
} from '../../libs/impact-issues';

const styles = {
    status: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1,
        padding: '8px 10px',
        borderRadius: theme => `${theme.shape.borderRadius * 2}px`,
        backgroundColor: overrideColors.warningBackground,
        color: overrideColors.warningText,
    },
    icon: {
        display: 'flex',
        mt: '1px',
    },
} satisfies SxStyles;

type Props = {
    affectedIssues: AffectedImpactIssue[];
    orgUnitId: number;
};

export const ImpactIssuesDistrictStatus: FC<Props> = ({
    affectedIssues,
    orgUnitId,
}) => {
    const { formatMessage } = useSafeIntl();
    return (
        <>
            {React.Children.toArray(
                affectedIssues
                    .filter(affected =>
                        affectsOrgUnit(affected.issue, orgUnitId),
                    )
                    .map(affected => (
                        <Box sx={styles.status}>
                            <Box component="span" sx={styles.icon}>
                                <WarningIndicatorIcon size={18} />
                            </Box>
                            <Typography variant="caption">
                                {formatImpactIssue(
                                    formatMessage,
                                    affected,
                                    'district',
                                )}
                            </Typography>
                        </Box>
                    )),
            )}
        </>
    );
};
