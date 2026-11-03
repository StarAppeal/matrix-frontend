import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Platform } from 'react-native';
import { isAxiosError } from 'axios';
import { storage } from '@/src/utils/secureStorage';
import { User } from '@/src/model/User';
import { restService, setTokenProvider, setUnauthorizedHandler } from '@/src/services/RestService';
import { useMatrixStore } from './matrixStore';
import { apiErrorMessage } from '@/src/i18n/apiError';

// Web authenticates via httpOnly cookie, so the token is only persisted on native
const noopStorage = {
    getItem: async () => null,
    setItem: async () => {},
    removeItem: async () => {},
};
const authStorage = Platform.OS === 'web' ? noopStorage : storage;

export interface AuthError {
    field: string;
    message: string;
}

interface AuthState {
    // State
    isAuthenticated: boolean | null;
    token: string | null;
    authenticatedUser: User | null;
    error: AuthError | null;
    loading: boolean;
    isHydrated: boolean;
    // Backend unreachable at the last auth check; the stored token is kept and the check is retried
    offline: boolean;

    // Actions
    login: (username: string, password: string, stayLoggedIn?: boolean) => Promise<void>;
    logout: () => Promise<void>;
    // preserveDrafts (default) keeps unsaved mode edits; false replaces the whole matrix state.
    // maxAgeMs skips the request when the user was loaded more recently than that.
    refreshUser: (options?: { preserveDrafts?: boolean; maxAgeMs?: number }) => Promise<void>;
    checkAuthStatus: () => Promise<void>;
    setHydrated: () => void;
    clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            // Initial State
            isAuthenticated: null,
            token: null,
            authenticatedUser: null,
            error: null,
            loading: true,
            isHydrated: false,
            offline: false,

            // Actions
            setHydrated: () => set({ isHydrated: true }),

            clearError: () => set({ error: null }),

            checkAuthStatus: async () => {
                const state = get();

                set({ loading: true });
                try {
                    if (Platform.OS !== 'web' && !state.token) {
                        set({ isAuthenticated: false, loading: false });
                        return;
                    }

                    const user = await fetchUserAndInitMatrix('replace');
                    set({
                        isAuthenticated: !!user,
                        authenticatedUser: user,
                        loading: false,
                        offline: false,
                    });
                } catch (e) {
                    // A bug on our side would fail on every attempt, so only retry when the backend is unreachable
                    if (!isBackendUnreachable(e)) {
                        set({ isAuthenticated: false, authenticatedUser: null, loading: false, offline: false });
                        return;
                    }
                    // Not a rejected token (that is a 401 response and ends in a null user above),
                    // so keep the token and try again later.
                    set({
                        isAuthenticated: false,
                        authenticatedUser: null,
                        loading: false,
                        offline: true,
                    });
                    scheduleAuthRetry();
                }
            },

            login: async (username: string, password: string, stayLoggedIn?: boolean) => {
                const state = get();
                if (state.isAuthenticated) {
                    return;
                }

                set({ loading: true, error: null });

                try {
                    const response = await restService.login(username, password, stayLoggedIn);

                    if (!response.ok) {
                        // Expected for wrong credentials, so no console.error (it pops up the dev LogBox)
                        const details = response.data.details as { field?: string } | undefined;
                        set({
                            error: {
                                field: details?.field ?? 'general',
                                message: apiErrorMessage(response.data),
                            },
                            isAuthenticated: false,
                            loading: false,
                        });
                        return;
                    }

                    let token: string | null = null;
                    if (Platform.OS !== 'web') {
                        token = response.data.token!;
                        // Set token in state first so the token provider has access to it
                        set({ token });
                    }

                    const user = await fetchUserAndInitMatrix('replace');

                    set({
                        error: null,
                        isAuthenticated: !!user,
                        authenticatedUser: user,
                        loading: false,
                    });
                } catch {
                    set({
                        error: { field: 'general', message: '' },
                        isAuthenticated: false,
                        loading: false,
                    });
                }
            },

            logout: async () => {
                try {
                    if (Platform.OS === 'web') {
                        await restService.logout();
                    }
                } catch {
                    // The server session may outlive this, but the user still has to be logged out locally
                } finally {
                    useMatrixStore.getState().resetToDefaults();
                    set({
                        token: null,
                        isAuthenticated: false,
                        authenticatedUser: null,
                        error: null,
                        offline: false,
                    });
                }
            },

            refreshUser: async ({ preserveDrafts = true, maxAgeMs } = {}) => {
                const state = get();

                if (Platform.OS !== 'web' && !state.token) return;
                if (maxAgeMs !== undefined && Date.now() - lastUserFetchAt < maxAgeMs) return;

                const user = await fetchUserAndInitMatrix(preserveDrafts ? 'preserveDrafts' : 'replace');
                if (user) {
                    set({ authenticatedUser: user });
                }
            },
        }),
        {
            name: 'auth-storage',
            storage: createJSONStorage(() => authStorage),
            partialize: (state) => ({ token: state.token }),
            onRehydrateStorage: () => (state) => {
                if (state) {
                    // Set the token provider so RestService can access the token
                    setTokenProvider(() => useAuthStore.getState().token);
                    state.setHydrated();
                    state.checkAuthStatus();
                }
            },
        }
    )
);

const AUTH_RETRY_DELAY_MS = 5000;
let authRetryTimer: ReturnType<typeof setTimeout> | null = null;

function isBackendUnreachable(error: unknown): boolean {
    return isAxiosError(error) && (!error.response || error.response.status >= 500);
}

function scheduleAuthRetry() {
    if (authRetryTimer) return;
    authRetryTimer = setTimeout(() => {
        authRetryTimer = null;
        if (useAuthStore.getState().offline) {
            useAuthStore.getState().checkAuthStatus();
        }
    }, AUTH_RETRY_DELAY_MS);
}

let lastUserFetchAt = 0;

async function fetchUser(): Promise<User | null> {
    const response = await restService.getSelf();
    if (!response.ok || !response.data) {
        return null;
    }
    lastUserFetchAt = Date.now();
    return response.data;
}

async function fetchUserAndInitMatrix(matrixUpdate: 'replace' | 'preserveDrafts'): Promise<User | null> {
    const generationBefore = useMatrixStore.getState().generation;
    const user = await fetchUser();
    if (!user?.lastState) return user;

    const matrix = useMatrixStore.getState();
    if (matrixUpdate === 'replace') {
        matrix.initializeFromUser(user.lastState);
    } else if (matrix.generation === generationBefore && matrix.savesInFlight === 0) {
        // Otherwise a save started or another state was applied meanwhile, and this response may be older
        matrix.syncFromServer(user.lastState);
    }
    return user;
}

// Session expired or revoked: drop local auth state. checkAuthStatus/login handle their own 401s
// while isAuthenticated is not yet true, and the guard keeps parallel 401s from logging out twice.
setUnauthorizedHandler(() => {
    if (useAuthStore.getState().isAuthenticated) {
        useAuthStore.getState().logout();
    }
});

export const useAuth = useAuthStore;

