import i18n from '@/src/i18n';
import type { ApiError } from '@/src/services/RestService';

/**
 * Localized text for a failed API response: by error code, then HTTP status, then the
 * given fallback, and only as last resort the raw (English/German) backend message.
 */
export function apiErrorMessage(error: ApiError, fallback?: string): string {
    if (error.code && i18n.exists(`apiErrors.codes.${error.code}`)) {
        return i18n.t(`apiErrors.codes.${error.code}`);
    }
    if (fallback) return fallback;
    if (error.status && i18n.exists(`apiErrors.status.${error.status}`)) {
        return i18n.t(`apiErrors.status.${error.status}`);
    }
    return error.message || i18n.t('common.error');
}
