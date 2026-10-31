import React from "react";
import { Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/src/hooks/useColors";

export type BannerVariant = "error" | "success" | "warning" | "info";

const STYLES: Record<BannerVariant, { box: string; text: string; icon: keyof typeof Feather.glyphMap }> = {
    error: { box: "bg-error/10", text: "text-error dark:text-error-dark", icon: "alert-circle" },
    success: { box: "bg-success/10", text: "text-success dark:text-success-dark", icon: "check-circle" },
    warning: { box: "bg-warning/10", text: "text-warning dark:text-warning-dark", icon: "alert-triangle" },
    info: { box: "bg-surfaceVariant dark:bg-surfaceVariant-dark", text: "text-onSurface dark:text-onSurface-dark", icon: "info" },
};

interface Props {
    message: string;
    variant?: BannerVariant;
    className?: string;
}

// The one style for inline feedback: errors, confirmations, warnings and hints
export default function Banner({ message, variant = "error", className }: Props) {
    const { colors } = useColors();
    const style = STYLES[variant];
    const iconColor = variant === "info" ? colors.muted : colors[variant];

    return (
        <View
            className={`flex-row items-start gap-2 px-3 py-2.5 rounded-lg ${style.box} ${className || ''}`}
            accessibilityRole={variant === "error" ? "alert" : undefined}
        >
            <Feather name={style.icon} size={16} color={iconColor} style={{ marginTop: 2 }} />
            <Text className={`flex-1 text-sm font-medium ${style.text}`}>
                {message}
            </Text>
        </View>
    );
}
