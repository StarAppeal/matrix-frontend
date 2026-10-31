import React from "react";
import { Stack } from "expo-router";
import { useTheme } from "@/src/stores";

// Mode screens stack on top of the overview, so back navigation works and the Modes tab stays active
export const unstable_settings = {
    initialRouteName: "index",
};

export default function ModesLayout() {
    const theme = useTheme();

    return (
        <Stack
            screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: theme.colors.background },
            }}
        />
    );
}
