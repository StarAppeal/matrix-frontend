import React from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import Screen from "@/src/components/Screen";
import IconButton from "@/src/components/IconButton";
import { LegalBlock, LegalDocument, LegalLanguage } from "@/src/legal/types";

type Props = {
    content: Record<LegalLanguage, LegalDocument>;
};

const BODY = "text-sm leading-6 text-onSurface dark:text-onSurface-dark";

function Block({ block }: { block: LegalBlock }) {
    if (typeof block === "string") {
        return <Text selectable className={BODY}>{block}</Text>;
    }
    return (
        <View className="gap-1">
            {block.map((item) => (
                <View key={item} className="flex-row gap-2">
                    <Text className="text-sm leading-6 text-muted dark:text-muted-dark">•</Text>
                    <Text selectable className={`flex-1 ${BODY}`}>{item}</Text>
                </View>
            ))}
        </View>
    );
}

// Public page: no AuthenticatedWrapper, reachable from the login screen and by direct link
export default function LegalPage({ content }: Props) {
    const { t, i18n } = useTranslation();
    const router = useRouter();
    const doc = content[i18n.language === "de" ? "de" : "en"];

    const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));

    return (
        <Screen title={doc.title} subtitle={doc.updated}>
            <View className="self-start">
                <IconButton icon="arrow-left" label={t("legal.back")} onPress={goBack} />
            </View>
            {doc.note ? <Text className="text-sm italic text-muted dark:text-muted-dark">{doc.note}</Text> : null}
            {doc.sections.map((section, index) => (
                <View key={section.heading ?? index} className="gap-2">
                    {section.heading ? (
                        <Text accessibilityRole="header" className="text-base font-semibold text-onSurface dark:text-onSurface-dark">
                            {section.heading}
                        </Text>
                    ) : null}
                    {section.blocks.map((block, blockIndex) => (
                        <Block key={blockIndex} block={block} />
                    ))}
                </View>
            ))}
        </Screen>
    );
}
