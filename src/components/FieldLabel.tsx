import React from "react";
import { Text } from "react-native";

export default function FieldLabel({ children }: { children: React.ReactNode }) {
    return (
        <Text className="text-sm font-medium text-onSurface dark:text-onSurface-dark mb-2">
            {children}
        </Text>
    );
}
