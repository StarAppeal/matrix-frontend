import { isCompletePairingCode, normalizePairingCode, PAIRING_CODE_LENGTH } from './pairingCode';

describe('normalizePairingCode', () => {
    it.each(['k7f 2qx', 'K7F-2QX', ' k7f2qx ', 'k-7-f_2.q x'])('normalizes "%s" to K7F2QX', (input) => {
        expect(normalizePairingCode(input)).toBe('K7F2QX');
    });

    it('returns an empty string for input without alphanumerics', () => {
        expect(normalizePairingCode(' -_. ')).toBe('');
    });
});

describe('isCompletePairingCode', () => {
    it(`accepts exactly ${PAIRING_CODE_LENGTH} alphanumerics after normalization`, () => {
        expect(isCompletePairingCode('K7F-2QX')).toBe(true);
    });

    it('rejects codes that are too short or too long', () => {
        expect(isCompletePairingCode('K7F-2Q')).toBe(false);
        expect(isCompletePairingCode('K7F-2QXY')).toBe(false);
        expect(isCompletePairingCode('')).toBe(false);
    });
});
