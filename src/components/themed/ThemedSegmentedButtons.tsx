import React from 'react';
import { View, StyleProp, ViewStyle } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';

export type SegmentedButton<T extends string> = {
    value: T;
    label?: string;
    icon?: string;
    accessibilityLabel?: string;
    disabled?: boolean;
};

type ThemedSegmentedButtonsProps<T extends string> = {
    value: T;
    onValueChange: (value: T) => void;
    style?: StyleProp<ViewStyle>;
    className?: string;
} & ({
    buttons: SegmentedButton<T>[];
    options?: never;
} | {
    buttons?: never;
    options: Record<T, string>;
});

const ThemedSegmentedButtons = <T extends string>({
    value,
    onValueChange,
    buttons,
    options,
    style,
    className,
}: ThemedSegmentedButtonsProps<T>) => {

    const finalButtons = (buttons || (options ? (Object.keys(options) as T[]).map(key => ({
        value: key,
        label: options[key],
    })) : []))
        // Paper's default minWidth (76px) pushes five segments out of a phone-width card
        .map(button => ({ ...button, style: { minWidth: 0 } }));

    const handleValueChange = (val: string) => {
        onValueChange(val as T);
    };

    return (
        <View className={`w-full my-3 ${className || ''}`} style={style}>
            <SegmentedButtons
                value={value}
                onValueChange={handleValueChange}
                buttons={finalButtons}
            />
        </View>
    );
};


export default ThemedSegmentedButtons;