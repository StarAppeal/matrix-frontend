import React, { useEffect, useState } from "react";
import { AppState, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useIsFocused, useRouter } from "expo-router";
import { useAuth } from "@/src/stores/authStore";
import Screen from "@/src/components/Screen";
import SwitchRow from "@/src/components/SwitchRow";
import SliderRow from "@/src/components/SliderRow";
import Card from "@/src/components/Card";
import Banner from "@/src/components/Banner";
import StatusDot from "@/src/components/devices/StatusDot";
import { useMatrixStore } from "@/src/stores";
import { Device, restService } from "@/src/services/RestService";
import ThemedButton from "@/src/components/themed/ThemedButton";
import LiveMatrix from "@/src/components/LiveMatrix";
import { useColors } from "@/src/hooks/useColors";
import { modeIcon } from "@/src/core/modes";
import { useTranslation } from "react-i18next";
import { isGuestUser, MatrixState } from "@/src/model/User";
import { MODE_BEFORE_IDLE_KEY, storage } from "@/src/utils/secureStorage";
import GuestTour from "@/src/components/GuestTour";
import GuestApiCard from "@/src/components/GuestApiCard";

const LIVE_REFRESH_INTERVAL_MS = 30_000;
// Right after login or a foreground refresh the user is fresh enough
const FOCUS_REFRESH_MAX_AGE_MS = 5_000;

export default function HomeScreen() {
    const authenticatedUser = useAuth((s) => s.authenticatedUser);
    const { t } = useTranslation();
    const globalMode = useMatrixStore(s => s.matrixState.global.mode);
    const setGlobalMode = useMatrixStore(s => s.setGlobalMode);
    const brightness = useMatrixStore(s => s.matrixState.global.brightness);
    const setGlobalBrightness = useMatrixStore(s => s.setGlobalBrightness);
    const beginGlobalSave = useMatrixStore(s => s.beginGlobalSave);
    const endSave = useMatrixStore(s => s.endSave);
    const refreshUser = useAuth((s) => s.refreshUser);
    const guestApiKey = useAuth((s) => s.guestApiKey);
    const isGuest = isGuestUser(authenticatedUser);

    // One save at a time: each one sends the whole global section, so overlapping saves could undo each other
    const [saving, setSaving] = useState<"idle" | "brightness" | null>(null);
    const isSaving = saving !== null;
    const [brightnessError, setBrightnessError] = useState(false);
    const router = useRouter();
    const isFocused = useIsFocused();
    const { colors } = useColors();

    // undefined = still loading, null = no device paired
    const [device, setDevice] = useState<Device | null | undefined>(undefined);
    const [virtualDevice, setVirtualDevice] = useState<Device | null>(null);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        if (!isFocused) return;

        let cancelled = false;
        restService.getDevices()
            .then((res) => {
                if (cancelled) return;
                if (res.ok) {
                    setDevice(res.data.find((d) => d.kind !== "virtual") ?? null);
                    setVirtualDevice(res.data.find((d) => d.kind === "virtual") ?? null);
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

    // The app has no push channel from the backend, so the current mode is reloaded while Home is visible
    useEffect(() => {
        if (isFocused) refreshUser({ maxAgeMs: FOCUS_REFRESH_MAX_AGE_MS }).catch(() => {});
    }, [isFocused, refreshUser]);

    const hasLiveMatrix = !!virtualDevice;
    useEffect(() => {
        if (!isFocused || !hasLiveMatrix) return;
        const interval = setInterval(() => {
            // Hidden tabs keep their timers; the foreground refresh catches up when it comes back
            if (AppState.currentState === 'active') refreshUser().catch(() => {});
        }, LIVE_REFRESH_INTERVAL_MS);
        return () => clearInterval(interval);
    }, [isFocused, hasLiveMatrix, refreshUser]);

    const handleIdleToggle = async (val: boolean) => {
        setSaving("idle");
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
            const sent = beginGlobalSave();
            let ok = false;
            try {
                ok = (await restService.updateLastState(sent)).ok;
            } finally {
                endSave(ok ? sent : undefined);
            }
            if (!ok) setGlobalMode(previousMode);
        } catch (e) {
            console.error("Error while toggling idle", e);
            setGlobalMode(previousMode);
        } finally {
            setSaving(null);
        }
    };

    // Saved right away: `global` is not kept as a draft, so the next server refresh would reset it
    const handleBrightnessCommit = async (value: number) => {
        const previous = useMatrixStore.getState().matrixState.global.brightness;
        if (value === previous) return;

        setSaving("brightness");
        setBrightnessError(false);
        setGlobalBrightness(value);
        const sent = beginGlobalSave();
        let ok = false;
        try {
            ok = (await restService.updateLastState(sent)).ok;
        } catch (e) {
            console.error("Error while saving brightness", e);
        } finally {
            endSave(ok ? sent : undefined);
            setSaving(null);
        }
        if (!ok) {
            setBrightnessError(true);
            if (useMatrixStore.getState().matrixState.global.brightness === value) setGlobalBrightness(previous);
        }
    };

    const isIdle = globalMode === "idle";
    const modeLabel = isIdle ? t('home.displayOff') : t(`modes.${globalMode}` as const);

    const openLive = () =>
        virtualDevice && router.push({ pathname: "/live", params: { device: virtualDevice.id } });

    return (
        <Screen
            title={t('home.welcome', { name: authenticatedUser?.name ? `, ${authenticatedUser.name}` : '' })}
            pageTitle={t('tabs.home')}
        >
            {isGuest ? <GuestTour /> : null}

            {virtualDevice ? (
                <Card
                    title={t('live.title')}
                    description={t('live.description')}
                    action={
                        <ThemedButton
                            mode="outlined"
                            compact
                            className="my-0"
                            icon="fullscreen"
                            title={t('live.fullscreen')}
                            onPress={openLive}
                        />
                    }
                >
                    <View className="items-center">
                        <LiveMatrix deviceId={virtualDevice.id} onPress={openLive} />
                    </View>
                </Card>
            ) : null}

            {device === null && !virtualDevice ? (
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
                    ) : device === null ? null : (
                        <View className="flex-row items-center gap-3">
                            <StatusDot online={!!device?.online} />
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

                    {device === null && !loadError ? null : <View className="h-px bg-outline dark:bg-outline-dark" />}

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

            {isGuest ? <GuestApiCard apiKey={guestApiKey} /> : null}

            <Card title={t('home.quickSettings')}>
                <SwitchRow
                    label={t('home.energySaving')}
                    description={saving === "idle" ? t('home.saving') : t('home.energySavingDescription')}
                    value={isIdle}
                    onValueChange={handleIdleToggle}
                    disabled={isSaving}
                />
                <View className="h-px bg-outline dark:bg-outline-dark" />
                <SliderRow
                    label={t('home.brightness')}
                    description={brightnessError ? t('common.saveError') : undefined}
                    value={brightness}
                    minimumValue={5}
                    maximumValue={100}
                    step={5}
                    formatValue={(v) => `${Math.round(v)} %`}
                    onCommit={handleBrightnessCommit}
                    disabled={isSaving}
                />
            </Card>
        </Screen>
    );
}
