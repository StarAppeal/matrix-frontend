import React from 'react';
import { Text, Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/src/hooks/useColors';

type ThemedCheckboxProps = {
    label: string;
    value: boolean;
    onValueChange: (newValue: boolean) => void;
    className?: string;
    description?: string;
};

const ThemedCheckbox = ({ label, value, onValueChange, className, description }: ThemedCheckboxProps) => {
    const { colors } = useColors();

    return (
        <Pressable
            onPress={() => onValueChange(!value)}
            className={`flex-row items-center gap-3 my-2 py-2 active:opacity-80 ${className || ''}`}
            accessibilityRole="checkbox"
            accessibilityLabel={label}
            accessibilityHint={description}
            accessibilityState={{ checked: value }}
            // react-native-web drops `checked` from accessibilityState for this role
            aria-checked={value}
        >
            {/* Drawn instead of expo-checkbox: on web its own <input> was a second, unnamed ("on") tab stop */}
            <View
                className="w-5 h-5 rounded items-center justify-center border-2"
                style={{
                    borderColor: value ? colors.primary : colors.outlineStrong,
                    backgroundColor: value ? colors.primary : 'transparent',
                }}
            >
                {value ? <Feather name="check" size={14} color={colors.onPrimary} /> : null}
            </View>
            <View className="flex-1">
                <Text className="text-sm font-medium text-onSurface dark:text-onSurface-dark">
                    {label}
                </Text>
                {description && (
                    <Text className="text-sm text-muted dark:text-muted-dark mt-0.5">
                        {description}
                    </Text>
                )}
            </View>
        </Pressable>
    );
};

export default ThemedCheckbox;
