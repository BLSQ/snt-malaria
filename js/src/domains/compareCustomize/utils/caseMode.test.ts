import { describe, expect, it } from 'vitest';
import { MetricKey } from '../types';
import { isShownInCaseMode } from './caseMode';

describe('isShownInCaseMode', () => {
    it('shows case counts and hides incidences in cases mode', () => {
        expect(isShownInCaseMode(MetricKey.SevereCases, 'cases')).toBe(true);
        expect(isShownInCaseMode(MetricKey.SevereIncidence, 'cases')).toBe(
            false,
        );
    });

    it('shows incidences and hides case counts in incidence mode', () => {
        expect(isShownInCaseMode(MetricKey.Incidence, 'incidence')).toBe(true);
        expect(isShownInCaseMode(MetricKey.Cases, 'incidence')).toBe(false);
    });

    it('shows metrics without a case counterpart in both modes', () => {
        expect(isShownInCaseMode(MetricKey.DirectDeaths, 'incidence')).toBe(
            true,
        );
        expect(isShownInCaseMode(MetricKey.PrevalenceRate, 'cases')).toBe(true);
    });
});
