import React from 'react';
import { Pressable, View, Text } from 'react-native';
import { useTranslation } from 'react-i18next';

type Props = {
    color: [number, number, number];
    onPress: () => void;
    title?: string;
    className?: string;
};

const ThemedColorPickerButton = ({ color, onPress, title, className }: Props) => {
    const { t } = useTranslation();
    const displayTitle = title || t('common.selectColor');
    const rgbColor = `rgb(${color.join(',')})`;

    return (
        <Pressable
            className={`flex-row items-center py-3 px-4 rounded-lg border gap-3 
                bg-surface dark:bg-surface-dark 
                border-outlineStrong dark:border-outlineStrong-dark 
                active:opacity-80
                ${className || ''}`}
            onPress={onPress}
        >
            <View
                className="w-7 h-7 rounded-md border border-outline dark:border-outline-dark"
                style={{ backgroundColor: rgbColor }}
            />
            <Text className="text-base font-medium text-onSurface dark:text-onSurface-dark">{displayTitle}</Text>
        </Pressable>
    );
};

export default ThemedColorPickerButton;

