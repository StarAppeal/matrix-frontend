import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';
import {Appearance, Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {CustomMD3Theme, darkTheme, lightTheme} from '@/src/core/theme';

const getInitialThemeState = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
        try {
            const storedString = localStorage.getItem('theme-storage');
            if (storedString) {
                const parsed = JSON.parse(storedString);
                if (parsed && parsed.state && typeof parsed.state.isDark === 'boolean') {
                    return parsed.state.isDark;
                }
            }
        } catch {
        }

        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    // Native: start with the system setting until the persisted choice is rehydrated
    return Appearance.getColorScheme() === 'dark';
};

const zustandStorage = {
    getItem: async (name: string): Promise<string | null> => {
        if (Platform.OS === 'web') {
            if (typeof localStorage !== 'undefined') {
                return localStorage.getItem(name);
            }
            return null;
        }
        return await SecureStore.getItemAsync(name);
    },
    setItem: async (name: string, value: string): Promise<void> => {
        if (Platform.OS === 'web') {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(name, value);
            }
        } else {
            await SecureStore.setItemAsync(name, value);
        }
    },
    removeItem: async (name: string): Promise<void> => {
        if (Platform.OS === 'web') {
            if (typeof localStorage !== 'undefined') {
                localStorage.removeItem(name);
            }
        } else {
            await SecureStore.deleteItemAsync(name);
        }
    },
};

interface ThemeState {
    isDark: boolean;
    isHydrated: boolean;
    toggleTheme: () => void;
    setHydrated: () => void;
}

export const useThemeStore = create<ThemeState>()(
    persist(
        (set, get) => {
            return {
                isDark: getInitialThemeState(),
                isHydrated: false,
                toggleTheme: () => set({isDark: !get().isDark}),
                setHydrated: () => set({isHydrated: true}),
            };
        },
        {
            name: 'theme-storage',
            storage: createJSONStorage(() => zustandStorage),
            partialize: (state) => ({isDark: state.isDark}),
            onRehydrateStorage: () => (state) => {
                if (state) {
                    // Deferred: on web the storage is sync, so this runs before the store is assigned
                    setTimeout(() => {
                        state.setHydrated();
                    }, 0)
                }
            },
        }
    )
);

// Derived instead of stored, so it can never get out of sync with isDark
export const useTheme = (): CustomMD3Theme => useThemeStore((s) => (s.isDark ? darkTheme : lightTheme));

