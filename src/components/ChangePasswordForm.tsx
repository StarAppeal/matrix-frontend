import React, {useRef, useState} from "react";
import { TextInputInstance, View } from "react-native";
import { ApiResponse, restService } from "@/src/services/RestService";
import PasswordInput from "@/src/components/PasswordInput";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { Text } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { useTimeout } from "@/src/hooks/useTimeout";


interface ChangePasswordFormProps {
    onSuccess: () => void;
    onCancel: () => void;
}

export default function ChangePasswordForm({ onSuccess, onCancel }: ChangePasswordFormProps) {
    const { t } = useTranslation();
    const [currentPassword, setCurrentPassword] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [apiResponse, setApiResponse] = useState<ApiResponse<{ message: string }> | null>(null);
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

        let response: ApiResponse<{ message: string }>;
        try {
            response = await restService.changeSelfPassword(currentPassword, password, confirmPassword);
        } catch (e) {
            console.error("Error changing password:", e);
            setApiResponse({ ok: false, data: { message: t('common.connectionError') } });
            return;
        }
        setApiResponse(response);

        if (response.ok) {
            scheduleSuccess(onSuccess, 1500);
        }
    };

    return (
        <View className="p-6 rounded-xl self-center w-full max-w-[400px] bg-surface dark:bg-surface-dark">
            <Text
                variant="titleMedium"
                className="text-lg font-semibold mb-4 text-onSurface dark:text-onSurface-dark"
            >
                {t('password.changePassword')}
            </Text>

            {apiResponse && apiResponse.data?.message && (
                <View className={`my-3 p-3 rounded-lg ${apiResponse.ok ? 'bg-success/10' : 'bg-error/10'}`}>
                    <Text variant="bodyMedium" className={`text-center font-medium ${apiResponse.ok ? 'text-success dark:text-success-dark' : 'text-error dark:text-error-dark'}`}>
                        {apiResponse.data.message}
                    </Text>
                </View>
            )}

            {!apiResponse?.ok && (
                <View className="gap-2">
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

            <View className="flex-row justify-end gap-3 mt-5">
                {apiResponse?.ok ? (
                    <ThemedButton mode="contained" onPress={onCancel} title={t('common.close')} className="flex-1" />
                ) : (
                    <>
                        <ThemedButton mode="outlined" onPress={onCancel} title={t('common.cancel')} />
                        <ThemedButton mode="contained" onPress={handleConfirm} title={t('password.confirm')} />
                    </>
                )}
            </View>
        </View>
    );
}

