import React from "react";
import { Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/src/hooks/useColors";

interface Props {
    message: string;
    className?: string;
}

// Same look as the feedback box in SaveToMatrixButton
export default function ErrorMessage({ message, className }: Props) {
    const { colors } = useColors();

    return (
        <View
            className={`flex-row items-center justify-center gap-2 p-3 rounded-xl bg-error/10 ${className || ''}`}
            accessibilityRole="alert"
        >
            <Feather name="alert-circle" size={16} color={colors.error} />
            <Text className="shrink text-center text-sm font-medium text-error dark:text-error-dark">
                {message}
            </Text>
        </View>
    );
}
