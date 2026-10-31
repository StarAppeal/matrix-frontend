import React from "react";
import { View } from "react-native";

interface Props {
    online: boolean;
    label?: string;
    className?: string;
}

// Online/offline indicator shared by the home overview and the device list
export default function StatusDot({ online, label, className }: Props) {
    return (
        <View
            className={`w-2.5 h-2.5 rounded-full ${online ? 'bg-success dark:bg-success-dark' : 'bg-outlineStrong dark:bg-outlineStrong-dark'} ${className || ''}`}
            accessibilityLabel={label}
        />
    );
}
