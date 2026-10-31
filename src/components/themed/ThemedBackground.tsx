import React from "react";
import { ImageBackground, KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
    children: React.ReactNode;
    className?: string;
};

export default function ThemedBackground({ children, className }: Props) {
    // There is no navigation header, so screens keep clear of the status bar themselves
    const { top } = useSafeAreaInsets();

    return (
        <ImageBackground
            source={require("../../../assets/items/dot.png")}
            resizeMode="repeat"
            className="flex-1 w-full bg-background dark:bg-background-dark"
            style={{ paddingTop: top }}
        >
            <KeyboardAvoidingView
                className={`flex-1 w-full ${className || ''}`}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
                {children}
            </KeyboardAvoidingView>
        </ImageBackground>
    );
}
