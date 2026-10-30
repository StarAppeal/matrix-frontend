import React, { useState } from "react";
import { View } from "react-native";
import Banner from "@/src/components/Banner";
import { useTranslation } from "react-i18next";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { useMatrixStore } from "@/src/stores";
import { restService } from "@/src/services/RestService";
import { MatrixState } from "@/src/model/User";
import { useTimeout } from "@/src/hooks/useTimeout";

interface SaveToMatrixButtonProps {
    mode: MatrixState['global']['mode'];
    className?: string;
    disabled?: boolean;
}

export default function SaveToMatrixButton({ mode, className, disabled }: SaveToMatrixButtonProps) {
    const { t } = useTranslation();
    const setGlobalMode = useMatrixStore((s) => s.setGlobalMode);

    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);
    const scheduleFeedbackReset = useTimeout();

    const handleSave = async () => {
        setSaving(true);
        setFeedback(null);

        try {
            setGlobalMode(mode);

            const updatedState = useMatrixStore.getState().matrixState;

            const response = await restService.updateLastState(updatedState);

            if (response.ok) {
                setFeedback({ type: 'success', message: t('common.saved') });
            } else {
                setFeedback({ type: 'error', message: t('common.saveError') });
            }
        } catch (error) {
            console.error("Error saving:", error);
            setFeedback({ type: 'error', message: t('common.connectionError') });
        } finally {
            setSaving(false);

            scheduleFeedbackReset(() => setFeedback(null), 3000);
        }
    };

    return (
        <View className={`gap-2 ${className || ''}`}>
            {feedback && <Banner variant={feedback.type} message={feedback.message} />}
            <ThemedButton
                mode="contained"
                onPress={handleSave}
                title={saving ? t('common.saving') : t('common.sendToMatrix')}
                icon="send"
                disabled={saving || disabled}
            />
        </View>
    );
}

