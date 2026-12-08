import React, { FC, useCallback, useState } from 'react';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import Box from '@mui/material/Box/Box';
import { ClickAwayListener } from '@mui/material/ClickAwayListener/ClickAwayListener';
import Link from '@mui/material/Link/Link';
import MenuItem from '@mui/material/MenuItem/MenuItem';
import MenuList from '@mui/material/MenuList/MenuList';
import Popover from '@mui/material/Popover/Popover';
import type { Theme } from '@mui/material/styles';
import { IconButton, useSafeIntl } from 'bluesquare-components';
import { useNavigate } from 'react-router-dom';
import { DisplayIfUserHasPerm } from 'Iaso/components/DisplayIfUserHasPerm';
import TopBar from 'Iaso/components/nav/TopBarComponent';
import { SxStyles } from 'Iaso/types/general';
import {
    ContentsContainer,
    PageContainer,
} from '../../components/styledComponents';

import { exportScenarioAPIPath } from '../../constants/api-urls';
import * as Permission from '../../constants/permissions';
import { baseUrls } from '../../constants/urls';
import { MESSAGES } from '../messages';
import { ImportScenarioModal } from './components/ImportScenario';
import { OptimizeForBudgetModal } from './components/OptimizeForBudgetModal';
import { ScenarioComponent } from './components/Scenario';
import { CreateScenarioModal } from './components/ScenarioModal';
import { useGetScenarios } from './hooks/useGetScenarios';
import { Scenario } from './types';

const styles: SxStyles = {
    buttonsBox: (theme: Theme) => ({
        display: 'flex',
        justifyContent: 'end',
        alignItems: 'right',
        width: '100%',
        marginBottom: theme.spacing(4),
        gap: 2,
    }),
    moreButton: {
        paddingLeft: 1,
        paddingRight: 1,
    },
};

export const Scenarios: FC = () => {
    const { formatMessage } = useSafeIntl();
    const navigate = useNavigate();
    const { data: scenarios, isLoading } = useGetScenarios();
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const anchorRef = React.useRef<HTMLDivElement>(null);

    const redirectToScenario = useCallback(
        (scenarioId: number | false) => {
            if (scenarioId) {
                navigate(`/${baseUrls.planning}/scenarioId/${scenarioId}`);
            }
        },
        [navigate],
    );

    const togglePopover = () => {
        setIsOpen(!isOpen);
    };

    const handleClose = (event: Event) => {
        if (
            anchorRef.current &&
            anchorRef.current.contains(event.target as HTMLElement)
        ) {
            return;
        }

        setIsOpen(false);
    };

    return (
        <>
            <TopBar title={formatMessage(MESSAGES.title)} disableShadow />
            <PageContainer>
                <ContentsContainer>
                    <DisplayIfUserHasPerm
                        permissions={[
                            Permission.SCENARIO_BASIC_WRITE,
                            Permission.SCENARIO_FULL_WRITE,
                        ]}
                    >
                        <Box sx={styles.buttonsBox}>
                            <OptimizeForBudgetModal
                                onOptimized={redirectToScenario}
                                iconProps={{}}
                            />
                            <CreateScenarioModal
                                onClose={redirectToScenario}
                                iconProps={{}}
                            />
                            <Box ref={anchorRef}>
                                <IconButton
                                    overrideIcon={MoreHorizIcon}
                                    onClick={togglePopover}
                                    tooltipMessage={MESSAGES.more}
                                ></IconButton>
                            </Box>
                            <Popover
                                id="import_scenario"
                                open={isOpen}
                                anchorEl={anchorRef.current}
                                anchorOrigin={{
                                    vertical: 'bottom',
                                    horizontal: 'right',
                                }}
                                transformOrigin={{
                                    vertical: 'top',
                                    horizontal: 'right',
                                }}
                            >
                                <ClickAwayListener onClickAway={handleClose}>
                                    <MenuList>
                                        <ImportScenarioModal
                                            iconProps={{}}
                                            onClose={() => setIsOpen(false)}
                                        />
                                        <MenuItem
                                            component={Link}
                                            href={exportScenarioAPIPath}
                                        >
                                            {formatMessage(
                                                MESSAGES.downloadCSVTemplate,
                                            )}
                                        </MenuItem>
                                    </MenuList>
                                </ClickAwayListener>
                            </Popover>
                        </Box>
                    </DisplayIfUserHasPerm>

                    {isLoading && <p>{formatMessage(MESSAGES.loading)}</p>}
                    {!isLoading &&
                        scenarios &&
                        scenarios.map((scenario: Scenario) => (
                            <ScenarioComponent
                                key={scenario.id}
                                scenario={scenario}
                            />
                        ))}
                </ContentsContainer>
            </PageContainer>
        </>
    );
};
