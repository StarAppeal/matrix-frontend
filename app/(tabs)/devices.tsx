import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useIsFocused } from "expo-router";
import { useTranslation } from "react-i18next";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ThemedHeader from "@/src/components/themed/ThemedHeader";
import ThemedButton from "@/src/components/themed/ThemedButton";
import CustomModal from "@/src/components/themed/CustomModal";
import ErrorMessage from "@/src/components/ErrorMessage";
import AddDeviceForm from "@/src/components/devices/AddDeviceForm";
import DeviceCard from "@/src/components/devices/DeviceCard";
import { Device, restService } from "@/src/services/RestService";

const REFRESH_INTERVAL_MS = 10 * 1000;

export default function DevicesScreen() {
    const { t } = useTranslation();
    const isFocused = useIsFocused();
    const [devices, setDevices] = useState<Device[] | null>(null);
    const [loadError, setLoadError] = useState("");
    const [isAdding, setIsAdding] = useState(false);

    const [refreshKey, setRefreshKey] = useState(0);
    const reload = () => setRefreshKey((key) => key + 1);

    // Polled so the online status follows the device without a manual reload
    useEffect(() => {
        if (!isFocused) return;

        let cancelled = false;
        const loadDevices = async () => {
            try {
                const res = await restService.getDevices();
                if (cancelled) return;
                if (res.ok) {
                    setDevices(res.data);
                    setLoadError("");
                } else {
                    setLoadError(t('devices.loadError'));
                }
            } catch (e) {
                console.error("Failed to load devices", e);
                if (!cancelled) setLoadError(t('common.connectionError'));
            }
        };

        loadDevices();
        const interval = setInterval(loadDevices, REFRESH_INTERVAL_MS);
        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [isFocused, refreshKey, t]);

    const hasDevices = !!devices && devices.length > 0;

    return (
        <ThemedBackground>
            <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{paddingBottom: 40}}>
                <View className="gap-4">
                    <ThemedHeader subtitle={t('devices.subtitle')}>
                        {t('devices.title')}
                    </ThemedHeader>

                    {loadError ? <ErrorMessage message={loadError} /> : null}

                    {devices === null && !loadError ? (
                        <Text className="text-sm text-muted dark:text-muted-dark">{t('common.loading')}</Text>
                    ) : null}

                    {devices?.length === 0 ? (
                        <View className="bg-surface dark:bg-surface-dark rounded-2xl p-5 border border-outline/10">
                            <Text className="text-base font-semibold text-onSurface dark:text-onSurface-dark mb-2">
                                {t('devices.empty.title')}
                            </Text>
                            <Text className="text-sm text-muted dark:text-muted-dark">
                                {t('devices.empty.steps')}
                            </Text>
                        </View>
                    ) : null}

                    {devices?.map((device) => (
                        <DeviceCard key={device.id} device={device} onChanged={reload} />
                    ))}

                    {devices !== null ? (
                        <ThemedButton
                            mode="contained"
                            icon="plus"
                            title={t('devices.add.button')}
                            onPress={() => setIsAdding(true)}
                        />
                    ) : null}
                </View>
            </ScrollView>

            <CustomModal isVisible={isAdding} onClose={() => setIsAdding(false)}>
                <AddDeviceForm
                    hasPairedDevice={hasDevices}
                    onPaired={() => {
                        setIsAdding(false);
                        reload();
                    }}
                    onCancel={() => setIsAdding(false)}
                />
            </CustomModal>
        </ThemedBackground>
    );
}
