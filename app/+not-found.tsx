import React from "react";
import { Text, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ThemedButton from "@/src/components/themed/ThemedButton";
import PixelWordmark from "@/src/components/PixelWordmark";
import PageTitle from "@/src/components/PageTitle";

// Direction overrides (e.g. U+202E) would show "txt.exe" as "exe.txt"
const BIDI_CONTROLS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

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
                    {/* break-all: a long path without spaces would otherwise widen the page on phones */}
                    <Text selectable className="text-xs font-mono text-center break-all text-muted dark:text-muted-dark">
                        {pathname.replace(BIDI_CONTROLS, "")}
                    </Text>
                </View>
                <ThemedButton mode="contained" icon="home" title={t("notFound.home")} onPress={() => router.replace("/")} />
            </View>
        </ThemedBackground>
    );
}
