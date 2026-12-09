// Single source of truth for all theme colors
// Imported by: tailwind.config.js, useColors.ts, theme.ts, app/+html.tsx
// Each token has a light (DEFAULT) and a dark value; Tailwind exposes them as `x` and `x-dark`.
// Neutrals are warm greys (stone) so the amber accent reads like an LED rather than a highlight.

const colors = {
    // LED amber, used as a fill (buttons, active states); text on it is always onPrimary
    primary: {
        DEFAULT: '#F5A524',
        dark: '#F5A524',
    },
    onPrimary: {
        DEFAULT: '#1C1917',
        dark: '#1C1917',
    },
    // Amber that stays readable as text, icon or border on surface/background
    accent: {
        DEFAULT: '#B45309',
        dark: '#FBBF24',
    },
    accentContainer: {
        DEFAULT: '#FEF3C7',
        dark: '#3A2A0C',
    },
    onAccentContainer: {
        DEFAULT: '#78350F',
        dark: '#FDE68A',
    },
    background: {
        DEFAULT: '#F5F5F4',
        dark: '#0C0A09',
    },
    surface: {
        DEFAULT: '#FFFFFF',
        dark: '#1C1917',
    },
    // Inset areas on a surface: icon tiles, list rows, inputs
    surfaceVariant: {
        DEFAULT: '#F5F5F4',
        dark: '#292524',
    },
    onSurface: {
        DEFAULT: '#1C1917',
        dark: '#FAFAF9',
    },
    muted: {
        DEFAULT: '#6B645F',
        dark: '#A8A29E',
    },
    // Card and divider borders
    outline: {
        DEFAULT: '#E7E5E4',
        dark: '#292524',
    },
    // Control borders (inputs, outlined buttons)
    outlineStrong: {
        DEFAULT: '#D6D3D1',
        dark: '#44403C',
    },
    error: {
        DEFAULT: '#DC2626',
        dark: '#F87171',
    },
    success: {
        DEFAULT: '#16A34A',
        dark: '#4ADE80',
    },
    warning: {
        DEFAULT: '#C2410C',
        dark: '#FB923C',
    },
};

module.exports = { colors };

// Flat structure for JS access
const pick = (variant) => Object.fromEntries(
    Object.entries(colors).map(([name, value]) => [name, variant === 'dark' ? value.dark : value.DEFAULT])
);

const lightColors = pick('light');
const darkColors = pick('dark');

module.exports.lightColors = lightColors;
module.exports.darkColors = darkColors;
