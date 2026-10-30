import React from "react";
import { useTranslation } from "react-i18next";
import CustomModal from "@/src/components/themed/CustomModal";
import ThemedButton from "@/src/components/themed/ThemedButton";
import DialogCard from "@/src/components/DialogCard";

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
            <DialogCard
                title={title}
                description={description}
                actions={
                    <>
                        <ThemedButton onPress={onCancel} title={t('common.cancel')} mode="text" className="my-0" />
                        <ThemedButton
                            onPress={onConfirm}
                            title={confirmLabel}
                            mode="contained"
                            destructive={destructive}
                            className="my-0"
                        />
                    </>
                }
            />
        </CustomModal>
    );
}
