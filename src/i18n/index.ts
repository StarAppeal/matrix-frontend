import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import { getFromStorage, LANGUAGE_KEY } from '../utils/secureStorage';

import en from './locales/en.json';
import de from './locales/de.json';

const resources = {
  en: { translation: en },
  de: { translation: de }
};

const initI18n = async () => {
  let savedLanguage = await getFromStorage(LANGUAGE_KEY);
  
  let defaultLanguage = 'en';
  
  if (savedLanguage) {
    defaultLanguage = savedLanguage;
  } else {
    const deviceLocales = Localization.getLocales();
    if (deviceLocales && deviceLocales.length > 0) {
      const deviceLang = deviceLocales[0].languageCode;
      if (deviceLang === 'de') {
        defaultLanguage = 'de';
      }
    }
  }

  i18n
    .use(initReactI18next)
    .init({
      resources,
      lng: defaultLanguage,
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false
      }
    });
};

initI18n();

export default i18n;
