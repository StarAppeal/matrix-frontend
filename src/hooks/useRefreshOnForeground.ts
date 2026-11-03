import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useAuthStore } from '@/src/stores/authStore';

export const FOREGROUND_REFRESH_MIN_INTERVAL_MS = 10_000;

/**
 * Reloads the user (and with it the matrix state) when the app returns to the foreground,
 * so changes made elsewhere (Dev API, another device) show up. On web AppState follows tab visibility.
 */
export function useRefreshOnForeground() {
    const lastRefresh = useRef(0);

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (status) => {
            if (status !== 'active') return;
            const now = Date.now();
            if (now - lastRefresh.current < FOREGROUND_REFRESH_MIN_INTERVAL_MS) return;
            lastRefresh.current = now;
            useAuthStore.getState().refreshUser().catch(() => {});
        });
        return () => subscription.remove();
    }, []);
}
