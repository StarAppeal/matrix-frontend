import React from "react";
import { Pressable, Switch, Text, View } from "react-native";
import { useColors } from "@/src/hooks/useColors";

type Props = {
    label: string;
    description?: string;
    value: boolean;
    onValueChange: (value: boolean) => void;
    disabled?: boolean;
};

// On/off settings; checkboxes are only for form options like "stay logged in"
export default function SwitchRow({ label, description, value, onValueChange, disabled }: Props) {
    const { colors } = useColors();

    return (
        <Pressable
            onPress={() => !disabled && onValueChange(!value)}
            className={`flex-row items-center gap-4 ${disabled ? 'opacity-50' : ''}`}
            accessibilityRole="switch"
            accessibilityState={{ checked: value, disabled }}
        >
            <View className="flex-1">
                <Text className="text-sm font-medium text-onSurface dark:text-onSurface-dark">{label}</Text>
                {description ? (
                    <Text className="text-sm text-muted dark:text-muted-dark mt-0.5">{description}</Text>
                ) : null}
            </View>
            {/* Display only: the row handles the press. With its own handler a click on web
                toggled twice (switch change + bubbling to the row) and ended where it started. */}
            <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <Switch
                    value={value}
                    disabled={disabled}
                    trackColor={{ false: colors.outlineStrong, true: colors.primary }}
                    thumbColor="#FFFFFF"
                    // react-native-web only: keeps the thumb white instead of tinting it
                    {...({ activeThumbColor: "#FFFFFF" } as object)}
                />
            </View>
        </Pressable>
    );
}
