import React, {useEffect, useState} from "react";
import {View, Text} from "react-native";
import {useIsFocused} from "expo-router";
import {restService, TamagotchiResponse} from "@/src/services/RestService";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import ThemedButton from "@/src/components/themed/ThemedButton";
import ErrorMessage from "@/src/components/ErrorMessage";
import {useTimeout} from "@/src/hooks/useTimeout";
import {useTranslation} from "react-i18next";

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
        const interval = setInterval(fetchStats, 10 * 1000);
        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [isFocused]);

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
                setActionError((res && !res.ok && res.data.message) || t('common.error'));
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

    return (
        <ModeScreenLayout
            mode="tamagotchi"
            title={t('modes.tamagotchiScreen.title')}
            subtitle={t('modes.tamagotchiScreen.subtitle')}
            icon="smile"
            hidePreview={true}
            settingsTitle={t('modes.tamagotchiScreen.settingsTitle')}
            settingsDescription={t('modes.tamagotchiScreen.settingsDescription')}
            disableSave={false}
        >
            <View className="mb-4">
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
                        disabled={loadingAction || isDead || isSleeping}
                    />
                </View>
                <View className="w-[48%]">
                    <ThemedButton
                        mode="outlined"
                        title={t('modes.tamagotchiScreen.play')}
                        icon="tennis-ball"
                        onPress={() => performAction("play")}
                        disabled={loadingAction || isDead || isSleeping}
                    />
                </View>
                <View className="w-[48%]">
                    <ThemedButton
                        mode="outlined"
                        title={t('modes.tamagotchiScreen.clean')}
                        icon="shower"
                        onPress={() => performAction("clean")}
                        disabled={loadingAction || isDead || isSleeping}
                    />
                </View>
                <View className="w-[48%]">
                    <ThemedButton
                        mode="outlined"
                        title={isSleeping ? t('modes.tamagotchiScreen.wakeUp') : t('modes.tamagotchiScreen.sleep')}
                        icon={isSleeping ? "weather-sunny" : "weather-night"}
                        onPress={() => performAction((isSleeping ? "awake" : "sleep"))}
                        disabled={loadingAction || isDead}
                    />
                </View>
            </View>

            {actionError && <ErrorMessage message={actionError} className="mt-4"/>}

            {isDead && (
                <>
                <View className="mt-4 p-3 bg-error/10 rounded-lg">
                    <Text className="text-center text-error dark:text-error-dark font-semibold">
                        {t('modes.tamagotchiScreen.dead')}
                    </Text>
                </View>
            <ThemedButton mode="contained" title={t('modes.tamagotchiScreen.revive')} onPress={() => performAction("revive")
            } />
                </>
            )}
        </ModeScreenLayout>
    );
}