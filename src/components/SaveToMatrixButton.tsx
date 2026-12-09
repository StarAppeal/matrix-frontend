import React, { useState } from "react";
import { View } from "react-native";
import Banner from "@/src/components/Banner";
import { useTranslation } from "react-i18next";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { useMatrixStore } from "@/src/stores";
import { ApiResponse, restService } from "@/src/services/RestService";
import { MatrixState } from "@/src/model/User";
import { useTimeout } from "@/src/hooks/useTimeout";
import { apiErrorMessage } from "@/src/i18n/apiError";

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
    onSaved?: () => void,
    // Says where the content went, e.g. that no matrix is connected yet
    successMessage?: string
): SaveToMatrixState {
    const { t } = useTranslation();
    const setGlobalMode = useMatrixStore((s) => s.setGlobalMode);
    const beginSave = useMatrixStore((s) => s.beginSave);
    const endSave = useMatrixStore((s) => s.endSave);

    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<Feedback>(null);
    const scheduleFeedbackReset = useTimeout();

    const save = async () => {
        setSaving(true);
        setFeedback(null);

        try {
            if (!send) setGlobalMode(mode);
            const sent = beginSave();
            let response: ApiResponse<unknown> | undefined;
            try {
                response = send ? await send() : await restService.updateLastState(sent);
            } finally {
                // A custom send() does not save the matrix state, so serverState stays as it is
                endSave(response?.ok && !send ? sent : undefined);
            }

            if (response.ok) {
                setFeedback({ type: 'success', message: successMessage ?? t('common.saved') });
                onSaved?.();
            } else {
                setFeedback({ type: 'error', message: apiErrorMessage(response.data, t('common.saveError')) });
            }
        } catch (error) {
            console.error("Error saving:", error);
            setFeedback({ type: 'error', message: t('common.connectionError') });
        } finally {
            setSaving(false);

            scheduleFeedbackReset(() => setFeedback(null), 4000);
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
