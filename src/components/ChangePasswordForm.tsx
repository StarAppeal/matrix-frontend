import React, {useRef, useState} from "react";
import { Platform, TextInputInstance, View } from "react-native";
import { useAuthStore } from "@/src/stores/authStore";
import { ApiResponse, restService } from "@/src/services/RestService";
import PasswordInput from "@/src/components/PasswordInput";
import ThemedButton from "@/src/components/themed/ThemedButton";
import DialogCard from "@/src/components/DialogCard";
import Banner from "@/src/components/Banner";
import { useTranslation } from "react-i18next";
import { useTimeout } from "@/src/hooks/useTimeout";
import { apiErrorMessage } from '@/src/i18n/apiError';


interface ChangePasswordFormProps {
    onSuccess: () => void;
    onCancel: () => void;
}

export default function ChangePasswordForm({ onSuccess, onCancel }: ChangePasswordFormProps) {
    const { t } = useTranslation();
    const [currentPassword, setCurrentPassword] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [apiResponse, setApiResponse] = useState<ApiResponse<{ message: string; token?: string }> | null>(null);
    const scheduleSuccess = useTimeout();

    const newPasswordRef = useRef<TextInputInstance>(null);
    const confirmPasswordRef = useRef<TextInputInstance>(null);

    const handleConfirm = async () => {
        if (!currentPassword || !password || !confirmPassword) {
            setApiResponse({ ok: false, data: { message: t('password.fillAllFields') } });
            return;
        }
        if (password !== confirmPassword) {
            setApiResponse({ ok: false, data: { message: t('password.mismatch') } });
            return;
        }

        let response: ApiResponse<{ message: string; token?: string }>;
        try {
            response = await restService.changeSelfPassword(currentPassword, password, confirmPassword);
        } catch (e) {
            console.error("Error changing password:", e);
            setApiResponse({ ok: false, data: { message: t('common.connectionError') } });
            return;
        }
        setApiResponse(response);

        if (response.ok) {
            // The old token was revoked by the password change; native keeps the new one
            if (Platform.OS !== 'web' && response.data.token) {
                useAuthStore.setState({ token: response.data.token });
            }
            scheduleSuccess(onSuccess, 1500);
        }
    };

    return (
        <DialogCard
            title={t('password.changePassword')}
            actions={apiResponse?.ok ? (
                <ThemedButton mode="contained" onPress={onCancel} title={t('common.close')} className="my-0" />
            ) : (
                <>
                    <ThemedButton mode="text" onPress={onCancel} title={t('common.cancel')} className="my-0" />
                    <ThemedButton mode="contained" onPress={handleConfirm} title={t('password.confirm')} className="my-0" />
                </>
            )}
        >
            {apiResponse && apiResponse.data?.message && (
                <Banner
                    variant={apiResponse.ok ? "success" : "error"}
                    message={apiResponse.ok ? apiResponse.data.message : apiErrorMessage(apiResponse.data)}
                    className="mb-2"
                />
            )}

            {!apiResponse?.ok && (
                <View>
                    <PasswordInput
                        label={t('password.currentPassword')}
                        value={currentPassword}
                        onChangeText={setCurrentPassword}
                        returnKeyType="next"
                        onSubmitEditing={() => newPasswordRef.current?.focus()}
                        submitBehavior="submit"
                    />
                    <PasswordInput
                        ref={newPasswordRef}
                        label={t('password.newPassword')}
                        value={password}
                        onChangeText={setPassword}
                        returnKeyType="next"
                        onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                        submitBehavior="submit"
                    />
                    <PasswordInput
                        ref={confirmPasswordRef}
                        label={t('password.confirmPassword')}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        returnKeyType="go"
                        onSubmitEditing={handleConfirm}
                    />
                </View>
            )}
        </DialogCard>
    );
}

