import { alpha } from '@mui/material/styles';
import { theme } from './theme';

const { palette } = theme;
const ink = '#1F2B3D';

export const overrideColors = {
    overriddenBorder: palette.primary.main,
    overriddenBackground: palette.primary.light,
    overriddenHoverBackground: '#D1C4E9',
    overriddenText: '#5E35B1',
    rowHoverBackground: palette.action.hover,
    actionHoverBackground: alpha(palette.primary.main, 0.08),
    crosshairBackground: alpha(palette.primary.main, 0.03),
    hoveredCellBackground: alpha(palette.primary.main, 0.14),
    focusGlow: alpha(palette.primary.main, 0.16),
    progressFill: '#FAF7FD',
    zeroBorder: palette.error.main,
    zeroBackground: '#FFEBEE',
    inputBorder: alpha(ink, 0.23),
    controlBorder: alpha(ink, 0.12),
    mutedIcon: palette.text.secondary,
    notApplicableText: alpha(ink, 0.38),
    emptyDot: alpha(ink, 0.12),
    warningBackground: alpha(palette.warning.main, 0.12),
    warningText: palette.warning.dark,
};
