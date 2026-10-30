import React from "react";
import {View, Text, TouchableOpacity, ScrollView} from "react-native";
import {Feather} from "@expo/vector-icons";
import {useRouter} from "expo-router";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ThemedHeader from "@/src/components/themed/ThemedHeader";
import {useTranslation} from "react-i18next";
import {useColors} from "@/src/hooks/useColors";

const AVAILABLE_MODES = [
    {
        id: "text",
        icon: "type",
        path: "/modes/text"
    },
    {
        id: "image",
        icon: "image",
        path: "/modes/image"
    },
    {
        id: "music",
        icon: "music",
        path: "/modes/music"
    },
    {
        id: "clock",
        icon: "clock",
        path: "/modes/clock"
    },
    {
        id: "game_of_life",
        icon: "grid",
        path: "/modes/game_of_life"
    },
    {
        id: "tamagotchi",
        icon: "smile",
        path: "/modes/tamagotchi"
    },
];

export default function ModesDashboardScreen() {
    const router = useRouter();
    const {t} = useTranslation();
    const {colors} = useColors();

    return (
        <ThemedBackground>
            <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{paddingBottom: 40}}>
                <ThemedHeader>
                    {t('modes.dashboard.title')}
                </ThemedHeader>

                <View className="mt-6">
                    {AVAILABLE_MODES.map((mode) => (
                        <TouchableOpacity
                            key={mode.id}
                            onPress={() => router.push(mode.path as any)}
                            className="flex-row items-center bg-surface dark:bg-surface-dark rounded-xl p-4 mb-3 border border-outline dark:border-outline-dark"
                        >
                            <View className="w-11 h-11 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark items-center justify-center mr-4">
                                <Feather name={mode.icon as any} size={20} color={colors.accent}/>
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
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
        </ThemedBackground>
    );
}