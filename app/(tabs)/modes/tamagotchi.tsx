import React, {useCallback, useEffect, useState} from "react";
import {View, Text} from "react-native";
import {useIsFocused} from "expo-router";
import {restService, TamagotchiResponse} from "@/src/services/RestService";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import ThemedButton from "@/src/components/themed/ThemedButton";
import Banner from "@/src/components/Banner";
import {useTimeout} from "@/src/hooks/useTimeout";
import {useTranslation} from "react-i18next";
import { apiErrorMessage } from '@/src/i18n/apiError';

const POLL_INTERVAL_MS = 10 * 1000;
// The backend plays these as a 4 s animation and refuses other actions meanwhile
const BUSY_STATUSES = ["EATING", "PLAYING", "CLEANING", "AWAKING"];
const BUSY_RECHECK_MS = 4500;
const KNOWN_STATUSES = ["IDLE_HAPPY", "IDLE_SAD", "IDLE_TIRED", "SLEEPING", "DEAD", ...BUSY_STATUSES];

function ProgressBar({label, value}: { label: string, value: number }) {
    const colorClass = value < 25 ? "bg-error dark:bg-error-dark" : "bg-primary";

    return (
        <View className="mb-3">
            <View className="flex-row justify-between mb-1 px-1">
                <Text className="text-xs font-semibold text-onSurface dark:text-onSurface-dark">{label}</Text>
                <Text className="text-xs font-mono text-muted dark:text-muted-dark">{Math.round(value)}%</Text>
            </View>
            <View className="h-2 w-full bg-surfaceVariant dark:bg-surfaceVariant-dark rounded-full overflow-hidden">
                <View className={`h-full ${colorClass}`} style={{width: `${Math.max(0, Math.min(100, value))}%`}}/>
            </View>
        </View>
    );
}

