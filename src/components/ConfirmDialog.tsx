import React from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import CustomModal from "@/src/components/themed/CustomModal";
import ThemedButton from "@/src/components/themed/ThemedButton";

interface Props {
    isVisible: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function ConfirmDialog({ isVisible, title, description, confirmLabel, destructive, onConfirm, onCancel }: Props) {
    const { t } = useTranslation();

    return (
        <CustomModal isVisible={isVisible} onClose={onCancel}>
            <View className="w-full max-w-sm self-center rounded-2xl bg-surface dark:bg-surface-dark p-6">
                <Text className="text-lg font-semibold text-center text-onSurface dark:text-onSurface-dark mb-2">
                    {title}
                </Text>
                <Text className="text-sm text-center text-muted dark:text-muted-dark mb-6">
                    {description}
                </Text>
                <View className="gap-2">
                    <ThemedButton
                        onPress={onConfirm}
                        title={confirmLabel}
                        mode="contained"
                        className={destructive ? "bg-error" : undefined}
                    />
                    <ThemedButton onPress={onCancel} title={t('common.cancel')} mode="outlined" />
                </View>
            </View>
        </CustomModal>
    );
}
