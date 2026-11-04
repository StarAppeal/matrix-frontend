import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import { useIsFocused } from "expo-router";
import { useTranslation } from "react-i18next";
import Screen from "@/src/components/Screen";
import Card from "@/src/components/Card";
import ThemedButton from "@/src/components/themed/ThemedButton";
import CustomModal from "@/src/components/themed/CustomModal";
import Banner from "@/src/components/Banner";
import AddDeviceForm from "@/src/components/devices/AddDeviceForm";
import DeviceCard from "@/src/components/devices/DeviceCard";
import { Device, restService } from "@/src/services/RestService";
import { useAuth } from "@/src/stores/authStore";
import { isGuestUser } from "@/src/model/User";

const REFRESH_INTERVAL_MS = 10 * 1000;

export default function DevicesScreen() {
    const { t } = useTranslation();
    const isFocused = useIsFocused();
    // Guests only get the virtual matrix; pairing hardware is refused by the backend
    const isGuest = useAuth((s) => isGuestUser(s.authenticatedUser));
    const [devices, setDevices] = useState<Device[] | null>(null);
    const [loadError, setLoadError] = useState("");
    const [isAdding, setIsAdding] = useState(false);
    const [isCreatingVirtual, setIsCreatingVirtual] = useState(false);
    const [virtualError, setVirtualError] = useState("");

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

    const createVirtual = async () => {
        setIsCreatingVirtual(true);
        setVirtualError("");
        try {
            const res = await restService.createVirtualDevice(t('devices.virtual.defaultName'));
            if (res.ok) {
                reload();
            } else {
                setVirtualError(res.data.status === 409 ? t('devices.add.limitReached') : t('devices.actionFailed'));
            }
        } catch (e) {
            console.error("Failed to create the virtual device", e);
            setVirtualError(t('common.connectionError'));
        } finally {
            setIsCreatingVirtual(false);
        }
    };

    const hasVirtual = !!devices?.some((device) => device.kind === "virtual");

    return (
        <Screen title={t('devices.title')}>
            {loadError ? <Banner message={loadError} /> : null}

            {devices === null && !loadError ? (
                <Text className="text-sm text-muted dark:text-muted-dark">{t('common.loading')}</Text>
            ) : null}

            {devices?.length === 0 ? (
                <Card title={t('devices.empty.title')} description={t('devices.empty.steps')} />
            ) : null}

            {devices?.map((device) => (
                <DeviceCard key={device.id} device={device} onChanged={reload} />
            ))}

            {isGuest ? <Banner variant="info" message={t('guest.noPairing')} /> : null}

            {devices !== null && !isGuest ? (
                <ThemedButton
                    mode="contained"
                    icon="plus"
                    title={t('devices.add.button')}
                    onPress={() => setIsAdding(true)}
                />
            ) : null}

            {devices !== null && !hasVirtual ? (
                <Card title={t('devices.virtual.createTitle')} description={t('devices.virtual.createDescription')}>
                    {virtualError ? <Banner message={virtualError} /> : null}
                    <ThemedButton
                        mode="outlined"
                        icon="monitor-eye"
                        title={t('devices.virtual.create')}
                        disabled={isCreatingVirtual}
                        onPress={createVirtual}
                        className="my-0"
                    />
                </Card>
            ) : null}

            <CustomModal isVisible={isAdding} onClose={() => setIsAdding(false)}>
                <AddDeviceForm
                    onPaired={() => {
                        setIsAdding(false);
                        reload();
                    }}
                    onCancel={() => setIsAdding(false)}
                />
            </CustomModal>
        </Screen>
    );
}
