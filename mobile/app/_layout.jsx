/**
 * Root layout — providers + deep-link handling.
 *
 * Phase 5 addition: Chapa redirects back to the app after checkout using
 * the scheme  ercms://payment-return?chapa_status=success&tx_ref=ERCMS-C-...
 * We listen for that URL here and call POST /payments/verify/ { tx_ref }
 * so the contribution is marked verified before the user even navigates back
 * to their contributions list.
 *
 * The app scheme is defined in app.json under "scheme": "ercms".
 * expo-linking is already in package.json.
 */
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import { ThemeProvider, useTheme } from '../src/lib/theme';
import { AuthProvider } from '../src/context/AuthContext';
import { initI18n } from '../src/lib/i18n';
import { verifyPayment } from '../src/lib/payments';

// ── deep-link handler ─────────────────────────────────────────────────────────
function useChapaReturn() {
  useEffect(() => {
    const handleUrl = async ({ url }) => {
      if (!url) return;
      try {
        const parsed = Linking.parse(url);
        // ercms://payment-return?chapa_status=success&tx_ref=ERCMS-C-...
        const { chapa_status, tx_ref } = parsed.queryParams || {};
        if (chapa_status === 'success' && tx_ref) {
          // Fire-and-forget verify call; polling in MyContributions will pick up
          // the result, but this pre-verifies as early as possible.
          verifyPayment({ tx_ref }).catch(() => {});
        }
      } catch {
        // Malformed URL — ignore
      }
    };

    // Handle URL that opened the app from background/cold start
    Linking.getInitialURL().then(url => { if (url) handleUrl({ url }); }).catch(() => {});

    // Handle URL while app is foregrounded
    const sub = Linking.addEventListener('url', handleUrl);
    return () => sub.remove();
  }, []);
}

// ── inner navigator (needs theme context) ─────────────────────────────────────
function RootNavigator() {
  const theme = useTheme();
  useChapaReturn();
  return (
    <>
      <StatusBar style={theme.mode === 'light' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }} />
    </>
  );
}

// ── root layout ───────────────────────────────────────────────────────────────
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
