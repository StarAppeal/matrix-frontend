import React, {ReactNode, useEffect} from "react";
import {Provider as PaperProvider} from "react-native-paper";
import {useTheme, useThemeStore} from "@/src/stores/themeStore";
import {useColorScheme} from "nativewind";
import SplashScreenComponent from "@/src/components/SplashScreenComponent";

import { ThemeProvider as NavThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import {View} from "react-native";
import {useShallow} from "zustand/react/shallow";


export const ThemeProvider = ({children}: { children: ReactNode }) => {
    const { isDark, isHydrated } = useThemeStore(useShallow((s) => ({ isDark: s.isDark, isHydrated: s.isHydrated })));
    const theme = useTheme();
    const { setColorScheme } = useColorScheme();

    const navigationTheme = isDark ? DarkTheme : DefaultTheme;

    useEffect(() => {
        setColorScheme(isDark ? 'dark' : 'light');
    }, [isDark, setColorScheme, isHydrated]);

    if (!isHydrated) {
        return <SplashScreenComponent />;
    }

    return (
        <NavThemeProvider value={navigationTheme}>
            <PaperProvider theme={theme}>
                <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
                    {children}
                </View>
            </PaperProvider>
        </NavThemeProvider>
    );
};

