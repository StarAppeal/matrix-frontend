import React, { useState } from "react";
import { Platform, Text, View } from "react-native";
import IconButton from "@/src/components/IconButton";

export default function CodeBlock({ code, copyLabel }: { code: string; copyLabel: string }) {
    const [copied, setCopied] = useState(false);
    const canCopy = Platform.OS === "web" && typeof navigator !== "undefined" && !!navigator.clipboard;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
        } catch {
            // Clipboard can be blocked; the text stays selectable
        }
    };

    return (
        <View className="flex-row items-start gap-2">
            <Text
                selectable
                className="flex-1 min-w-0 break-words font-mono text-xs p-3 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark text-onSurface dark:text-onSurface-dark"
            >
                {code}
            </Text>
            {canCopy ? (
                <View className="shrink-0">
                <IconButton
                    icon={copied ? "check" : "copy"}
                    label={copyLabel}
                    onPress={copy}
                    tone={copied ? "accent" : "default"}
                />
                </View>
            ) : null}
        </View>
    );
}
