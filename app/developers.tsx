import React from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import Head from "expo-router/head";
import { useTranslation } from "react-i18next";
import Screen from "@/src/components/Screen";
import Card from "@/src/components/Card";
import CodeBlock from "@/src/components/CodeBlock";
import IconButton from "@/src/components/IconButton";
import LegalLinks from "@/src/components/LegalLinks";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { curlExamples } from "@/src/components/GuestApiCard";
import { useAuth } from "@/src/stores/authStore";
import { apiBaseUrl } from "@/src/utils/apiBaseUrl";
import { openExternal } from "@/src/utils/openUrl";

const STEPS = ["account", "key", "request"] as const;
const EXAMPLES = ["text", "image", "pixels"] as const;

// Public page like the legal ones, linked from the landing page
export default function DevelopersScreen() {
    const { t } = useTranslation();
    const router = useRouter();
    const isAuthenticated = useAuth((s) => s.isAuthenticated);
    const baseUrl = apiBaseUrl();
    const examples = curlExamples(baseUrl, "lmx_...", t("developers.sampleText"));
    const specUrl = `${baseUrl}/v1/openapi.yaml`;

    const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));

    return (
        <Screen title={t("developers.title")} subtitle={t("developers.subtitle")}>
            <Head>
                <title>{t("developers.pageTitle")}</title>
                <meta name="description" content={t("developers.intro")} />
            </Head>

            <View className="self-start">
                <IconButton icon="arrow-left" label={t("legal.back")} onPress={goBack} />
            </View>

            <Text className="text-sm leading-6 text-onSurface dark:text-onSurface-dark">{t("developers.intro")}</Text>

            <Card title={t("developers.start.title")}>
                {STEPS.map((step, index) => (
                    <View key={step} className="flex-row gap-3">
                        <Text className="font-mono text-sm text-muted dark:text-muted-dark">{index + 1}.</Text>
                        <View className="flex-1 gap-1">
                            <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark">
                                {t(`developers.start.${step}.title`)}
                            </Text>
                            <Text className="text-sm leading-6 text-muted dark:text-muted-dark">
                                {t(`developers.start.${step}.text`)}
                            </Text>
                        </View>
                    </View>
                ))}
                <View className="self-start">
                    <ThemedButton
                        mode="contained"
                        title={isAuthenticated ? t("landing.openApp") : t("login.submit")}
                        onPress={() => router.push(isAuthenticated ? "/settings" : "/login")}
                    />
                </View>
            </Card>

            <Card title={t("developers.examples.title")} description={t("developers.examples.description")}>
                {EXAMPLES.map((example) => (
                    <View key={example} className="gap-2">
                        <Text className="text-xs text-muted dark:text-muted-dark">
                            {t(`developers.examples.${example}`)}
                        </Text>
                        <CodeBlock code={examples[example]} copyLabel={t("guest.api.copy")} />
                    </View>
                ))}
            </Card>

            <Card title={t("developers.reference.title")} description={t("developers.reference.text")}>
                <Text className="text-sm leading-6 text-muted dark:text-muted-dark">{t("developers.reference.limits")}</Text>
                <View className="self-start">
                    <ThemedButton
                        mode="outlined"
                        icon="file-document-outline"
                        title={t("developers.reference.spec")}
                        onPress={() => openExternal(specUrl)}
                    />
                </View>
            </Card>

            <View className="mt-4">
                <LegalLinks />
            </View>
        </Screen>
    );
}
