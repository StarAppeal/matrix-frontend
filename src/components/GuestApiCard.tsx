import React from "react";
import { Text } from "react-native";
import { useTranslation } from "react-i18next";
import Card from "@/src/components/Card";
import CodeBlock from "@/src/components/CodeBlock";
import { apiBaseUrl } from "@/src/utils/apiBaseUrl";

export function curlExamples(baseUrl: string, apiKey: string, sampleText: string) {
    const auth = `-H "Authorization: Bearer ${apiKey}"`;
    return {
        text: `curl -X POST ${baseUrl}/v1/display/text \\\n  ${auth} \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify({ text: sampleText, color: "#ff8800" })}'`,
        image: `curl -X POST "${baseUrl}/v1/display/image?fit=cover" \\\n  ${auth} \\\n  -H "Content-Type: image/png" \\\n  --data-binary @image.png`,
        pixels: `python3 -c "import sys; sys.stdout.buffer.write(bytes([245, 165, 36]) * 4096)" |\n  curl -X POST ${baseUrl}/v1/display/pixels \\\n  ${auth} \\\n  -H "Content-Type: application/octet-stream" \\\n  --data-binary @-`,
    };
}

export default function GuestApiCard({ apiKey }: { apiKey: string | null }) {
    const { t } = useTranslation();

    if (!apiKey) {
        return <Card title={t("guest.api.title")} description={t("guest.api.keyLost")} />;
    }

    const examples = curlExamples(apiBaseUrl(), apiKey, t("guest.api.sampleText"));

    return (
        <Card title={t("guest.api.title")} description={t("guest.api.description")}>
            <Text className="text-xs text-muted dark:text-muted-dark">{t("guest.api.textExample")}</Text>
            <CodeBlock code={examples.text} copyLabel={t("guest.api.copy")} />
            <Text className="text-xs text-muted dark:text-muted-dark">{t("guest.api.imageExample")}</Text>
            <CodeBlock code={examples.image} copyLabel={t("guest.api.copy")} />
        </Card>
    );
}
