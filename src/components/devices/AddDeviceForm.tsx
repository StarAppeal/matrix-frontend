import React, { useState } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import ThemedButton from "@/src/components/themed/ThemedButton";
import ThemedTextInput from "@/src/components/themed/ThemedTextInput";
import ErrorMessage from "@/src/components/ErrorMessage";
import { Device, restService } from "@/src/services/RestService";
import { isCompletePairingCode } from "@/src/utils/pairingCode";

interface Props {
    hasPairedDevice: boolean;
    onPaired: (device: Device) => void;
    onCancel: () => void;
}

export default function AddDeviceForm({ hasPairedDevice, onPaired, onCancel }: Props) {
    const { t } = useTranslation();
    const [code, setCode] = useState("");
    const [name, setName] = useState("");
    const [error, setError] = useState("");
    const [isPairing, setIsPairing] = useState(false);

    const canSubmit = isCompletePairingCode(code) && !isPairing;

    const handlePair = async () => {
        if (!canSubmit) return;
        setIsPairing(true);
        setError("");
        try {
            const res = await restService.pairDevice(code, name.trim() || undefined);
            if (res.ok) {
                onPaired(res.data);
                return;
            }
            if (res.data.status === 404) {
                setError(t('devices.add.invalidCode'));
            } else if (res.data.status === 429) {
                setError(t('devices.add.tooManyAttempts'));
            } else {
                setError(t('devices.add.failed'));
            }
        } catch (e) {
            console.error("Pairing failed", e);
            setError(t('common.connectionError'));
        } finally {
            setIsPairing(false);
        }
    };

    return (
        <View className="p-6 rounded-2xl self-center w-full max-w-[400px] bg-surface dark:bg-surface-dark">
            <Text className="text-lg font-semibold mb-2 text-onSurface dark:text-onSurface-dark">
                {t('devices.add.title')}
            </Text>
            <Text className="text-sm text-muted dark:text-muted-dark mb-2">
                {t('devices.add.description')}
            </Text>

            <ThemedTextInput
                label={t('devices.add.codeLabel')}
                placeholder="K7F-2QX"
                value={code}
                onChangeText={(text) => {
                    setCode(text);
                    setError("");
                }}
                autoCapitalize="characters"
                autoCorrect={false}
                autoFocus
                maxLength={9}
                returnKeyType="go"
                onSubmitEditing={handlePair}
            />
            <ThemedTextInput
                label={t('devices.add.nameLabel')}
                placeholder={t('devices.defaultName')}
                value={name}
                onChangeText={setName}
                maxLength={40}
                returnKeyType="go"
                onSubmitEditing={handlePair}
            />

            {hasPairedDevice && (
                <Text className="text-xs text-muted dark:text-muted-dark mt-1">
                    {t('devices.add.replacesExisting')}
                </Text>
            )}

            {error ? <ErrorMessage message={error} className="mt-3" /> : null}

            <View className="flex-row justify-end gap-3 mt-5">
                <ThemedButton mode="outlined" onPress={onCancel} title={t('common.cancel')} />
                <ThemedButton
                    mode="contained"
                    onPress={handlePair}
                    disabled={!canSubmit}
                    loading={isPairing}
                    title={t('devices.add.submit')}
                />
            </View>
        </View>
    );
}
