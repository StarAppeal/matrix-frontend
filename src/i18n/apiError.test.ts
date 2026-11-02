import i18n from '@/src/i18n';
import { apiErrorMessage } from './apiError';

jest.mock('@/src/utils/secureStorage', () => ({
    LANGUAGE_KEY: 'language',
    storage: { getItem: jest.fn().mockResolvedValue(null), setItem: jest.fn() },
}));

beforeAll(async () => {
    await i18n.changeLanguage('en');
});

describe('apiErrorMessage', () => {
    it('prefers the translation of a known error code', () => {
        const msg = apiErrorMessage(
            { code: 'INVALID_CREDENTIALS', status: 401, message: 'raw' },
            'fallback',
        );
        expect(msg).toBe('Username or password is incorrect.');
    });

    it('uses the fallback when the code is unknown', () => {
        expect(apiErrorMessage({ code: 'NOPE', status: 401, message: 'raw' }, 'fallback')).toBe('fallback');
    });

    it('uses the fallback when there is no code', () => {
        expect(apiErrorMessage({ status: 500, message: 'raw' }, 'fallback')).toBe('fallback');
    });

    it('uses the status translation without a fallback', () => {
        expect(apiErrorMessage({ status: 404, message: 'raw' })).toBe('Not found.');
    });

    it('uses the backend message when code and status are unknown', () => {
        expect(apiErrorMessage({ status: 418, message: 'I am a teapot' })).toBe('I am a teapot');
    });

    it('falls back to common.error as last resort', () => {
        expect(apiErrorMessage({ message: '' })).toBe(i18n.t('common.error'));
        expect(i18n.t('common.error')).not.toBe('common.error');
    });

    it('translates into the active language', async () => {
        await i18n.changeLanguage('de');
        expect(apiErrorMessage({ code: 'INVALID_CREDENTIALS', message: '' })).toBe(
            i18n.t('apiErrors.codes.INVALID_CREDENTIALS'),
        );
        expect(i18n.t('apiErrors.codes.INVALID_CREDENTIALS')).not.toBe('Username or password is incorrect.');
        await i18n.changeLanguage('en');
    });
});
