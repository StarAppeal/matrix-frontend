import React from "react";
import "../global.css";
import "../src/i18n";

import {useFonts, JetBrainsMono_500Medium, JetBrainsMono_600SemiBold} from "@expo-google-fonts/jetbrains-mono";
import {ThemeProvider} from "@/src/context/ThemeProvider";
import CustomStack from "@/src/core/Stack";

export default function Layout() {
    // Titles, numbers and status texts use JetBrains Mono (`font-display` / `font-mono`)
    const [fontsLoaded, fontError] = useFonts({JetBrainsMono_500Medium, JetBrainsMono_600SemiBold});

    if (!fontsLoaded && !fontError) {
        return null;
    }

    return (
        <ThemeProvider>
            <CustomStack />
        </ThemeProvider>
    );
}
