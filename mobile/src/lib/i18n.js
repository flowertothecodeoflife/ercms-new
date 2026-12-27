/**
 * i18n — reuses the exact locale JSON the web app ships, so Amharic and
 * English stay in lockstep across clients.
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from '../locales/en.json';
import am from '../locales/am.json';

// Polyfill Intl.PluralRules for Hermes/JSC engines that lack it.
// Must run before i18n.init() so the plural resolver doesn't crash.
if (typeof Intl === 'undefined' || typeof Intl.PluralRules === 'undefined') {
  require('@formatjs/intl-pluralrules/polyfill-force');
}

const LANG_KEY = 'ercms_lang';

export async function initI18n() {
  let stored = null;
  try { stored = await AsyncStorage.getItem(LANG_KEY); } catch {}
  const initial = stored || (Localization.getLocales?.()[0]?.languageCode === 'am' ? 'am' : 'en');

  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      resources: { en: { translation: en }, am: { translation: am } },
      lng: initial,
      fallbackLng: 'en',
      interpolation: { escapeValue: false },
    });
  }
  return i18n;
}

export async function setAppLanguage(lang) {
  await i18n.changeLanguage(lang);
  try { await AsyncStorage.setItem(LANG_KEY, lang); } catch {}
}

export default i18n;
