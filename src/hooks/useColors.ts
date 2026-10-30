import { useThemeStore } from '@/src/stores/themeStore';

const { lightColors, darkColors } = require('@/src/core/colors');

export type ThemeColors = typeof lightColors;

export function useColors() {
    // Read the store directly; NativeWind's scheme is only synced from it in ThemeProvider
    const isDark = useThemeStore((s) => s.isDark);
    const colorScheme = isDark ? 'dark' : 'light';

    return {
        colors: isDark ? darkColors : lightColors,
        isDark,
        colorScheme,
    };
}

export const themeColors = {
    light: lightColors,
    dark: darkColors,
};

