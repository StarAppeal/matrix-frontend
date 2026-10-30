import {MD3DarkTheme as DarkTheme, MD3LightTheme as DefaultTheme, MD3Theme} from "react-native-paper";

const { lightColors, darkColors } = require('@/src/core/colors');

export type CustomMD3Theme = MD3Theme & {
    colors: {
        success: string;
        onSuccess: string;
    };
};

type Palette = typeof lightColors;

// Paper reads `primary` for text, borders and focus rings, so it gets the readable accent;
// filled buttons use the LED amber explicitly (see ThemedButton).
const paperColors = (c: Palette, base: MD3Theme['colors'], disabledRgb: string) => ({
    ...base,
    primary: c.accent,
    onPrimary: c.onPrimary,
    primaryContainer: c.accentContainer,
    onPrimaryContainer: c.onAccentContainer,
    secondary: c.accent,
    onSecondary: c.onPrimary,
    secondaryContainer: c.accentContainer,
    onSecondaryContainer: c.onAccentContainer,
    tertiary: c.accent,
    onTertiary: c.onPrimary,
    tertiaryContainer: c.accentContainer,
    onTertiaryContainer: c.onAccentContainer,
    background: c.background,
    onBackground: c.onSurface,
    surface: c.surface,
    onSurface: c.onSurface,
    surfaceVariant: c.surfaceVariant,
    onSurfaceVariant: c.muted,
    surfaceDisabled: `rgba(${disabledRgb}, 0.12)`,
    onSurfaceDisabled: `rgba(${disabledRgb}, 0.38)`,
    outline: c.outlineStrong,
    outlineVariant: c.outline,
    error: c.error,
    onError: "#FFFFFF",
    inversePrimary: c.primary,
    elevation: {
        level0: "transparent",
        level1: c.surface,
        level2: c.surface,
        level3: c.surface,
        level4: c.surface,
        level5: c.surface,
    },
    success: c.success,
    onSuccess: "#FFFFFF",
});

// Buttons and segmented buttons are 5 * roundness (10px), outlined inputs set their own radius
const roundness = 2;

export const lightTheme: CustomMD3Theme = {
    ...DefaultTheme,
    roundness,
    colors: paperColors(lightColors, DefaultTheme.colors, "28, 25, 23"),
};

export const darkTheme: CustomMD3Theme = {
    ...DarkTheme,
    roundness,
    colors: paperColors(darkColors, DarkTheme.colors, "250, 250, 249"),
};
