import React from "react";
import { Button as PaperButton } from "react-native-paper";
import { useColors } from "@/src/hooks/useColors";

type IconSource = React.ComponentProps<typeof PaperButton>["icon"];

type Props = {
    mode: "text" | "outlined" | "contained" | "elevated" | "contained-tonal";
    style?: any;
    children?: React.ReactNode;
    onPress: () => void;
    disabled?: boolean;
    title: string;
    icon?: IconSource;
    className?: string;
    compact?: boolean;
    loading?: boolean;
    destructive?: boolean;
};

export default function ThemedButton({ mode, style, title, icon, className, compact, disabled, destructive, ...props }: Props) {
    const { colors } = useColors();

    // Paper's primary is the text accent; filled buttons get the LED amber with dark text instead
    const buttonColor = mode === "contained"
        ? (destructive ? colors.error : colors.primary)
        : undefined;
    const textColor = mode === "contained"
        ? (destructive ? "#FFFFFF" : colors.onPrimary)
        : (destructive ? colors.error : undefined);

    return (
        <PaperButton
            className={`my-2 ${className || ''}`}
            style={[{ borderRadius: 8 }, style]}
            labelStyle={{ fontWeight: "600" }}
            mode={mode}
            icon={icon}
            disabled={disabled}
            buttonColor={buttonColor}
            textColor={textColor}
            compact={compact}
            accessibilityLabel={title}
            {...props}
        >
            {title}
        </PaperButton>
    );
}
