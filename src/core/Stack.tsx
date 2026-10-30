import React from "react";
import {Stack} from "expo-router";
import {useTheme} from "@/src/stores";


export default function CustomStack() {
    const theme = useTheme();
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: theme.colors.background }
            }}
        />
    );
}
