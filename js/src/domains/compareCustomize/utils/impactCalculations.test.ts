import { getChange } from './impactCalculations';

describe('getChange', () => {
    it('returns the difference in absolute mode', () => {
        expect(getChange({ baseline: 200, comparison: 150 }, 'absolute')).toBe(
            -50,
        );
    });

    it('returns the change as a fraction of the baseline in relative mode', () => {
        expect(getChange({ baseline: 200, comparison: 150 }, 'relative')).toBe(
            -0.25,
        );
    });

    it('measures a relative change against the size of a negative baseline', () => {
        expect(getChange({ baseline: -100, comparison: -50 }, 'relative')).toBe(
            0.5,
        );
    });

    it('has no relative change from a zero baseline', () => {
        expect(
            getChange({ baseline: 0, comparison: 10 }, 'relative'),
        ).toBeUndefined();
    });
});
