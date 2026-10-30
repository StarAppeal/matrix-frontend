import { createInstance, type i18n as I18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import { Platform } from 'react-native';
import { getFromStorage, LANGUAGE_KEY } from '../utils/secureStorage';

import en from './locales/en.json';
import de from './locales/de.json';

// Own instance; react-i18next is bound to it via initReactI18next below
const i18n: I18n = createInstance();

const resources = {
  en: { translation: en },
  de: { translation: de }
};

const getDeviceLanguage = () => {
  const deviceLang = Localization.getLocales()[0]?.languageCode;
  return deviceLang === 'de' ? 'de' : 'en';
};

const syncDocumentLanguage = (lng: string) => {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.lang = lng;
  }
};

i18n.on('languageChanged', syncDocumentLanguage);

// Init synchronously so the first render already has translations
i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: getDeviceLanguage(),
    fallbackLng: 'en',
    initAsync: false,
    interpolation: {
      escapeValue: false
    }
  });

// The saved choice lives in SecureStore on native, which is async, so apply it once loaded
getFromStorage(LANGUAGE_KEY).then((savedLanguage) => {
  if (savedLanguage && savedLanguage !== i18n.language) {
    i18n.changeLanguage(savedLanguage);
  }
});

export default i18n;
