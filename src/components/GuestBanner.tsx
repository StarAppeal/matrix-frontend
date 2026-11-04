import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/src/stores/authStore";
import { isGuestUser } from "@/src/model/User";
import { hoursLeft } from "@/src/utils/guestSession";
import { useColors } from "@/src/hooks/useColors";
import ThemedButton from "@/src/components/themed/ThemedButton";

const TICK_MS = 60_000;

export default function GuestBanner() {
    const user = useAuth((s) => s.authenticatedUser);
    const logout = useAuth((s) => s.logout);
    const router = useRouter();
    const { t } = useTranslation();
    const { colors } = useColors();
    const [now, setNow] = useState(() => Date.now());

    const isGuest = isGuestUser(user);
    useEffect(() => {
        if (!isGuest) return;
        const interval = setInterval(() => setNow(Date.now()), TICK_MS);
        return () => clearInterval(interval);
    }, [isGuest]);

    if (!isGuest) return null;

    const hours = hoursLeft(user?.guestExpiresAt, now);
    const end = () => logout().then(() => router.replace("/login"));

    return (
        <View
            accessibilityRole="summary"
            className="flex-row items-center gap-3 px-4 py-2 bg-accentContainer dark:bg-accentContainer-dark border-b border-outline dark:border-outline-dark"
        >
            <Feather name="clock" size={16} color={colors.accent} />
            <Text className="flex-1 text-sm font-medium text-onSurface dark:text-onSurface-dark">
                {t("guest.banner", { count: hours })}
            </Text>
            <ThemedButton mode="text" compact className="my-0" title={t("guest.end")} onPress={end} />
        </View>
    );
}
