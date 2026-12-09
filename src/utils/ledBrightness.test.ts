import { brightnessToPwm, displayBrightnessFactor } from './ledBrightness';

describe('brightnessToPwm', () => {
    it('matches the controller curve', () => {
        expect(brightnessToPwm(0)).toBe(0);
        expect(brightnessToPwm(1)).toBe(1);
        expect(brightnessToPwm(50)).toBe(63);
        expect(brightnessToPwm(100)).toBe(255);
    });

    it('clamps out-of-range values', () => {
        expect(brightnessToPwm(250)).toBe(255);
        expect(brightnessToPwm(-5)).toBe(0);
    });
});

describe('displayBrightnessFactor', () => {
    it('stays between a quarter and full', () => {
        expect(displayBrightnessFactor(0)).toBe(0.25);
        expect(displayBrightnessFactor(100)).toBe(1);
    });

    it('grows with the percentage', () => {
        const factors = [10, 30, 50, 70, 90].map(displayBrightnessFactor);
        expect([...factors].sort((a, b) => a - b)).toEqual(factors);
    });

    it('shows half brightness as clearly lit, not greyed out', () => {
        expect(displayBrightnessFactor(50)).toBeGreaterThan(0.6);
    });
});
