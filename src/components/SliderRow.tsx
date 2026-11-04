import React, { useState } from "react";
import { Text, View } from "react-native";
import Slider from "@react-native-community/slider";
import { useColors } from "@/src/hooks/useColors";

type Props = {
    label: string;
    description?: string;
    value: number;
    minimumValue: number;
    maximumValue: number;
    step: number;
    formatValue?: (value: number) => string;
    /** Called once when the user lets go, not while dragging. */
    onCommit: (value: number) => void;
    disabled?: boolean;
};

export default function SliderRow({
    label,
    description,
    value,
    minimumValue,
    maximumValue,
    step,
    formatValue = String,
    onCommit,
    disabled,
}: Props) {
    const { colors } = useColors();
    // Held while dragging, so a server refresh in between doesn't move the thumb back
    const [dragValue, setDragValue] = useState<number | null>(null);
    const shown = dragValue ?? value;

    return (
        <View className={disabled ? "opacity-50" : ""}>
            <View className="flex-row items-center gap-4">
                <View className="flex-1">
                    <Text className="text-sm font-medium text-onSurface dark:text-onSurface-dark">{label}</Text>
                    {description ? (
                        <Text className="text-sm text-muted dark:text-muted-dark mt-0.5">{description}</Text>
                    ) : null}
                </View>
                <Text className="text-sm font-mono text-muted dark:text-muted-dark">{formatValue(shown)}</Text>
            </View>
            <Slider
                value={shown}
                minimumValue={minimumValue}
                maximumValue={maximumValue}
                step={step}
                disabled={disabled}
                onValueChange={setDragValue}
                onSlidingComplete={(v) => {
                    setDragValue(null);
                    onCommit(v);
                }}
                minimumTrackTintColor={colors.primary}
                maximumTrackTintColor={colors.outlineStrong}
                thumbTintColor={colors.primary}
                accessibilityLabel={label}
                style={{ width: "100%", height: 40 }}
            />
        </View>
    );
}
