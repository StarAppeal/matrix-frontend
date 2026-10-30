import React, { useState } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import ThemedButton from "@/src/components/themed/ThemedButton";
import ThemedTextInput from "@/src/components/themed/ThemedTextInput";
import CustomModal from "@/src/components/themed/CustomModal";
import ConfirmDialog from "@/src/components/ConfirmDialog";
import ErrorMessage from "@/src/components/ErrorMessage";
import { ApiResponse, Device, restService } from "@/src/services/RestService";

type Dialog = "rename" | "wifiReset" | "remove" | null;

interface Props {
    device: Device;
    onChanged: () => void;
}

export default function DeviceCard({ device, onChanged }: Props) {
    const { t, i18n } = useTranslation();
    const [dialog, setDialog] = useState<Dialog>(null);
    const [newName, setNewName] = useState(device.name);
    const [isBusy, setIsBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const formatDate = (iso: string) =>
        new Date(iso).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });

    const status = device.online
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
        <View className="bg-surface dark:bg-surface-dark rounded-xl p-5 border border-outline dark:border-outline-dark">
            <View className="flex-row items-center gap-3">
                <View
                    className={`w-3 h-3 rounded-full ${device.online ? 'bg-success' : 'bg-muted dark:bg-muted-dark'}`}
                    accessibilityLabel={device.online ? t('devices.online') : t('devices.offline')}
                />
                <Text className="flex-1 text-base font-semibold text-onSurface dark:text-onSurface-dark">
                    {device.name}
                </Text>
            </View>

            <Text className="text-sm text-muted dark:text-muted-dark mt-2">{status}</Text>
            {device.firmwareVersion ? (
                <Text className="text-xs text-muted dark:text-muted-dark mt-1">
                    {t('devices.firmware', { version: device.firmwareVersion })}
                </Text>
            ) : null}

            {error ? <ErrorMessage message={error} className="mt-3" /> : null}
            {notice ? (
                <View className="mt-3 p-3 rounded-xl bg-success/10">
                    <Text className="text-sm text-center font-medium text-onSurface dark:text-onSurface-dark">
                        {notice}
                    </Text>
                </View>
            ) : null}

            <View className="flex-row flex-wrap gap-x-3 mt-3">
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
                <ThemedButton
                    mode="outlined"
                    compact
                    icon="wifi-off"
                    title={t('devices.wifiReset.button')}
                    disabled={isBusy || !device.online}
                    onPress={() => setDialog("wifiReset")}
                />
                <ThemedButton
                    mode="text"
                    compact
                    icon="link-variant-off"
                    title={t('devices.remove.button')}
                    disabled={isBusy}
                    onPress={() => setDialog("remove")}
                />
            </View>
            {!device.online ? (
                <Text className="text-xs text-muted dark:text-muted-dark">
                    {t('devices.wifiReset.onlyOnline')}
                </Text>
            ) : null}

            <CustomModal isVisible={dialog === "rename"} onClose={() => setDialog(null)}>
                <View className="p-6 rounded-xl self-center w-full max-w-[400px] bg-surface dark:bg-surface-dark">
                    <Text className="text-lg font-semibold mb-2 text-onSurface dark:text-onSurface-dark">
                        {t('devices.rename.title')}
                    </Text>
                    <ThemedTextInput
                        label={t('devices.rename.label')}
                        value={newName}
                        onChangeText={setNewName}
                        maxLength={40}
                        autoFocus
                        returnKeyType="done"
                        onSubmitEditing={rename}
                    />
                    <View className="flex-row justify-end gap-3 mt-5">
                        <ThemedButton mode="outlined" onPress={() => setDialog(null)} title={t('common.cancel')} />
                        <ThemedButton mode="contained" onPress={rename} disabled={!newName.trim()} title={t('common.save')} />
                    </View>
                </View>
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
                description={t('devices.remove.confirmDescription')}
                confirmLabel={t('devices.remove.confirm')}
                destructive
                onConfirm={remove}
                onCancel={() => setDialog(null)}
            />
        </View>
    );
}
