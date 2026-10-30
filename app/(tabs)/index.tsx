import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useIsFocused, useRouter } from "expo-router";
import { useAuth } from "@/src/stores/authStore";
import Screen from "@/src/components/Screen";
import SwitchRow from "@/src/components/SwitchRow";
import Card from "@/src/components/Card";
import Banner from "@/src/components/Banner";
import { useMatrixStore } from "@/src/stores";
import { Device, restService } from "@/src/services/RestService";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { useColors } from "@/src/hooks/useColors";
import { modeIcon } from "@/src/core/modes";
import { useTranslation } from "react-i18next";
import { MatrixState } from "@/src/model/User";
import { MODE_BEFORE_IDLE_KEY, storage } from "@/src/utils/secureStorage";

export default function HomeScreen() {
    const authenticatedUser = useAuth((s) => s.authenticatedUser);
    const { t } = useTranslation();
    const globalMode = useMatrixStore(s => s.matrixState.global.mode);
    const setGlobalMode = useMatrixStore(s => s.setGlobalMode);

    const [isSaving, setIsSaving] = useState(false);
    const router = useRouter();
    const isFocused = useIsFocused();
    const { colors } = useColors();

    // undefined = still loading, null = no device paired
    const [device, setDevice] = useState<Device | null | undefined>(undefined);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        if (!isFocused) return;

        let cancelled = false;
        restService.getDevices()
            .then((res) => {
                if (cancelled) return;
                if (res.ok) {
                    setDevice(res.data[0] ?? null);
                    setLoadError("");
                } else {
                    // Keep the last known device: a failed request is not the same as "no device"
                    setLoadError(t('devices.loadError'));
                }
            })
            .catch((e) => {
                console.error("Failed to load devices", e);
                if (!cancelled) setLoadError(t('common.connectionError'));
            });
        return () => {
            cancelled = true;
        };
    }, [isFocused, t]);

    const handleIdleToggle = async (val: boolean) => {
        setIsSaving(true);
        const previousMode = globalMode;

        try {
            let newMode: MatrixState['global']['mode'] = "idle";
            if (val) {
                // Persisted so turning energy saving off restores the mode even after a reload
                if (previousMode !== "idle") {
                    await storage.setItem(MODE_BEFORE_IDLE_KEY, previousMode);
                }
            } else {
                const savedMode = await storage.getItem(MODE_BEFORE_IDLE_KEY);
                newMode = savedMode && savedMode !== "idle" ? savedMode as MatrixState['global']['mode'] : "text";
            }

            setGlobalMode(newMode);
            const updatedState = useMatrixStore.getState().matrixState;
            const response = await restService.updateLastState(updatedState);
            if (!response.ok) {
                setGlobalMode(previousMode);
            }
        } catch (e) {
            console.error("Error while toggling idle", e);
            setGlobalMode(previousMode);
        } finally {
            setIsSaving(false);
        }
    };

    const isIdle = globalMode === "idle";
    const modeLabel = isIdle ? t('home.displayOff') : t(`modes.${globalMode}` as const);

    return (
        <Screen title={t('home.welcome', { name: authenticatedUser?.name ? `, ${authenticatedUser.name}` : '' })}>
            {device === null ? (
                <Card
                    title={t('devices.empty.title')}
                    action={
                        <ThemedButton
                            mode="contained"
                            compact
                            className="my-0"
                            title={t('devices.add.button')}
                            onPress={() => router.push("/devices")}
                        />
                    }
                />
            ) : (
                <Card>
                    {loadError ? (
                        <Banner message={loadError} />
                    ) : (
                        <View className="flex-row items-center gap-3">
                            <View
                                className={`w-2.5 h-2.5 rounded-full ${device?.online ? 'bg-success dark:bg-success-dark' : 'bg-outlineStrong dark:bg-outlineStrong-dark'}`}
                            />
                            <Text className="flex-1 text-sm font-medium text-onSurface dark:text-onSurface-dark" numberOfLines={1}>
                                {device?.name ?? t('common.loading')}
                            </Text>
                            {device ? (
                                <Text className="text-xs font-mono text-muted dark:text-muted-dark">
                                    {device.online ? t('devices.online') : t('devices.offline')}
                                </Text>
                            ) : null}
                        </View>
                    )}

                    <View className="h-px bg-outline dark:bg-outline-dark" />

                    <View className="flex-row items-center gap-4">
                        <View className="w-12 h-12 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark items-center justify-center">
                            <Feather name={modeIcon(globalMode)} size={22} color={isIdle ? colors.muted : colors.accent} />
                        </View>
                        <View className="flex-1">
                            <Text className="text-xs text-muted dark:text-muted-dark">{t('home.currentMode')}</Text>
                            <Text className="text-lg font-display text-onSurface dark:text-onSurface-dark">{modeLabel}</Text>
                        </View>
                        <ThemedButton
                            mode="outlined"
                            compact
                            className="my-0"
                            title={t('home.chooseMode')}
                            onPress={() => router.push("/modes")}
                        />
                    </View>
                </Card>
            )}

            <Card title={t('home.quickSettings')}>
                <SwitchRow
                    label={t('home.energySaving')}
                    description={isSaving ? t('home.saving') : t('home.energySavingDescription')}
                    value={isIdle}
                    onValueChange={handleIdleToggle}
                    disabled={isSaving}
                />
            </Card>
        </Screen>
    );
}
