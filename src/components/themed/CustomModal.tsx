import React from "react";
import { Modal, Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";

export interface Props {
    isVisible: boolean;
    onClose: () => void;
    children: React.ReactNode;
    className?: string;
}

const CustomModal = ({ isVisible, onClose, children, className }: Props) => {
    const { t } = useTranslation();

    return (
        <Modal
            visible={isVisible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-center px-5">
                {/* Backdrop sits behind the content, so taps on the content don't close the modal */}
                <Pressable
                    className="absolute inset-0 bg-black/60"
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.close')}
                />
                <View className={`p-4 rounded-2xl ${className || ''}`}>
                    {children}
                </View>
            </View>
        </Modal>
    );
};

export default CustomModal;
