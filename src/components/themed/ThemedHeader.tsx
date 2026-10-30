import React from "react";
import { Text, View } from "react-native";

type Props = {
    children: React.ReactNode;
    className?: string;
    subtitle?: string;
    centered?: boolean;
};

// Plain RN Text: Paper's Text forces the theme font weight over the className
export default function ThemedHeader({ children, className, subtitle, centered = false }: Props) {
    return (
        <View className={`mb-2 ${centered ? 'items-center' : ''}`}>
            <Text
                accessibilityRole="header"
                className={`text-2xl font-semibold tracking-tight text-onSurface dark:text-onSurface-dark ${className || ''}`}
            >
                {children}
            </Text>
            {subtitle && (
                <Text className={`text-sm text-muted dark:text-muted-dark mt-1 ${centered ? 'text-center' : ''}`}>
                    {subtitle}
                </Text>
            )}
        </View>
    );
}
