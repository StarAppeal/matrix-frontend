import React, { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import AuthenticatedWrapper from "@/src/components/AuthenticatedWrapper";
import LiveMatrix from "@/src/components/LiveMatrix";
import PageTitle from "@/src/components/PageTitle";
import { useDevices } from "@/src/hooks/useVirtualDevice";
import ThemedButton from "@/src/components/themed/ThemedButton";

const CONTROLS_HIDE_MS = 3000;

// Keeps a wall tablet or second monitor from going dark while the matrix runs
function useWakeLock() {
    useEffect(() => {
        if (Platform.OS !== "web" || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
        let lock: WakeLockSentinel | null = null;
        let released = false;

        const request = async () => {
            if (document.visibilityState !== "visible") return;
            try {
                lock = await navigator.wakeLock.request("screen");
                if (released) lock.release().catch(() => {});
            } catch {
                // Denied, e.g. on battery saver; the page still works
            }
        };

        request();
        document.addEventListener("visibilitychange", request);
        return () => {
            released = true;
            document.removeEventListener("visibilitychange", request);
            lock?.release().catch(() => {});
        };
    }, []);
}

function useControlsVisible() {
    const [visible, setVisible] = useState(true);
    useEffect(() => {
        if (Platform.OS !== "web") return;
        let timer = setTimeout(() => setVisible(false), CONTROLS_HIDE_MS);
        const show = () => {
            setVisible(true);
            clearTimeout(timer);
            timer = setTimeout(() => setVisible(false), CONTROLS_HIDE_MS);
        };
        window.addEventListener("mousemove", show);
        window.addEventListener("touchstart", show);
        return () => {
            clearTimeout(timer);
            window.removeEventListener("mousemove", show);
            window.removeEventListener("touchstart", show);
        };
    }, []);
    return visible;
}

function LiveScreen() {
    const { t } = useTranslation();
    const router = useRouter();
    const params = useLocalSearchParams<{ device?: string }>();
    const devices = useDevices();
    const virtualDevices = devices?.filter((d) => d.kind === "virtual");
    // Only virtual devices stream frames; anything else (typo, someone else's link) would wait forever
    const deviceId = devices === undefined
        ? undefined
        : params.device
            ? virtualDevices?.find((d) => d.id === params.device)?.id
            : virtualDevices?.[0]?.id;
    const notFound = devices !== undefined && !deviceId;
    const controlsVisible = useControlsVisible() || notFound;

    useWakeLock();

    const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

    return (
        <View
            className="flex-1 bg-black items-center justify-center"
            style={Platform.OS === "web" && !controlsVisible ? ({ cursor: "none" } as object) : undefined}
        >
            <PageTitle title={t('live.title')} />
            {deviceId ? (
                <View className="w-full h-full max-w-[100vh] max-h-[100vw] aspect-square p-4">
                    <LiveMatrix deviceId={deviceId} className="w-full h-full" bezel={false} showBadge={false} />
                </View>
            ) : notFound ? (
                <View className="items-center gap-4 px-6">
                    <Text className="text-white/60 text-sm font-mono text-center">
                        {params.device ? t('live.unknownDevice') : t('live.noDevice')}
                    </Text>
                    <ThemedButton mode="contained" icon="home" title={t('notFound.home')} onPress={() => router.replace("/")} />
                </View>
            ) : null}

            {controlsVisible ? (
                <Pressable
                    onPress={close}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.close')}
                    className="absolute top-6 right-6 bg-white/10 p-3 rounded-full"
                >
                    <Feather name="x" size={24} color="white" />
                </Pressable>
            ) : null}
        </View>
    );
}

export default function LiveRoute() {
    return (
        <AuthenticatedWrapper>
            <LiveScreen />
        </AuthenticatedWrapper>
    );
}
