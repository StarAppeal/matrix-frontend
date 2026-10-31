import React from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import type { BottomTabBarProps } from "expo-router/tabs";
import { useColors } from "@/src/hooks/useColors";
import PixelWordmark from "@/src/components/PixelWordmark";
import { useAuth } from "@/src/stores/authStore";

// Desktop replacement for the bottom tab bar; same routes, same tabPress events
export default function SideNav({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
    const { colors } = useColors();
    const { t } = useTranslation();
    const router = useRouter();
    const logout = useAuth((s) => s.logout);

    return (
        <View className="w-64 h-full px-3 pt-6 pb-4 gap-1 bg-surface dark:bg-surface-dark border-r border-outline dark:border-outline-dark">
            {/* Narrower inset than the items: the wordmark is 215px wide, px-3 would leave only 208px */}
            <View className="px-1 pb-8">
                <PixelWordmark pixel={3} showUnlit={false} />
            </View>

            {state.routes.map((route, index) => {
                const { options } = descriptors[route.key];
                const isFocused = state.index === index;
                const color = isFocused ? colors.onAccentContainer : colors.muted;
                const label = typeof options.title === "string" ? options.title : route.name;

                const onPress = () => {
                    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                    if (!isFocused && !event.defaultPrevented) {
                        navigateToTab(route.key);
                    }
                };

                return (
                    <Pressable
                        key={route.key}
                        onPress={onPress}
                        testID={`nav-${route.name}`}
                        accessibilityRole="link"
                        accessibilityState={{ selected: isFocused }}
                        className={`flex-row items-center gap-3 px-3 py-2.5 rounded-lg ${
                            isFocused
                                ? "bg-accentContainer dark:bg-accentContainer-dark"
                                : "hover:bg-surfaceVariant dark:hover:bg-surfaceVariant-dark"
                        }`}
                    >
                        {options.tabBarIcon?.({ focused: isFocused, color, size: 20 })}
                        <Text
                            className={`text-sm font-medium ${
                                isFocused
                                    ? "text-onAccentContainer dark:text-onAccentContainer-dark"
                                    : "text-onSurface dark:text-onSurface-dark"
                            }`}
                        >
                            {label}
                        </Text>
                    </Pressable>
                );
            })}

            {/* Last item, pushed to the bottom */}
            <View className="mt-auto pt-3 border-t border-outline dark:border-outline-dark">
                <Pressable
                    onPress={() => logout().then(() => router.replace("/login"))}
                    accessibilityRole="button"
                    testID="nav-logout"
                    className="flex-row items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-surfaceVariant dark:hover:bg-surfaceVariant-dark"
                >
                    <Feather name="log-out" size={20} color={colors.muted} />
                    <Text className="text-sm font-medium text-onSurface dark:text-onSurface-dark">
                        {t('settings.logout')}
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}
