import { useWindowDimensions } from 'react-native';

// Same breakpoint as Tailwind's `md`
export const WIDE_BREAKPOINT = 768;

/** True on desktop-sized windows: sidebar instead of tab bar, side-by-side mode screens. */
export function useIsWide() {
    return useWindowDimensions().width >= WIDE_BREAKPOINT;
}
