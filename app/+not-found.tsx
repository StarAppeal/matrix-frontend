import React from "react";
import { Text, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ThemedButton from "@/src/components/themed/ThemedButton";
import PixelWordmark from "@/src/components/PixelWordmark";
import PageTitle from "@/src/components/PageTitle";

export default function NotFoundScreen() {
    const { t } = useTranslation();
    const router = useRouter();
    const pathname = usePathname();

    return (
        <ThemedBackground>
            <PageTitle title={t("notFound.title")} />
            <View className="flex-1 justify-center items-center w-full max-w-md self-center px-4 py-8 gap-6">
                <PixelWordmark text="404" pixel={10} accessibilityLabel={t("notFound.code")} />
                <View className="items-center gap-2">
                    <Text accessibilityRole="header" className="text-2xl font-display text-center text-onSurface dark:text-onSurface-dark">
                        {t("notFound.title")}
                    </Text>
                    <Text className="text-sm text-center text-muted dark:text-muted-dark">
                        {t("notFound.description")}
                    </Text>
                    <Text selectable className="text-xs font-mono text-center text-muted dark:text-muted-dark">
                        {pathname}
                    </Text>
                </View>
                <ThemedButton mode="contained" icon="home" title={t("notFound.home")} onPress={() => router.replace("/")} />
            </View>
        </ThemedBackground>
    );
}
