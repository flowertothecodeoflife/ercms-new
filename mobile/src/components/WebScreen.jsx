/**
 * WebScreen — WebView wrapper that loads a page from the live web app.
 *
 * Step 1 (this version):
 *   onNavigationStateChange watches every URL change inside the WebView.
 *   When the new URL belongs to a DIFFERENT native tab it fires WEB_NAV_EVENT
 *   so _layout.jsx can call router.push() to switch the native tab.
 *   The WebView is allowed to follow the URL in this step — the source tab
 *   cleanup (reload-to-own-path) will be added in Step 2 once tab switching
 *   is confirmed working.
 *
 * Other behaviours:
 *   - Auth bridge: injects ercms_auth_token into localStorage before render
 *   - CSS injection: hides web navbar + sidebar
 *   - Android back button handling
 *   - Logout localStorage clear via 'ercms_webview_clear_auth' event
 *   - forwardRef: clearAuth() and reload()
 *
 * Props
 *   path        {string}  Web path e.g. '/dashboard'
 *   screenName  {string}  Native screen name this WebView belongs to
 *   style       {object}  Optional container style
 */
import React, {
  forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState,
} from 'react';
import {
  View, StyleSheet, BackHandler, ActivityIndicator, DeviceEventEmitter,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useTranslation } from 'react-i18next';
import { getStoredToken } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useAuth } from '../context/AuthContext';
import { resolveNavigation, WEB_NAV_EVENT } from '../lib/webNavigation';
import { BRIDGE_THEME_EVENT, BRIDGE_LANG_EVENT, makeThemeJS, makeLangJS } from '../lib/webBridge';

const WEB_BASE =
  process.env.EXPO_PUBLIC_WEB_BASE_URL || 'https://ercms-best.vercel.app';

// ── CSS to hide web shell ─────────────────────────────────────────────────────
const HIDE_CHROME_CSS = `
  .ercms-sidebar, .ercms-topbar, [class*="sidebar"], nav.navbar, #sidebar, .sidebar {
    display: none !important; width: 0 !important;
  }
  .ercms-main, .ercms-content, main, #main-content {
    margin-left: 0 !important; padding-left: 12px !important;
    padding-right: 12px !important; padding-top: 8px !important;
    max-width: 100% !important; width: 100% !important;
  }
  body { overflow-x: hidden !important; }
`;

function makeInjectedJS(token, theme, lang) {
  return `
    (function() {
      try {
        if (${JSON.stringify(token)}) {
          localStorage.setItem('ercms_auth_token', ${JSON.stringify(token)});
        }
        // Apply current native theme so web page starts in the right mode
        if (${JSON.stringify(theme)}) {
          localStorage.setItem('ercms-theme', ${JSON.stringify(theme)});
          document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)});
        }
        // Apply current native language
        if (${JSON.stringify(lang)}) {
          localStorage.setItem('ercms-lang', ${JSON.stringify(lang)});
          document.documentElement.setAttribute('lang', ${JSON.stringify(lang)});
        }
        var s = document.createElement('style');
        s.id = 'ercms-mobile-overrides';
        s.textContent = ${JSON.stringify(HIDE_CHROME_CSS)};
        document.head.appendChild(s);
      } catch(e) {}
    })();
    true;
  `;
}

const CLEAR_AUTH_JS = `
  (function() {
    try {
      localStorage.removeItem('ercms_auth_token');
      localStorage.removeItem('ercms_user');
    } catch(e) {}
  })();
  true;
`;

const REINJECT_CSS_JS = `
  (function() {
    try {
      if (!document.getElementById('ercms-mobile-overrides')) {
        var s = document.createElement('style');
        s.id = 'ercms-mobile-overrides';
        s.textContent = ${JSON.stringify(HIDE_CHROME_CSS)};
        document.head.appendChild(s);
      }
    } catch(e) {}
  })();
  true;
`;

