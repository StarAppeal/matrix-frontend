import { isBlankText, unsupportedCharacters } from './matrixText';

describe('unsupportedCharacters', () => {
    it('accepts ASCII and German umlauts', () => {
        expect(unsupportedCharacters('Grüße aus Köln, 20 °C!')).toEqual([]);
    });

    it('lists emoji and characters outside the fonts once each', () => {
        expect(unsupportedCharacters('Grüße 🎉 € 🎉 ²')).toEqual(['🎉', '€', '²']);
    });

    it('keeps multi-code-point emoji together', () => {
        expect(unsupportedCharacters('👍🏽')).toEqual(['👍🏽']);
    });
});

describe('isBlankText', () => {
    it('treats whitespace as blank', () => {
        expect(isBlankText('')).toBe(true);
        expect(isBlankText('   ')).toBe(true);
        expect(isBlankText(' a ')).toBe(false);
    });
});
