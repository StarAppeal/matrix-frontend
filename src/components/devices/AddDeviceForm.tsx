import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import ThemedButton from "@/src/components/themed/ThemedButton";
import ThemedTextInput from "@/src/components/themed/ThemedTextInput";
import Banner from "@/src/components/Banner";
import DialogCard from "@/src/components/DialogCard";
import { Device, restService } from "@/src/services/RestService";
import { isCompletePairingCode, normalizePairingCode, PAIRING_CODE_LENGTH } from "@/src/utils/pairingCode";

interface Props {
    onPaired: (device: Device) => void;
    onCancel: () => void;
}

export default function AddDeviceForm({ onPaired, onCancel }: Props) {
    const { t } = useTranslation();
    const [code, setCode] = useState("");
    const [name, setName] = useState("");
    const [error, setError] = useState("");
    const [isPairing, setIsPairing] = useState(false);

    const canSubmit = isCompletePairingCode(code) && !isPairing;
    // Says why "Connect" stays disabled
    const missingChars = Math.max(0, PAIRING_CODE_LENGTH - normalizePairingCode(code).length);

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
            } else if (res.data.status === 409) {
                setError(t('devices.add.limitReached'));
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
        <DialogCard
            title={t('devices.add.title')}
            description={t('devices.add.description')}
            actions={
                <>
                    <ThemedButton mode="text" onPress={onCancel} title={t('common.cancel')} className="my-0" />
                    <ThemedButton
                        mode="contained"
                        onPress={handlePair}
                        disabled={!canSubmit}
                        loading={isPairing}
                        title={t('devices.add.submit')}
                        className="my-0"
                    />
                </>
            }
        >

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
                description={missingChars > 0 ? t('devices.add.codeMissing', { count: missingChars }) : undefined}
                returnKeyType="go"
                onSubmitEditing={handlePair}
            />
            <ThemedTextInput
                label={t('devices.add.nameLabel')}
                placeholder={t('devices.defaultName')}
                value={name}
                onChangeText={setName}
                maxLength={40}
                showCounter
                returnKeyType="go"
                onSubmitEditing={handlePair}
            />

            {error ? <Banner message={error} className="mt-3" /> : null}
        </DialogCard>
    );
}
