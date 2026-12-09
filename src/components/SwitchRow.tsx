import React from "react";
import { Platform, Pressable, Switch, Text, View } from "react-native";
import { useColors } from "@/src/hooks/useColors";

type Props = {
    label: string;
    description?: string;
    value: boolean;
    onValueChange: (value: boolean) => void;
    disabled?: boolean;
};

// On web the switch's ref is its <input>, which would be a second, unnamed tab stop next to the row
const skipTabStop = (input: unknown) => {
    if (Platform.OS === "web" && input) (input as HTMLElement).tabIndex = -1;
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
            // react-native-web drops `checked` from accessibilityState for role switch
            aria-checked={value}
            aria-disabled={disabled}
        >
            <View className="flex-1">
                <Text className="text-sm font-medium text-onSurface dark:text-onSurface-dark">{label}</Text>
                {description ? (
                    <Text className="text-sm text-muted dark:text-muted-dark mt-0.5">{description}</Text>
                ) : null}
            </View>
            {/* Display only: the row handles the press. With its own handler a click on web
                toggled twice (switch change + bubbling to the row) and ended where it started. */}
            <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden>
                <Switch
                    value={value}
                    disabled={disabled}
                    trackColor={{ false: colors.outlineStrong, true: colors.primary }}
                    thumbColor="#FFFFFF"
                    ref={skipTabStop}
                    // react-native-web only: keeps the thumb white instead of tinting it
                    {...({ activeThumbColor: "#FFFFFF" } as object)}
                />
            </View>
        </Pressable>
    );
}
