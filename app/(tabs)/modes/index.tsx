import React from "react";
import {View, Text, TouchableOpacity, ScrollView} from "react-native";
import {Feather} from "@expo/vector-icons";
import {useRouter} from "expo-router";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ThemedHeader from "@/src/components/themed/ThemedHeader";
import {useTranslation} from "react-i18next";

const AVAILABLE_MODES = [
    {
        id: "text",
        icon: "type",
        path: "/modes/text",
        color: "bg-blue-500"
    },
    {
        id: "image",
        icon: "image",
        path: "/modes/image",
        color: "bg-green-500"
    },
    {
        id: "music",
        icon: "music",
        path: "/modes/music",
        color: "bg-purple-500"
    },
    {
        id: "clock",
        icon: "clock",
        path: "/modes/clock",
        color: "bg-orange-500"
    },
    {
        id: "game_of_life",
        icon: "cpu",
        path: "/modes/game_of_life",
        color: "bg-teal-500"
    },
    {
        id: "tamagotchi",
        icon: "github",
        path: "/modes/tamagotchi",
        color: "bg-fuchsia-500"
    },
];

export default function ModesDashboardScreen() {
    const router = useRouter();
    const {t} = useTranslation();

    return (
        <ThemedBackground>
            <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{paddingBottom: 40}}>
                <ThemedHeader subtitle={t('modes.dashboard.subtitle')}>
                    {t('modes.dashboard.title')}
                </ThemedHeader>

                <View className="mt-6">
                    {AVAILABLE_MODES.map((mode) => (
                        <TouchableOpacity
                            key={mode.id}
                            onPress={() => router.push(mode.path as any)}
                            className="flex-row items-center bg-surface dark:bg-surface-dark rounded-2xl p-4 mb-3 shadow-sm border border-outline/10"
                        >
                            <View className={`w-12 h-12 rounded-full ${mode.color} items-center justify-center mr-4`}>
                                <Feather name={mode.icon as any} size={24} color="white"/>
                            </View>

                            <View className="flex-1">
                                <Text className="text-onSurface dark:text-onSurface-dark font-bold text-base mb-1">
                                    {t(`modes.${mode.id}` as any)}
                                </Text>
                                <Text className="text-muted dark:text-muted-dark text-xs">
                                    {t(`modes.descriptions.${mode.id}` as any)}
                                </Text>
                            </View>

                            <Feather name="chevron-right" size={24} color="#888"/>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
        </ThemedBackground>
    );
}