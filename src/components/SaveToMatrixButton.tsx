import React, { useState } from "react";
import { View } from "react-native";
import Banner from "@/src/components/Banner";
import { useTranslation } from "react-i18next";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { useMatrixStore } from "@/src/stores";
import { ApiResponse, restService } from "@/src/services/RestService";
import { MatrixState } from "@/src/model/User";
import { useTimeout } from "@/src/hooks/useTimeout";

type Feedback = { type: 'success' | 'error', message: string } | null;

export interface SaveToMatrixState {
    saving: boolean;
    feedback: Feedback;
    save: () => Promise<void>;
}

/**
 * Save state for SaveToMatrixButton. Kept in the screen rather than the button, because the button
 * moves between two places when the window crosses the wide breakpoint and would lose its feedback.
 */
export function useSaveToMatrix(
    mode: MatrixState['global']['mode'],
    send?: () => Promise<ApiResponse<unknown>>,
    onSaved?: () => void
): SaveToMatrixState {
    const { t } = useTranslation();
    const setGlobalMode = useMatrixStore((s) => s.setGlobalMode);
    const markSaved = useMatrixStore((s) => s.markSaved);

    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<Feedback>(null);
    const scheduleFeedbackReset = useTimeout();

    const save = async () => {
        setSaving(true);
        setFeedback(null);

        try {
            let response: ApiResponse<unknown>;
            if (send) {
                response = await send();
            } else {
                setGlobalMode(mode);
                const sent = useMatrixStore.getState().matrixState;
                response = await restService.updateLastState(sent);
                if (response.ok && useMatrixStore.getState().matrixState === sent) {
                    markSaved();
                }
            }

            if (response.ok) {
                setFeedback({ type: 'success', message: t('common.saved') });
                onSaved?.();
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

    return { saving, feedback, save };
}

interface SaveToMatrixButtonProps {
    state: SaveToMatrixState;
    className?: string;
    disabled?: boolean;
}

export default function SaveToMatrixButton({ state, className, disabled }: SaveToMatrixButtonProps) {
    const { t } = useTranslation();
    const { saving, feedback, save } = state;

    return (
        <View className={`gap-2 ${className || ''}`}>
            {feedback && <Banner variant={feedback.type} message={feedback.message} />}
            <ThemedButton
                mode="contained"
                onPress={save}
                title={saving ? t('common.saving') : t('common.sendToMatrix')}
                icon="send"
                disabled={saving || disabled}
            />
        </View>
    );
}
