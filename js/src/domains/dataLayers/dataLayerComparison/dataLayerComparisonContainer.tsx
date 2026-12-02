import React, { FC } from 'react';
import Box from '@mui/material/Box/Box';
import Stack from '@mui/material/Stack/Stack';
import { SxStyles } from 'Iaso/types/general';
import { useDataLayerComparisonContext } from '../contexts/DataLayerComparisonContext';
import { DataLayerMapWrapper } from '../dataLayerMap/DataLayerMapWrapper';

const styles = {
    stack: {
        maxHeight: '100%',
        overflow: 'auto',
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
        flex: '2 1 0',
        minWidth: 0,
    },
    items: {
        minHeight: 'calc(50% - .25rem)',
        height: 'calc(50% - .25rem)',
    },
} satisfies SxStyles;

export const DataLayerComparisonContainer: FC = ({}) => {
    const { orgUnits, comparisonMetricTypes, removeMetricFromComparison } =
        useDataLayerComparisonContext();
    return comparisonMetricTypes?.length <= 0 ? null : (
        <Stack direction="column" sx={styles.stack} gap={1}>
            {React.Children.toArray(
                comparisonMetricTypes.map((metricType, index) => (
                    <Box sx={styles.items}>
                        <DataLayerMapWrapper
                            orgUnits={orgUnits}
                            metricType={metricType}
                            small={true}
                            onRemove={() =>
                                removeMetricFromComparison(
                                    metricType?.id,
                                    index,
                                )
                            }
                        />
                    </Box>
                )),
            )}
        </Stack>
    );
};
