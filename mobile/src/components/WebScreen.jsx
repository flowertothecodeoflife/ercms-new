/**
 * WebScreen — WebView wrapper that loads a page from the live web app.
 *
 * Key behaviours
 * ──────────────
 * 1. Auth bridge: injects ercms_auth_token into localStorage BEFORE the
 *    page renders so the web app's React context finds it on mount.
 * 2. CSS injection: hides .ercms-sidebar and .ercms-topbar; removes left
 *    margin so the native AppHeader + tab bar replace them.
 * 3. Cross-tab navigation guard: if a link inside the WebView points to a
 *    URL that belongs to a DIFFERENT native tab:
 *      a. onShouldStartLoadWithRequest returns false  → WebView stays on
 *         its own path (Dashboard stays /dashboard, etc.)
 *      b. WEB_NAV_EVENT is emitted  → _layout.jsx switches the native tab
 *         and passes the target path as ?initialPath= to the new screen.
 * 4. Android back button: goes back inside WebView history first.
 * 5. Logout: listens for 'ercms_webview_clear_auth' and clears localStorage.
 * 6. forwardRef exposes clearAuth() and reload() for parent screens.
 *
 * Props
 * ─────
 *   path        {string}  Web app path e.g. '/dashboard'  (required)
 *   screenName  {string}  Name of the native tab screen this WebView belongs
 *                         to — used to detect cross-tab navigation.
 *   style       {object}  Optional container style.
 */
import React, {
  forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState,
} from 'react';
import { View, StyleSheet, BackHandler, ActivityIndicator, DeviceEventEmitter } from 'react-native';
import { WebView } from 'react-native-webview';
import { getStoredToken } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useAuth } from '../context/AuthContext';
import { resolveNavigation, WEB_NAV_EVENT } from '../lib/webNavigation';

const WEB_BASE = process.env.EXPO_PUBLIC_WEB_BASE_URL || 'https://ercms-best.vercel.app';

// ── Injected CSS ──────────────────────────────────────────────────────────────
const HIDE_CHROME_CSS = `
  .ercms-sidebar,
  .ercms-topbar,
  [class*="sidebar"],
  nav.navbar,
  #sidebar,
  .sidebar {
    display: none !important;
    width: 0 !important;
  }
  .ercms-main,
  .ercms-content,
  main,
  #main-content {
    margin-left: 0 !important;
    padding-left: 12px !important;
    padding-right: 12px !important;
    padding-top: 8px !important;
    max-width: 100% !important;
    width: 100% !important;
  }
  body { overflow-x: hidden !important; }
`;

// ── JS injected before page renders ──────────────────────────────────────────
function makeInjectedJS(token) {
  return `
    (function() {
      try {
        if (${JSON.stringify(token)}) {
          localStorage.setItem('ercms_auth_token', ${JSON.stringify(token)});
        }
        var style = document.createElement('style');
        style.id = 'ercms-mobile-overrides';
        style.textContent = ${JSON.stringify(HIDE_CHROME_CSS)};
        document.head.appendChild(style);
      } catch(e) {}
    })();
    true;
  `;
}

// ── JS snippets ───────────────────────────────────────────────────────────────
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
        var style = document.createElement('style');
        style.id = 'ercms-mobile-overrides';
        style.textContent = ${JSON.stringify(HIDE_CHROME_CSS)};
        document.head.appendChild(style);
      }
    } catch(e) {}
  })();
  true;
`;

// ─────────────────────────────────────────────────────────────────────────────
const WebScreen = forwardRef(function WebScreen({ path = '/dashboard', style, screenName }, ref) {
  const theme      = useTheme();
  const { user }   = useAuth();
  const role       = user?.role ?? 'member';
  const webViewRef = useRef(null);
  const canGoBack  = useRef(false);

  const [injectedJS, setInjectedJS] = useState(null);
  const [loading, setLoading]       = useState(true);

  // Load token once per path change
  useEffect(() => {
    let alive = true;
    getStoredToken().then(token => {
      if (alive) setInjectedJS(makeInjectedJS(token || ''));
    });
    return () => { alive = false; };
  }, [path]);

  // Expose clearAuth() and reload() to parent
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

  // Logout — clear localStorage in this instance
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('ercms_webview_clear_auth', () => {
      webViewRef.current?.injectJavaScript(CLEAR_AUTH_JS);
    });
    return () => sub.remove();
  }, []);

  // Track back-stack (only back-navigation state, no cross-tab logic here)
  const handleNavigationStateChange = useCallback((navState) => {
    canGoBack.current = navState.canGoBack;
  }, []);

  /**
   * onShouldStartLoadWithRequest — fires BEFORE the WebView follows a URL.
   *
   * Rules:
   *   1. External URL (not WEB_BASE)   → block (return false); let system handle
   *   2. Same-tab URL                  → allow (return true)
   *   3. Cross-tab URL                 → block (return false) + emit WEB_NAV_EVENT
   *      The WebView never navigates away from its own path, so returning
   *      to this tab always shows the correct page.
   */
  const handleShouldStartLoad = useCallback((request) => {
    const { url } = request;

    // Rule 1 — external URL
    if (!url.startsWith(WEB_BASE)) return false;

    // Rules 2 & 3 — same-origin; check if it crosses a tab boundary
    if (screenName) {
      const target = resolveNavigation(url, role, screenName);
      if (target) {
        // Cross-tab link — block navigation here and switch natively
        // Use setTimeout so the return value reaches the WebView first
        setTimeout(() => {
          DeviceEventEmitter.emit(WEB_NAV_EVENT, target);
        }, 0);
        return false; // ← WebView stays on its current page
      }
    }

    return true; // same-tab navigation — allow
  }, [role, screenName]);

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
        onShouldStartLoadWithRequest={handleShouldStartLoad}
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
