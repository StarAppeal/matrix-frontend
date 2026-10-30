import React from "react";
import { Modal, Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";

export interface Props {
    isVisible: boolean;
    onClose: () => void;
    // Render your own card; only the card itself blocks backdrop presses
    children: React.ReactNode;
}

const CustomModal = ({ isVisible, onClose, children }: Props) => {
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
                {/* box-none: the wrapper spans the full width, so presses next to the card must reach the backdrop */}
                <View style={{ pointerEvents: 'box-none' }}>
                    {children}
                </View>
            </View>
        </Modal>
    );
};

export default CustomModal;
