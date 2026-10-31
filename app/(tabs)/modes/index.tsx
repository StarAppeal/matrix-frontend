import React from "react";
import {View, Text, Pressable} from "react-native";
import {Feather} from "@expo/vector-icons";
import {useRouter} from "expo-router";
import Screen from "@/src/components/Screen";
import {useTranslation} from "react-i18next";
import {useColors} from "@/src/hooks/useColors";
import {MODES} from "@/src/core/modes";

export default function ModesDashboardScreen() {
    const router = useRouter();
    const {t} = useTranslation();
    const {colors} = useColors();

    return (
        <Screen title={t('modes.dashboard.title')} width="wide">
            <View className="gap-3 md:flex-row md:flex-wrap">
                {MODES.map((mode) => (
                    <Pressable
                        key={mode.id}
                        onPress={() => router.push(mode.path)}
                        accessibilityRole="link"
                        className="flex-row items-center bg-surface dark:bg-surface-dark rounded-xl p-4 border border-outline dark:border-outline-dark md:w-[calc(50%_-_6px)] lg:w-[calc(33.333%_-_8px)] hover:border-outlineStrong dark:hover:border-outlineStrong-dark active:opacity-80"
                    >
                        <View className="w-11 h-11 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark items-center justify-center mr-4">
                            <Feather name={mode.icon} size={20} color={colors.accent}/>
                        </View>

                        <View className="flex-1">
                            <Text className="text-onSurface dark:text-onSurface-dark font-semibold text-base mb-0.5">
                                {t(`modes.${mode.id}` as any)}
                            </Text>
                            <Text className="text-muted dark:text-muted-dark text-sm">
                                {t(`modes.descriptions.${mode.id}` as any)}
                            </Text>
                        </View>

                        <Feather name="chevron-right" size={20} color={colors.muted}/>
                    </Pressable>
                ))}
            </View>
        </Screen>
    );
}