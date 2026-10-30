import React, { ReactNode } from "react";
import { Text, View } from "react-native";

type Props = {
    title?: string;
    description?: string;
    // Shown to the right of the title, e.g. a small action button
    action?: ReactNode;
    className?: string;
    children?: ReactNode;
};

export default function Card({ title, description, action, className, children }: Props) {
    const hasHeader = !!(title || description || action);

    return (
        <View className={`bg-surface dark:bg-surface-dark rounded-xl p-5 border border-outline dark:border-outline-dark gap-4 ${className || ''}`}>
            {hasHeader ? (
                <View className="flex-row items-center gap-3">
                    <View className="flex-1">
                        {title ? (
                            <Text className="text-base font-semibold text-onSurface dark:text-onSurface-dark">
                                {title}
                            </Text>
                        ) : null}
                        {description ? (
                            <Text className="text-sm text-muted dark:text-muted-dark mt-1">
                                {description}
                            </Text>
                        ) : null}
                    </View>
                    {action}
                </View>
            ) : null}
            {children}
        </View>
    );
}
