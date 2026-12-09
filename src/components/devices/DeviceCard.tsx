import React, { useState } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useRouter } from "expo-router";
import ThemedButton from "@/src/components/themed/ThemedButton";
import ThemedTextInput from "@/src/components/themed/ThemedTextInput";
import CustomModal from "@/src/components/themed/CustomModal";
import ConfirmDialog from "@/src/components/ConfirmDialog";
import Banner from "@/src/components/Banner";
import DialogCard from "@/src/components/DialogCard";
import StatusDot from "@/src/components/devices/StatusDot";
import { ApiResponse, Device, restService } from "@/src/services/RestService";
import { useAuth } from "@/src/stores/authStore";
import { isGuestUser } from "@/src/model/User";

type Dialog = "rename" | "wifiReset" | "remove" | null;

interface Props {
    device: Device;
    onChanged: () => void;
}

export default function DeviceCard({ device, onChanged }: Props) {
    const { t, i18n } = useTranslation();
    const router = useRouter();
    const isVirtual = device.kind === "virtual";
    // A demo keeps exactly its one virtual matrix
    const isGuest = useAuth((s) => isGuestUser(s.authenticatedUser));
    const [dialog, setDialog] = useState<Dialog>(null);
    const [newName, setNewName] = useState(device.name);
    const [isBusy, setIsBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const formatDate = (iso: string) =>
        new Date(iso).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });

    const status = isVirtual
        ? device.online ? t('devices.virtual.watched') : t('devices.virtual.notWatched')
        : device.online
        ? t('devices.online')
        : device.lastSeenAt
            ? t('devices.lastSeen', { date: formatDate(device.lastSeenAt) })
            : t('devices.neverSeen');

    const run = async (action: () => Promise<ApiResponse<unknown>>, onSuccess: () => void) => {
        setDialog(null);
        setIsBusy(true);
        setError("");
        setNotice("");
        try {
            const res = await action();
            if (res.ok) {
                onSuccess();
            } else {
                setError(res.data.status === 409 ? t('devices.offlineError') : t('devices.actionFailed'));
            }
        } catch (e) {
            console.error("Device action failed", e);
            setError(t('common.connectionError'));
        } finally {
            setIsBusy(false);
        }
    };

    const rename = () => {
        const name = newName.trim();
        if (!name || name === device.name) {
            setDialog(null);
            return;
        }
        run(() => restService.renameDevice(device.id, name), onChanged);
    };

    const resetWifi = () =>
        run(() => restService.resetDeviceWifi(device.id), () => {
            setNotice(t('devices.wifiReset.started'));
            onChanged();
        });

    const remove = () => run(() => restService.removeDevice(device.id), onChanged);

    return (
        <View className="bg-surface dark:bg-surface-dark rounded-xl p-5 border border-outline dark:border-outline-dark gap-1">
            <View className="flex-row items-center gap-3">
                <StatusDot online={device.online} label={device.online ? t('devices.online') : t('devices.offline')} />
                <Text className="flex-1 text-base font-semibold text-onSurface dark:text-onSurface-dark">
                    {device.name}
                </Text>
                {isVirtual ? (
                    <Text className="text-xs font-mono text-muted dark:text-muted-dark px-2 py-0.5 rounded-full border border-outline dark:border-outline-dark">
                        {t('devices.virtual.badge')}
                    </Text>
                ) : null}
            </View>

            <Text className="text-sm text-muted dark:text-muted-dark mt-1">{status}</Text>
            {device.firmwareVersion ? (
                <Text className="text-xs font-mono text-muted dark:text-muted-dark">
                    {t('devices.firmware', { version: device.firmwareVersion })}
                </Text>
            ) : null}

            {error ? <Banner message={error} className="mt-3" /> : null}
            {notice ? <Banner variant="success" message={notice} className="mt-3" /> : null}

            <View className="flex-row flex-wrap gap-x-3 mt-3">
                {isVirtual ? (
                    <ThemedButton
                        mode="contained"
                        compact
                        icon="eye"
                        title={t('live.open')}
                        onPress={() => router.push({ pathname: "/live", params: { device: device.id } })}
                    />
                ) : null}
                {!isGuest ? (
                    <ThemedButton
                        mode="outlined"
                        compact
                        icon="pencil"
                        title={t('devices.rename.button')}
                        disabled={isBusy}
                        onPress={() => {
                            setNewName(device.name);
                            setDialog("rename");
                        }}
                    />
                ) : null}
                {!isVirtual ? (
                    <ThemedButton
                        mode="outlined"
                        compact
                        icon="wifi-off"
                        title={t('devices.wifiReset.button')}
                        disabled={isBusy || !device.online}
                        onPress={() => setDialog("wifiReset")}
                    />
                ) : null}
                {!isGuest ? (
                    <ThemedButton
                        mode="text"
                        compact
                        icon="link-variant-off"
                        title={t('devices.remove.button')}
                        disabled={isBusy}
                        onPress={() => setDialog("remove")}
                    />
                ) : null}
            </View>
            {!device.online && !isVirtual ? (
                <Text className="text-xs text-muted dark:text-muted-dark mt-1">
                    {t('devices.wifiReset.onlyOnline')}
                </Text>
            ) : null}

            <CustomModal isVisible={dialog === "rename"} onClose={() => setDialog(null)}>
                <DialogCard
                    title={t('devices.rename.title')}
                    actions={
                        <>
                            <ThemedButton mode="text" onPress={() => setDialog(null)} title={t('common.cancel')} className="my-0" />
                            <ThemedButton mode="contained" onPress={rename} disabled={!newName.trim()} title={t('common.save')} className="my-0" />
                        </>
                    }
                >
                    <ThemedTextInput
                        label={t('devices.rename.label')}
                        value={newName}
                        onChangeText={setNewName}
                        maxLength={40}
                        showCounter
                        autoFocus
                        returnKeyType="done"
                        onSubmitEditing={rename}
                    />
                </DialogCard>
            </CustomModal>

            <ConfirmDialog
                isVisible={dialog === "wifiReset"}
                title={t('devices.wifiReset.confirmTitle')}
                description={t('devices.wifiReset.confirmDescription')}
                confirmLabel={t('devices.wifiReset.confirm')}
                onConfirm={resetWifi}
                onCancel={() => setDialog(null)}
            />

            <ConfirmDialog
                isVisible={dialog === "remove"}
                title={t('devices.remove.confirmTitle', { name: device.name })}
                description={isVirtual ? t('devices.virtual.removeDescription') : t('devices.remove.confirmDescription')}
                confirmLabel={t('devices.remove.confirm')}
                destructive
                onConfirm={remove}
                onCancel={() => setDialog(null)}
            />
        </View>
    );
}
