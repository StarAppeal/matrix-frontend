import React from 'react';
import { TouchableOpacity, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { storage, LANGUAGE_KEY } from '../utils/secureStorage';

export default function LanguageSwitcher() {
    const { i18n } = useTranslation();

    const toggleLanguage = async () => {
        const newLang = i18n.language === 'en' ? 'de' : 'en';
        i18n.changeLanguage(newLang);
        await storage.setItem(LANGUAGE_KEY, newLang);
    };

    return (
        <TouchableOpacity onPress={toggleLanguage} className="mr-4 px-2 py-1 rounded-lg border border-outlineStrong dark:border-outlineStrong-dark">
            <Text className="text-xs text-onSurface dark:text-onSurface-dark font-semibold">
                {i18n.language === 'en' ? 'EN' : 'DE'}
            </Text>
        </TouchableOpacity>
    );
}
