import React, {ReactNode, useEffect} from "react";
import {Provider as PaperProvider} from "react-native-paper";
import {MaterialCommunityIcons} from "@expo/vector-icons";
import {useTheme, useThemeStore} from "@/src/stores/themeStore";
import {useColorScheme} from "nativewind";
import SplashScreenComponent from "@/src/components/SplashScreenComponent";

import { ThemeProvider as NavThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import {View} from "react-native";
import {useShallow} from "zustand/react/shallow";


type PaperIconProps = {
    name: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
    color?: string;
    size: number;
    direction: "rtl" | "ltr";
    testID?: string;
};

// Paper's default icon is an unnamed role="img" on web; next to a button label it is decoration
const DecorativeIcon = ({ name, color, size, direction, testID }: PaperIconProps) => (
    <MaterialCommunityIcons
        name={name}
        color={color}
        size={size}
        style={{ transform: [{ scaleX: direction === "rtl" ? -1 : 1 }], lineHeight: size, backgroundColor: "transparent" }}
        pointerEvents="none"
        selectable={false}
        testID={testID}
        aria-hidden
    />
);
const PAPER_SETTINGS = { icon: DecorativeIcon };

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
            <PaperProvider theme={theme} settings={PAPER_SETTINGS}>
                <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
                    {children}
                </View>
            </PaperProvider>
        </NavThemeProvider>
    );
};

