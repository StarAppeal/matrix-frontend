import React, {useEffect, useState} from "react";
import {View, Text} from "react-native";
import {useIsFocused} from "expo-router";
import {restService} from "@/src/services/RestService";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import ThemedButton from "@/src/components/themed/ThemedButton";
import {useTranslation} from "react-i18next";

interface TamoStats {
    hunger: number;
    happiness: number;
    energy: number;
    hygiene: number;
    status: string;
}

function ProgressBar({label, value, colorClass}: { label: string, value: number, colorClass: string }) {
    return (
        <View className="mb-3">
            <View className="flex-row justify-between mb-1 px-1">
                <Text className="text-xs font-semibold text-onSurface dark:text-onSurface-dark">{label}</Text>
                <Text className="text-xs font-mono text-muted dark:text-muted-dark">{Math.round(value)}%</Text>
            </View>
            <View className="h-3 w-full bg-outline/20 dark:bg-outline-dark/20 rounded-full overflow-hidden">
                <View className={`h-full ${colorClass}`} style={{width: `${Math.max(0, Math.min(100, value))}%`}}/>
            </View>
        </View>
    );
}

export default function TamagotchiScreen() {
    const {t} = useTranslation();
    const isFocused = useIsFocused();
    const [stats, setStats] = useState<TamoStats | null>(null);
    const [loadingAction, setLoadingAction] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);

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
                setActionError(t('common.error'));
            }
        } catch (e) {
            console.error(`Tamagotchi action "${action}" failed`, e);
            setActionError(t('common.connectionError'));
        } finally {
            setTimeout(() => setLoadingAction(false), 1000);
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
                <ProgressBar label={`🍎 ${t('modes.tamagotchiScreen.hunger')}`} value={stats?.hunger || 0} colorClass="bg-red-500"/>
                <ProgressBar label={`⚡ ${t('modes.tamagotchiScreen.energy')}`} value={stats?.energy || 0} colorClass="bg-yellow-400"/>
                <ProgressBar label={`🎾 ${t('modes.tamagotchiScreen.happiness')}`} value={stats?.happiness || 0} colorClass="bg-green-400"/>
                <ProgressBar label={`🧽 ${t('modes.tamagotchiScreen.hygiene')}`} value={stats?.hygiene || 0} colorClass="bg-cyan-400"/>
            </View>

            <View className="flex-row flex-wrap justify-between gap-y-3">
                <View className="w-[48%]">
                    <ThemedButton
                        mode="contained"
                        title={t('modes.tamagotchiScreen.feed')}
                        icon="food-apple"
                        onPress={() => performAction("feed")}
                        disabled={loadingAction || isDead || isSleeping}
                        className="bg-red-500/20 border border-red-500"
                    />
                </View>
                <View className="w-[48%]">
                    <ThemedButton
                        mode="contained"
                        title={t('modes.tamagotchiScreen.play')}
                        icon="tennis-ball"
                        onPress={() => performAction("play")}
                        disabled={loadingAction || isDead || isSleeping}
                        className="bg-yellow-400/20 border border-yellow-400"
                    />
                </View>
                <View className="w-[48%]">
                    <ThemedButton
                        mode="contained"
                        title={t('modes.tamagotchiScreen.clean')}
                        icon="shower"
                        onPress={() => performAction("clean")}
                        disabled={loadingAction || isDead || isSleeping}
                        className="bg-cyan-400/20 border border-cyan-400"
                    />
                </View>
                <View className="w-[48%]">
                    <ThemedButton
                        mode="contained"
                        title={isSleeping ? t('modes.tamagotchiScreen.wakeUp') : t('modes.tamagotchiScreen.sleep')}
                        icon={isSleeping ? "weather-sunny" : "weather-night"}
                        onPress={() => performAction((isSleeping ? "awake" : "sleep"))}
                        disabled={loadingAction || isDead}
                        className={isSleeping ? "bg-orange-500/20 border border-orange-500 text-orange-500" : "bg-blue-500/20 border border-blue-500 text-blue-500"}
                    />
                </View>
            </View>

            {actionError && (
                <Text className="text-sm text-error dark:text-error-dark text-center mt-2">
                    {actionError}
                </Text>
            )}

            {isDead && (
                <>
                <View className="mt-4 p-3 bg-red-500/10 rounded-xl border border-red-500/30">
                    <Text className="text-center text-red-500 font-bold">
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