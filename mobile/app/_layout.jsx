/**
 * Root layout — providers + deep-link + push notification handling.
 *
 * Phase 5: Chapa deep-link return (ercms://payment-return)
 * Phase 6: Push notification setup
 *
 * Notification behaviour
 * ──────────────────────
 * Foreground:
 *   expo-notifications shows a heads-up banner (configured in
 *   pushNotifications.js setNotificationHandler).
 *   We also emit a DeviceEventEmitter event 'ercms_notification'
 *   so the Notifications tab can auto-refresh its list.
 *
 * Background / killed → user taps notification:
 *   lastNotificationResponse gives us the tapped notification.
 *   We read notification.request.content.data.screen and navigate.
 *
 * Supported data.screen values (sent by backend Expo Push API call):
 *   'notifications'     → /(tabs)/notifications
 *   'contributions'     → /(tabs)/member-my-equb  (member)
 *   'payouts'           → /(tabs)/payouts          (treasurer)
 *   'equbs'             → /(tabs)/equbs or role-specific
 *   (anything else)     → /(tabs)/notifications    (safe fallback)
 */
import React, { useEffect, useRef, useState } from 'react';
import { View, ActivityIndicator, DeviceEventEmitter } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import { ThemeProvider, useTheme } from '../src/lib/theme';
import { AuthProvider } from '../src/context/AuthContext';
import { initI18n } from '../src/lib/i18n';
import { verifyPayment } from '../src/lib/payments';
import { configureNotificationHandler } from '../src/lib/pushNotifications';

// Configure foreground notification display before anything renders
configureNotificationHandler();

// Exported so notifications.jsx can subscribe
export const NOTIF_REFRESH_EVENT = 'ercms_notification';

// ── Chapa deep-link return handler ────────────────────────────────────────────
function useChapaReturn() {
  useEffect(() => {
    const handleUrl = async ({ url }) => {
      if (!url) return;
      try {
        const parsed = Linking.parse(url);
        const { chapa_status, tx_ref } = parsed.queryParams || {};
        if (chapa_status === 'success' && tx_ref) {
          verifyPayment({ tx_ref }).catch(() => {});
        }
      } catch { /* malformed URL — ignore */ }
    };

    Linking.getInitialURL().then(url => { if (url) handleUrl({ url }); }).catch(() => {});
    const sub = Linking.addEventListener('url', handleUrl);
    return () => sub.remove();
  }, []);
}

// ── Push notification tap handler ─────────────────────────────────────────────
function useNotificationNavigation() {
  const notifListener   = useRef(null);
  const responseListener = useRef(null);

  useEffect(() => {
    // Map data.screen values to expo-router paths
    const getPath = (screen) => {
      switch (screen) {
        case 'contributions': return '/(tabs)/member-my-equb';
        case 'payouts':       return '/(tabs)/payouts';
        case 'equbs':         return '/(tabs)/equbs';
        case 'meetings':      return '/(tabs)/organizer-equb-mgmt';
        case 'withdrawals':   return '/(tabs)/organizer-rw';
        case 'reports':       return '/(tabs)/reports';
        case 'audit-log':     return '/(tabs)/audit-log';
        default:              return '/(tabs)/notifications';
      }
    };

    // Foreground: notification received while app is open
    notifListener.current = Notifications.addNotificationReceivedListener(notification => {
      // Emit event so NotificationsTab auto-refreshes
      DeviceEventEmitter.emit(NOTIF_REFRESH_EVENT, notification);
    });

    // Background/killed: user tapped the notification
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      const data   = response.notification.request.content.data || {};
      const screen = data.screen || 'notifications';
      const path   = getPath(screen);
      // Small delay so the navigator is mounted
      setTimeout(() => {
        try { router.push(path); } catch { /* navigator not ready */ }
      }, 500);
    });

    return () => {
      if (notifListener.current)    Notifications.removeNotificationSubscription(notifListener.current);
      if (responseListener.current) Notifications.removeNotificationSubscription(responseListener.current);
    };
  }, []);
}

// ── Inner navigator (needs ThemeContext) ──────────────────────────────────────
function RootNavigator() {
  const theme = useTheme();
  useChapaReturn();
  useNotificationNavigation();

  return (
    <>
      <StatusBar style={theme.mode === 'light' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }} />
    </>
  );
}

// ── Root layout ───────────────────────────────────────────────────────────────
export default function RootLayout() {
  const [i18nReady, setI18nReady] = useState(false);
  useEffect(() => { initI18n().then(() => setI18nReady(true)); }, []);

  if (!i18nReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0d0e1a' }}>
        <ActivityIndicator color="#6c63ff" size="large" />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}
