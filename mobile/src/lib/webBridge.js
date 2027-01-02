/**
 * webBridge.js — DeviceEventEmitter event names for native → WebView sync.
 *
 * When the user taps the theme or language button in the native AppHeader,
 * the handler emits one of these events. Every mounted WebScreen listens
 * and injects the corresponding JavaScript to apply the change live in the
 * web page without a full reload.
 *
 * Web app contracts (confirmed from frontend source):
 *
 *   Theme:
 *     localStorage key : 'ercms-theme'   value: 'dark' | 'light'
 *     DOM change       : document.documentElement.setAttribute('data-theme', value)
 *
 *   Language:
 *     localStorage key : 'ercms-lang'    value: 'en' | 'am'
 *     i18n change      : window.__ercmsI18n?.changeLanguage(value)
 *                        (we also dispatch a storage event as fallback so
 *                         React context re-reads localStorage on mount)
 */

export const BRIDGE_THEME_EVENT = 'ercms_bridge_theme';
export const BRIDGE_LANG_EVENT  = 'ercms_bridge_lang';

/**
 * Returns a JS string to inject into a WebView to apply a theme change.
 * @param {'dark'|'light'} theme
 */
export function makeThemeJS(theme) {
  return `
    (function() {
      try {
        localStorage.setItem('ercms-theme', ${JSON.stringify(theme)});
        document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)});
      } catch(e) {}
    })();
    true;
  `;
}

/**
 * Returns a JS string to inject into a WebView to apply a language change.
 * @param {'en'|'am'} lang
 */
export function makeLangJS(lang) {
  return `
    (function() {
      try {
        localStorage.setItem('ercms-lang', ${JSON.stringify(lang)});
        // Tell i18next to change language if it is available on the window
        if (window.i18n && typeof window.i18n.changeLanguage === 'function') {
          window.i18n.changeLanguage(${JSON.stringify(lang)});
        }
        // Dispatch a storage event so any listeners pick up the change
        window.dispatchEvent(new StorageEvent('storage', {
          key: 'ercms-lang',
          newValue: ${JSON.stringify(lang)},
          storageArea: localStorage,
        }));
        // Update the html lang attribute
        document.documentElement.setAttribute('lang', ${JSON.stringify(lang)});
      } catch(e) {}
    })();
    true;
  `;
}
