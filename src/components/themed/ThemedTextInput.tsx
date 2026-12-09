import React, { forwardRef } from "react";
import { Text, View } from "react-native";
import { TextInput as Input, TextInputProps } from "react-native-paper";
import { useColors } from "@/src/hooks/useColors";

export type ThemedTextInputProps = TextInputProps & {
    errorText?: string;
    description?: string;
    error?: boolean;
    className?: string;
};

const ThemedTextInput = forwardRef<any, ThemedTextInputProps>(
    ({ errorText, description, error, className, style, ...props }, ref) => {
        const { colors } = useColors();

        if (__DEV__ && error && !errorText) {
            console.warn("ThemedTextInput: error is set but errorText is missing");
        }

        return (
            <View className={`w-full my-2 ${className || ''}`}>
                {/* Background via style, not className: Paper uses it for the label notch, and a CSS class on web would cover the outline */}
                <Input
                    underlineColor="transparent"
                    mode="outlined"
                    style={[{ backgroundColor: colors.surface }, style]}
                    outlineStyle={{ borderRadius: 8 }}
                    error={error}
                    // Paper's floating label is not tied to the input, so screen readers would only get the placeholder
                    accessibilityLabel={typeof props.label === "string" ? props.label : undefined}
                    {...props}
                    ref={ref}
                />
                {description && !error ? (
                    <Text className="text-sm pt-2 px-1 text-muted dark:text-muted-dark">
                        {description}
                    </Text>
                ) : null}
                {error && errorText ? (
                    <Text className="text-sm pt-2 px-1 text-error dark:text-error-dark">
                        {errorText}
                    </Text>
                ) : null}
            </View>
        );
    }
);

ThemedTextInput.displayName = 'ThemedTextInput';

export default ThemedTextInput;