// ─────────────────────────────────────────────────────────────────────────────
const WebScreen = forwardRef(function WebScreen(
  { path = '/dashboard', style, screenName },
  ref,
) {
  const theme      = useTheme();
  const { user }   = useAuth();
  const { i18n }   = useTranslation();
  const role       = user?.role ?? 'member';
  const webViewRef = useRef(null);
  const canGoBack  = useRef(false);

  const [injectedJS, setInjectedJS] = useState(null);
  const [loading, setLoading]       = useState(true);

  // Build injected JS once we have the token — include current theme + lang
  useEffect(() => {
    let alive = true;
    getStoredToken().then(token => {
      if (alive) setInjectedJS(makeInjectedJS(token || '', theme.mode, i18n.language));
    });
    return () => { alive = false; };
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  // Note: we deliberately exclude theme.mode and i18n.language from deps
  // because we don't want to rebuild injectedJS on every toggle — live
  // changes are handled by the BRIDGE_THEME_EVENT / BRIDGE_LANG_EVENT
  // listeners below which inject JS into the already-loaded page.
  // forwardRef API
  useImperativeHandle(ref, () => ({
    clearAuth: () => webViewRef.current?.injectJavaScript(CLEAR_AUTH_JS),
    reload:    () => webViewRef.current?.reload(),
  }), []);

  // Android back button
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack.current && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      return false;
    });
    return () => h.remove();
  }, []);

  // Logout — clear this WebView's localStorage
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('ercms_webview_clear_auth', () => {
      webViewRef.current?.injectJavaScript(CLEAR_AUTH_JS);
    });
    return () => sub.remove();
  }, []);

  // Theme change — apply live in this WebView without a reload
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(BRIDGE_THEME_EVENT, (newTheme) => {
      webViewRef.current?.injectJavaScript(makeThemeJS(newTheme));
    });
    return () => sub.remove();
  }, []);

  // Language change — apply live in this WebView without a reload
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(BRIDGE_LANG_EVENT, (newLang) => {
      webViewRef.current?.injectJavaScript(makeLangJS(newLang));
    });
    return () => sub.remove();
  }, []);

  /**
   * Step 1 — detect cross-tab navigation via onNavigationStateChange.
   * Step 2 — after switching the native tab, reload this WebView back
   *           to its own assigned path so it is clean when the user returns.
   */
  const handleNavigationStateChange = useCallback((navState) => {
    canGoBack.current = navState.canGoBack;

    if (!screenName || !navState.url) return;

    const target = resolveNavigation(navState.url, role, screenName);
    if (target) {
      // Step 1: switch the native tab
      DeviceEventEmitter.emit(WEB_NAV_EVENT, target);

      // Step 2: restore this WebView to its own path.
      // We do this after a brief delay so the tab switch animation starts
      // first — otherwise the user sees a flash of the original page
      // reloading before the tab has visually switched.
      setTimeout(() => {
        if (webViewRef.current) {
          webViewRef.current.injectJavaScript(`
            (function() {
              try {
                window.location.replace(${JSON.stringify(WEB_BASE + path)});
              } catch(e) {}
            })();
            true;
          `);
        }
      }, 300);
    }
  }, [role, screenName, path]);

  const url = `${WEB_BASE}${path}`;

  if (!injectedJS) {
    return (
      <View style={[s.container, { backgroundColor: theme.bg }, style]}>
        <ActivityIndicator size="large" color={theme.primary} style={s.spinner} />
      </View>
    );
  }

  return (
    <View style={[s.container, style]}>
      {loading && (
        <View style={[s.loadingOverlay, { backgroundColor: theme.bg }]}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      )}
      <WebView
        ref={webViewRef}
        source={{ uri: url }}
        style={s.webView}
        injectedJavaScriptBeforeContentLoaded={injectedJS}
        injectedJavaScript={REINJECT_CSS_JS}
        domStorageEnabled
        javaScriptEnabled
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        onNavigationStateChange={handleNavigationStateChange}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={()  => setLoading(false)}
        onError={()    => setLoading(false)}
        onShouldStartLoadWithRequest={request => {
          // Only block truly external URLs (non-web-app)
          return request.url.startsWith(WEB_BASE);
        }}
        androidHardwareAccelerationDisabled={false}
        mixedContentMode="compatibility"
      />
    </View>
  );
});

export default WebScreen;

const s = StyleSheet.create({
  container:      { flex: 1 },
  webView:        { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  spinner: { flex: 1 },
});
