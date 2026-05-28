import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import CustomModal from "@/src/components/themed/CustomModal";
import ThemedButton from "@/src/components/themed/ThemedButton";
import ChangePasswordForm from "./ChangePasswordForm";

export default function ChangePasswordFeature() {
    const { t } = useTranslation();
    const [isModalVisible, setIsModalVisible] = useState(false);

    const closeModal = () => {
        setIsModalVisible(false);
    };

    return (
        <>
            <ThemedButton
                mode="outlined"
                icon="key-variant"
                onPress={() => setIsModalVisible(true)}
                title={t('password.changePassword')}
            />

            <CustomModal
                isVisible={isModalVisible}
                onClose={closeModal}
            >
                <ChangePasswordForm
                    onSuccess={closeModal}
                    onCancel={closeModal}
                />
            </CustomModal>
        </>
    );
}