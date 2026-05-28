import React from 'react';
import { View, TouchableOpacity, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { saveInStorage, LANGUAGE_KEY } from '../utils/secureStorage';

export default function LanguageSwitcher() {
    const { i18n } = useTranslation();

    const toggleLanguage = async () => {
        const newLang = i18n.language === 'en' ? 'de' : 'en';
        i18n.changeLanguage(newLang);
        await saveInStorage(LANGUAGE_KEY, newLang);
    };

    return (
        <TouchableOpacity onPress={toggleLanguage} className="mr-4 px-2 py-1 bg-gray-200 dark:bg-gray-800 rounded-md">
            <Text className="text-gray-800 dark:text-gray-200 font-bold">
                {i18n.language === 'en' ? 'EN' : 'DE'}
            </Text>
        </TouchableOpacity>
    );
}
