import React, { useState } from "react";
import { Platform, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import Card from "@/src/components/Card";
import IconButton from "@/src/components/IconButton";
import { apiBaseUrl } from "@/src/utils/apiBaseUrl";

export function guestCurlExamples(baseUrl: string, apiKey: string, sampleText: string) {
    const auth = `-H "Authorization: Bearer ${apiKey}"`;
    return {
        text: `curl -X POST ${baseUrl}/v1/display/text \\\n  ${auth} \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify({ text: sampleText, color: "#ff8800" })}'`,
        image: `curl -X POST "${baseUrl}/v1/display/image?fit=cover" \\\n  ${auth} \\\n  -H "Content-Type: image/png" \\\n  --data-binary @image.png`,
    };
}

function CodeBlock({ code, copyLabel }: { code: string; copyLabel: string }) {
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
                className="flex-1 font-mono text-xs p-3 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark text-onSurface dark:text-onSurface-dark"
            >
                {code}
            </Text>
            {canCopy ? (
                <IconButton
                    icon={copied ? "check" : "copy"}
                    label={copyLabel}
                    onPress={copy}
                    tone={copied ? "accent" : "default"}
                />
            ) : null}
        </View>
    );
}

export default function GuestApiCard({ apiKey }: { apiKey: string | null }) {
    const { t } = useTranslation();

    if (!apiKey) {
        return <Card title={t("guest.api.title")} description={t("guest.api.keyLost")} />;
    }

    const examples = guestCurlExamples(apiBaseUrl(), apiKey, t("guest.api.sampleText"));

    return (
        <Card title={t("guest.api.title")} description={t("guest.api.description")}>
            <Text className="text-xs text-muted dark:text-muted-dark">{t("guest.api.textExample")}</Text>
            <CodeBlock code={examples.text} copyLabel={t("guest.api.copy")} />
            <Text className="text-xs text-muted dark:text-muted-dark">{t("guest.api.imageExample")}</Text>
            <CodeBlock code={examples.image} copyLabel={t("guest.api.copy")} />
        </Card>
    );
}
