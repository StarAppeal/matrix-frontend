import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuthStore } from '@/src/stores/authStore';

export const FOREGROUND_REFRESH_MAX_AGE_MS = 10_000;

/**
 * Reloads the user (and with it the matrix state) when the app returns to the foreground,
 * so changes made elsewhere (Dev API, another device) show up. On web AppState follows tab visibility.
 */
export function useRefreshOnForeground() {
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (status) => {
            if (status !== 'active') return;
            useAuthStore.getState().refreshUser({ maxAgeMs: FOREGROUND_REFRESH_MAX_AGE_MS }).catch(() => {});
        });
        return () => subscription.remove();
    }, []);
}
