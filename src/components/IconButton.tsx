import React from "react";
import { Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/src/hooks/useColors";

type Props = {
    icon: keyof typeof Feather.glyphMap;
    label: string;
    onPress: () => void;
    tone?: "default" | "accent" | "error";
    disabled?: boolean;
};

export default function IconButton({ icon, label, onPress, tone = "default", disabled }: Props) {
    const { colors } = useColors();
    const color = tone === "accent" ? colors.accent : tone === "error" ? colors.error : colors.onSurface;

    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={label}
            className={`w-10 h-10 rounded-lg items-center justify-center border border-outline dark:border-outline-dark bg-surface dark:bg-surface-dark hover:bg-surfaceVariant dark:hover:bg-surfaceVariant-dark active:opacity-70 ${disabled ? 'opacity-40' : ''}`}
        >
            <Feather name={icon} size={18} color={color} />
        </Pressable>
    );
}