export default function TamagotchiScreen() {
    const {t} = useTranslation();
    const isFocused = useIsFocused();
    const [stats, setStats] = useState<TamagotchiResponse | null>(null);
    const [loadingAction, setLoadingAction] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const scheduleUnlock = useTimeout();
    const scheduleRecheck = useTimeout();
    // Bumped to load the stats again right away
    const [reloadKey, setReloadKey] = useState(0);
    const reload = useCallback(() => setReloadKey((key) => key + 1), []);

    useEffect(() => {
        if (!isFocused) return;

        let cancelled = false;
        const fetchStats = async () => {
            try {
                const res = await restService.getTamagotchi();
                if (!cancelled && res.ok && res.data) {
                    setStats(res.data);
                }
            } catch (e) {
                console.error("Failed to fetch Tamagotchi stats", e);
            }
        };

        fetchStats();
        const interval = setInterval(fetchStats, POLL_INTERVAL_MS);
        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [isFocused, reloadKey]);

    const isBusy = !!stats && BUSY_STATUSES.includes(stats.status);
    // Without this the buttons would stay locked until the next poll
    useEffect(() => {
        if (isBusy && isFocused) scheduleRecheck(reload, BUSY_RECHECK_MS);
    }, [isBusy, isFocused, stats, reload, scheduleRecheck]);

    const performAction = async (action: "feed" | "play" | "clean" | "sleep" | "awake" | "revive") => {
        setLoadingAction(true);
        setActionError(null);
        try {
            let res;
            if (action === "feed") res = await restService.feedTamagotchi();
            else if (action === "play") res = await restService.playTamagotchi();
            else if (action === "clean") res = await restService.cleanTamagotchi();
            else if (action === "sleep") res = await restService.sleepTamagotchi();
            else if (action === "awake") res = await restService.awakeTamagotchi();
            else if (action === "revive") res = await restService.reviveTamagotchi();

            if (res?.ok && res.data) {
                setStats(res.data);
            } else {
                setActionError(res && !res.ok ? apiErrorMessage(res.data, t('modes.tamagotchiScreen.actionFailed')) : t('modes.tamagotchiScreen.actionFailed'));
                if (res && !res.ok && res.data.code === "PET_BUSY") reload();
            }
        } catch (e) {
            console.error(`Tamagotchi action "${action}" failed`, e);
            setActionError(t('common.connectionError'));
        } finally {
            scheduleUnlock(() => setLoadingAction(false), 1000);
        }
    };

    const isDead = stats?.status === "DEAD";
    const isSleeping = stats?.status === "SLEEPING";
    const actionsLocked = loadingAction || isDead || isBusy;
    const statusLabel = stats && !isDead && KNOWN_STATUSES.includes(stats.status)
        ? t(`modes.tamagotchiScreen.status.${stats.status}`)
        : null;

    return (
        <ModeScreenLayout
            mode="tamagotchi"
            title={t('modes.tamagotchiScreen.title')}
            subtitle={t('modes.tamagotchiScreen.subtitle')}
            hidePreview={true}
            disableSave={false}
        >
            {statusLabel ? (
                <View className="flex-row items-center gap-2" accessibilityLiveRegion="polite">
                    <Text className="text-sm text-muted dark:text-muted-dark">{t('modes.tamagotchiScreen.statusLabel')}</Text>
                    <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark">{statusLabel}</Text>
                </View>
            ) : null}

            <View>
                <ProgressBar label={t('modes.tamagotchiScreen.hunger')} value={stats?.hunger || 0}/>
                <ProgressBar label={t('modes.tamagotchiScreen.energy')} value={stats?.energy || 0}/>
                <ProgressBar label={t('modes.tamagotchiScreen.happiness')} value={stats?.happiness || 0}/>
                <ProgressBar label={t('modes.tamagotchiScreen.hygiene')} value={stats?.hygiene || 0}/>
            </View>

            <View className="flex-row flex-wrap justify-between gap-y-3">
                <View className="w-[48%]">
                    <ThemedButton
                        mode="outlined"
                        title={t('modes.tamagotchiScreen.feed')}
                        icon="food-apple"
                        onPress={() => performAction("feed")}
                        disabled={actionsLocked || isSleeping}
                    />
                </View>
                <View className="w-[48%]">
                    <ThemedButton
                        mode="outlined"
                        title={t('modes.tamagotchiScreen.play')}
                        icon="tennis-ball"
                        onPress={() => performAction("play")}
                        disabled={actionsLocked || isSleeping}
                    />
                </View>
                <View className="w-[48%]">
                    <ThemedButton
                        mode="outlined"
                        title={t('modes.tamagotchiScreen.clean')}
                        icon="shower"
                        onPress={() => performAction("clean")}
                        disabled={actionsLocked || isSleeping}
                    />
                </View>
                <View className="w-[48%]">
                    <ThemedButton
                        mode="outlined"
                        title={isSleeping ? t('modes.tamagotchiScreen.wakeUp') : t('modes.tamagotchiScreen.sleep')}
                        icon={isSleeping ? "weather-sunny" : "weather-night"}
                        onPress={() => performAction((isSleeping ? "awake" : "sleep"))}
                        disabled={actionsLocked}
                    />
                </View>
            </View>

            {isBusy ? (
                <Text className="text-xs text-muted dark:text-muted-dark">{t('modes.tamagotchiScreen.busyHint')}</Text>
            ) : isSleeping ? (
                <Text className="text-xs text-muted dark:text-muted-dark">{t('modes.tamagotchiScreen.sleepingHint')}</Text>
            ) : null}

            {actionError ? <Banner message={actionError}/> : null}

            {isDead ? (
                <>
                    <Banner message={t('modes.tamagotchiScreen.dead')}/>
                    <ThemedButton mode="contained" title={t('modes.tamagotchiScreen.revive')} onPress={() => performAction("revive")}/>
                </>
            ) : null}
        </ModeScreenLayout>
    );
}
