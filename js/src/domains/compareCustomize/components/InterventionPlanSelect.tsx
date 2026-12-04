import React, { FC, useCallback } from 'react';
import Box from '@mui/material/Box/Box';
import ListSubheader from '@mui/material/ListSubheader/ListSubheader';
import MenuItem from '@mui/material/MenuItem/MenuItem';
import Select, { SelectProps } from '@mui/material/Select/Select';
import { SelectChangeEvent } from '@mui/material/Select/SelectInput';
import { useSafeIntl } from 'bluesquare-components';
import { SxStyles } from 'Iaso/types/general';
import {
    OPTION_MENU_MIN_WIDTH,
    optionMenuStyles,
} from '../../../components/optionMenuStyles';
import { MESSAGES } from '../../messages';
import { InterventionPlanOptionGroup, ScenarioDisplay } from '../types';
import { ALL_INTERVENTIONS_ID } from '../utils/constants';
import { ScenarioDots } from './ScenarioDots';

type Props = {
    value: number;
    groups: InterventionPlanOptionGroup[];
    scenarios: ScenarioDisplay[];
    disabled: boolean;
    onChange: (value: number) => void;
};

const styles = {
    select: {
        width: 240,
        '& .MuiSelect-select': {
            display: 'flex',
            alignItems: 'center',
            gap: 1,
        },
    },
    label: {
        flexGrow: 1,
        minWidth: 0,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    paper: {
        ...optionMenuStyles.paper,
        width: OPTION_MENU_MIN_WIDTH,
        maxHeight: 520,
    },
    option: {
        ...optionMenuStyles.option,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        '&.Mui-selected': {
            color: 'primary.main',
        },
    },
} satisfies SxStyles;

const menuProps: SelectProps['MenuProps'] = {
    slotProps: { paper: { sx: styles.paper } },
    MenuListProps: { sx: optionMenuStyles.list },
};

export const InterventionPlanSelect: FC<Props> = ({
    value,
    groups,
    scenarios,
    disabled,
    onChange,
}) => {
    const { formatMessage } = useSafeIntl();

    const handleChange = useCallback(
        (event: SelectChangeEvent<number>) => onChange(Number(event.target.value)),
        [onChange],
    );

    return (
        <Select
            size="small"
            value={value}
            onChange={handleChange}
            disabled={disabled}
            sx={styles.select}
            MenuProps={menuProps}
        >
            <MenuItem value={ALL_INTERVENTIONS_ID} sx={styles.option}>
                {formatMessage(MESSAGES.allInterventions)}
            </MenuItem>
            {groups.map(group => [
                <ListSubheader
                    key={`group-${group.id}`}
                    sx={optionMenuStyles.groupLabel}
                >
                    {group.label}
                </ListSubheader>,
                ...group.options.map(option => (
                    <MenuItem
                        key={option.id}
                        value={option.id}
                        title={option.label}
                        sx={styles.option}
                    >
                        <Box component="span" sx={styles.label}>
                            {option.label}
                        </Box>
                        <ScenarioDots
                            scenarios={scenarios}
                            deployedScenarioIds={option.scenarioIds}
                        />
                    </MenuItem>
                )),
            ])}
        </Select>
    );
};
