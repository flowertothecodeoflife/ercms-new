/**
 * WebScreen — WebView wrapper that loads a page from the live web app.
 *
 * What it does
 * ────────────
 * 1. Reads the auth token from expo-secure-store
 * 2. Injects it into localStorage as 'ercms_auth_token' BEFORE the page
 *    renders, so the web app sees it as already logged in
 * 3. Injects CSS to hide the web navbar + sidebar (replaced by native chrome)
 * 4. Shows a native LoadingScreen while the WebView is loading
 * 5. Handles the Android hardware back button (goes back inside the WebView
 *    or pops the native stack if there's no WebView history)
 * 6. Exposes a ref so parent screens can call .clearAuth() on logout
 *
 * Props
 * ─────
 *   path     {string}   Web app path, e.g. '/equbs'  (required)
 *   style    {object}   Optional extra style for the container
 *
 * Ref methods (via forwardRef)
 *   clearAuth()   — clears localStorage in the WebView (call on logout)
 *   reload()      — force-reloads the current page
 */
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { View, StyleSheet, BackHandler, ActivityIndicator, DeviceEventEmitter } from 'react-native';
import { WebView } from 'react-native-webview';
import { getStoredToken } from '../lib/api';
import { useTheme } from '../lib/theme';
import { resolveNavigation, WEB_NAV_EVENT } from '../lib/webNavigation';
import { useAuth } from '../context/AuthContext';

const WEB_BASE = process.env.EXPO_PUBLIC_WEB_BASE_URL || 'https://ercms-best.vercel.app';

// ── CSS injected into every page ─────────────────────────────────────────────
// Hides the web navbar (ercms-topbar) and sidebar (ercms-sidebar) so the
// native AppHeader and tab bar take their place.
// Also removes the left margin the web layout adds for the sidebar.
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
  body {
    overflow-x: hidden !important;
  }
`;

// ── JS injected BEFORE the page first renders (injectedJavaScriptBeforeContentLoaded) ──
// Sets the auth token in localStorage so the React context finds it on mount.
function makeInjectedJS(token, userJson) {
  return `
    (function() {
      try {
        if (${JSON.stringify(token)}) {
          localStorage.setItem('ercms_auth_token', ${JSON.stringify(token)});
        }
        if (${JSON.stringify(userJson)}) {
          localStorage.setItem('ercms_user', ${JSON.stringify(userJson)});
        }
        // Inject CSS
        var style = document.createElement('style');
        style.id = 'ercms-mobile-overrides';
        style.textContent = ${JSON.stringify(HIDE_CHROME_CSS)};
        document.head.appendChild(style);
      } catch(e) {}
    })();
    true;
  `;
}

// JS to clear auth (called on logout)
const CLEAR_AUTH_JS = `
  (function() {
    try {
      localStorage.removeItem('ercms_auth_token');
      localStorage.removeItem('ercms_user');
    } catch(e) {}
  })();
  true;
`;

// JS to re-inject CSS after navigation within the WebView
const REINJECT_CSS_JS = `
  (function() {
    try {
      var existing = document.getElementById('ercms-mobile-overrides');
      if (!existing) {
        var style = document.createElement('style');
        style.id = 'ercms-mobile-overrides';
        style.textContent = ${JSON.stringify(HIDE_CHROME_CSS)};
        document.head.appendChild(style);
      }
    } catch(e) {}
  })();
  true;
`;

const WebScreen = forwardRef(function WebScreen({ path = '/dashboard', style, screenName }, ref) {
  const theme        = useTheme();
  const { user }     = useAuth();
  const role         = user?.role ?? 'member';
  const webViewRef   = useRef(null);
  const canGoBack    = useRef(false);

  const [injectedJS, setInjectedJS] = useState(null);
  const [loading, setLoading]       = useState(true);

  // Build the injected JS once we have the token
  useEffect(() => {
    let alive = true;
    getStoredToken().then(token => {
      if (!alive) return;
      setInjectedJS(makeInjectedJS(token || '', ''));
    });
    return () => { alive = false; };
  }, [path]);

  // Expose clearAuth() and reload() to parent via ref
  useImperativeHandle(ref, () => ({
    clearAuth: () => {
      webViewRef.current?.injectJavaScript(CLEAR_AUTH_JS);
    },
    reload: () => {
      webViewRef.current?.reload();
    },
  }), []);

  // Android hardware back button — go back inside WebView first
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack.current && webViewRef.current) {
        webViewRef.current.goBack();
        return true; // consumed
      }
      return false; // let expo-router handle it
    });
    return () => handler.remove();
  }, []);

  // Listen for logout event — clear localStorage in this WebView instance
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('ercms_webview_clear_auth', () => {
      webViewRef.current?.injectJavaScript(CLEAR_AUTH_JS);
    });
    return () => sub.remove();
  }, []);

  // Cross-tab navigation: when the WebView navigates to a URL that belongs
  // to a different native tab, emit WEB_NAV_EVENT so _layout.jsx can switch.
  const handleNavigationStateChange = useCallback((navState) => {
    canGoBack.current = navState.canGoBack;

    if (!screenName) return; // no screen context — can't resolve
    const target = resolveNavigation(navState.url, role, screenName);
    if (target) {
      DeviceEventEmitter.emit(WEB_NAV_EVENT, target);
    }
  }, [role, screenName]);

  const url = `${WEB_BASE}${path}`;

  if (!injectedJS) {
    // Token not loaded yet — show spinner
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
        // Inject token + CSS before DOM is ready
        injectedJavaScriptBeforeContentLoaded={injectedJS}
        // Re-inject CSS after in-page navigation
        injectedJavaScript={REINJECT_CSS_JS}
        // Allow localStorage
        domStorageEnabled
        // Keep JS enabled
        javaScriptEnabled
        // Smooth scroll
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        // Track back-navigation state
        onNavigationStateChange={handleNavigationStateChange}
        // Loading events
        onLoadStart={() => setLoading(true)}
        onLoadEnd={()  => setLoading(false)}
        onError={()    => setLoading(false)}
        // Allow opening external links (Chapa checkout etc.) in system browser
        onShouldStartLoadWithRequest={request => {
          // Keep same-origin and relative navigation inside WebView
          if (request.url.startsWith(WEB_BASE)) return true;
          // External URLs (Chapa, M-Pesa) — let expo-web-browser handle them
          // via deep-link return; return false to block automatic navigation
          return false;
        }}
        // Android: hardware acceleration for smoother rendering
        androidHardwareAccelerationDisabled={false}
        // Allow mixed content on Android (some Vercel assets may be HTTP)
        mixedContentMode="compatibility"
      />
    </View>
  );
});

export default WebScreen;

const s = StyleSheet.create({
  container:     { flex: 1 },
  webView:       { flex: 1 },
  loadingOverlay:{
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  spinner: { flex: 1 },
});
