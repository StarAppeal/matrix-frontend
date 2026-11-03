import de from './locales/de.json';
import en from './locales/en.json';

const flatten = (obj: Record<string, unknown>, prefix = ''): string[] =>
    Object.entries(obj).flatMap(([key, value]) =>
        value !== null && typeof value === 'object'
            ? flatten(value as Record<string, unknown>, `${prefix}${key}.`)
            : [`${prefix}${key}`],
    );

describe('locales', () => {
    const enKeys = flatten(en);
    const deKeys = flatten(de);

    it('has no keys missing in de', () => {
        expect(enKeys.filter((k) => !deKeys.includes(k))).toEqual([]);
    });

    it('has no keys missing in en', () => {
        expect(deKeys.filter((k) => !enKeys.includes(k))).toEqual([]);
    });
});
