import React, { ReactNode } from "react";
import { Text, View } from "react-native";

type Props = {
    title: string;
    description?: string;
    // Buttons, right-aligned at the bottom
    actions?: ReactNode;
    children?: ReactNode;
};

// Content card for CustomModal, so every dialog has the same width, padding and button row
export default function DialogCard({ title, description, actions, children }: Props) {
    return (
        <View className="w-full max-w-md self-center rounded-xl bg-surface dark:bg-surface-dark border border-outline dark:border-outline-dark p-6">
            <Text className="text-lg font-semibold text-onSurface dark:text-onSurface-dark">
                {title}
            </Text>
            {description ? (
                <Text className="text-sm text-muted dark:text-muted-dark mt-2">
                    {description}
                </Text>
            ) : null}
            {children ? <View className="mt-4">{children}</View> : null}
            {actions ? (
                <View className="flex-row flex-wrap justify-end gap-2 mt-6">
                    {actions}
                </View>
            ) : null}
        </View>
    );
}
