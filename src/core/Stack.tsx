import React from "react";
import {Stack} from "expo-router";
import {useThemeStore} from "@/src/stores";


export default function CustomStack() {
    const theme = useThemeStore((s) => s.theme);
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: theme.colors.background }
            }}
        />
    );
}
