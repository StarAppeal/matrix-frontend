import React, { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ThemedHeader from "@/src/components/themed/ThemedHeader";

const WIDTHS = {
    narrow: "max-w-md",
    default: "max-w-2xl",
    wide: "max-w-5xl",
};

type Props = {
    title?: string;
    subtitle?: string;
    width?: keyof typeof WIDTHS;
    children: ReactNode;
};

// Scrollable page with side padding, centered and capped in width so it reads well on desktop
export default function Screen({ title, subtitle, width = "default", children }: Props) {
    return (
        <ThemedBackground>
            <ScrollView
                className="flex-1"
                contentContainerStyle={{ flexGrow: 1, alignItems: "center", paddingBottom: 40 }}
                keyboardShouldPersistTaps="handled"
            >
                <View className={`w-full ${WIDTHS[width]} flex-1 px-4 pt-6 gap-4`}>
                    {title ? <ThemedHeader subtitle={subtitle}>{title}</ThemedHeader> : null}
                    {children}
                </View>
            </ScrollView>
        </ThemedBackground>
    );
}
