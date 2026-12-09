import React, { useEffect, useState } from "react";
import { ActivityIndicator, AppState, Text, View } from "react-native";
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
import Tour from "@/src/components/Tour";
import GuestApiCard from "@/src/components/GuestApiCard";
import LifeMatrix from "@/src/components/LifeMatrix";
import { useIsWide } from "@/src/hooks/useIsWide";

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
    const [isCreatingVirtual, setIsCreatingVirtual] = useState(false);
    const [createError, setCreateError] = useState("");
    const isWide = useIsWide();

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

    // fallbackMode: used when switching on and no mode from before switching off is known
    const handleIdleToggle = async (val: boolean, fallbackMode: MatrixState['global']['mode'] = "text") => {
        setSaving("idle");
        const previousMode = globalMode;

        try {
            let newMode: MatrixState['global']['mode'] = "idle";
            if (val) {
                // Persisted so switching the matrix on restores the mode even after a reload
                if (previousMode !== "idle") {
                    await storage.setItem(MODE_BEFORE_IDLE_KEY, previousMode);
                }
            } else {
                const savedMode = await storage.getItem(MODE_BEFORE_IDLE_KEY);
                newMode = savedMode && savedMode !== "idle" ? savedMode as MatrixState['global']['mode'] : fallbackMode;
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

    // The quickest way to see something without hardware, so it is the main action for new accounts
    const createVirtual = async () => {
        setIsCreatingVirtual(true);
        setCreateError("");
        try {
            const res = await restService.createVirtualDevice(t('devices.virtual.defaultName'));
            if (res.ok) {
                setVirtualDevice(res.data);
                // New accounts start switched off, which would leave the new matrix black
                if (useMatrixStore.getState().matrixState.global.mode === "idle") await handleIdleToggle(false, "clock");
            } else {
                setCreateError(res.data.status === 409 ? t('devices.add.limitReached') : t('devices.actionFailed'));
            }
        } catch (e) {
            console.error("Failed to create the virtual device", e);
            setCreateError(t('common.connectionError'));
        } finally {
            setIsCreatingVirtual(false);
        }
    };

    const isIdle = globalMode === "idle";
    const modeLabel = isIdle ? t('modes.idle') : t(`modes.${globalMode}` as const);

    const openLive = () =>
        virtualDevice && router.push({ pathname: "/live", params: { device: virtualDevice.id } });

    const devicesLoading = device === undefined && !loadError;
    const hasNoDevice = device === null && !virtualDevice;

    const liveCard = virtualDevice ? (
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
                <LiveMatrix
                    deviceId={virtualDevice.id}
                    onPress={openLive}
                    className="w-64 h-64 md:w-80 md:h-80 xl:w-[28rem] xl:h-[28rem]"
                />
            </View>
        </Card>
    ) : null;

    const statusCard = (
        <Card>
            {loadError ? (
                <Banner message={loadError} />
            ) : device ? (
                <View className="flex-row items-center gap-3">
                    <StatusDot online={device.online} />
                    <Text className="flex-1 text-sm font-medium text-onSurface dark:text-onSurface-dark" numberOfLines={1}>
                        {device.name}
                    </Text>
                    <Text className="text-xs font-mono text-muted dark:text-muted-dark">
                        {device.online ? t('devices.online') : t('devices.offline')}
                    </Text>
                </View>
            ) : null}

            {loadError || device ? <View className="h-px bg-outline dark:bg-outline-dark" /> : null}

            {/* Wraps the button below in the narrow column next to the live matrix */}
            <View className="flex-row flex-wrap items-center gap-4">
                <View className="w-12 h-12 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark items-center justify-center">
                    <Feather name={modeIcon(globalMode)} size={22} color={isIdle ? colors.muted : colors.accent} />
                </View>
                <View className="flex-1 min-w-36">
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
    );

    const quickSettings = (
        <Card title={t('home.quickSettings')}>
            <SwitchRow
                label={t('home.matrixOn')}
                description={saving === "idle" ? t('home.saving') : t('home.matrixOnDescription')}
                value={!isIdle}
                onValueChange={(on) => handleIdleToggle(!on)}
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
    );

    const onboarding = (
        <Card>
            <View className="flex-col md:flex-row md:items-center md:justify-center gap-8">
                {/* Desktop only: fills the empty page with what the matrix can do */}
                {isWide ? <LifeMatrix className="w-72 h-72" accessibilityLabel={t('home.onboarding.previewLabel')} /> : null}
                <View className="flex-1 md:max-w-md gap-4">
                    <View className="gap-1">
                        <Text accessibilityRole="header" className="text-base font-semibold text-onSurface dark:text-onSurface-dark">
                            {t('home.onboarding.title')}
                        </Text>
                        <Text className="text-sm text-muted dark:text-muted-dark">{t('home.onboarding.description')}</Text>
                    </View>
                    {createError ? <Banner message={createError} /> : null}
                    <View className="flex-row flex-wrap gap-2">
                        <ThemedButton
                            mode="contained"
                            icon="monitor-eye"
                            className="my-0"
                            title={t('devices.virtual.create')}
                            onPress={createVirtual}
                            loading={isCreatingVirtual}
                            disabled={isCreatingVirtual}
                        />
                        <ThemedButton
                            mode="outlined"
                            icon="plus"
                            className="my-0"
                            title={t('devices.add.button')}
                            onPress={() => router.push("/devices")}
                        />
                    </View>
                </View>
            </View>
        </Card>
    );

    return (
        <Screen
            title={t('home.welcome', { name: authenticatedUser?.name ? `, ${authenticatedUser.name}` : '' })}
            pageTitle={t('tabs.home')}
            width={virtualDevice || hasNoDevice ? "wide" : "default"}
        >
            {isGuest ? (
                <Tour variant="guest" />
            ) : !hasNoDevice && !devicesLoading ? (
                <Tour variant="account" uuid={authenticatedUser?.uuid} />
            ) : null}

            {devicesLoading ? (
                <View className="flex-row items-center gap-2 py-4">
                    <ActivityIndicator size="small" color={colors.muted} />
                    <Text className="text-sm text-muted dark:text-muted-dark">{t('common.loading')}</Text>
                </View>
            ) : hasNoDevice ? (
                onboarding
            ) : (
                <View className="flex-col lg:flex-row lg:items-start gap-4">
                    {liveCard ? <View className="lg:flex-1">{liveCard}</View> : null}
                    <View className={`gap-4 ${liveCard ? "lg:w-80" : "w-full"}`}>
                        {statusCard}
                        {quickSettings}
                    </View>
                </View>
            )}

            {isGuest ? <GuestApiCard apiKey={guestApiKey} /> : null}
        </Screen>
    );
}
