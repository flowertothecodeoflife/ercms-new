/**
 * pushNotifications.js — Expo push token registration.
 *
 * Call registerForPushNotifications() once after a successful login or
 * session restore.  It:
 *   1. Checks we are on a physical device (simulators cannot receive pushes)
 *   2. Requests notification permission from the OS
 *   3. Gets the Expo push token (a string like "ExponentPushToken[xxxx]")
 *   4. Sends it to PATCH /auth/me/ { push_token: "..." } so the backend
 *      can include it when calling the Expo Push API
 *
 * The token is cached in AsyncStorage so we only re-register when it
 * actually changes (Expo tokens are stable across app restarts but can
 * rotate after re-installs or OS upgrades).
 *
 * setNotificationChannelAsync is Android-only; it creates the "default"
 * channel with high importance so heads-up notifications work correctly.
 */
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

const TOKEN_CACHE_KEY = 'ercms_push_token';

/**
 * Request permission, fetch the Expo push token, and register it with
 * the backend.  Safe to call multiple times — no-ops if the token is
 * unchanged.
 *
 * @returns {string|null}  The Expo push token, or null if unavailable.
 */
export async function registerForPushNotifications() {
  // Push notifications only work on a real device
  if (!Device.isDevice) {
    console.log('[Push] Skipping — not a physical device.');
    return null;
  }

  // ── Android: create notification channel ─────────────────────────────────
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'ERCMS Alerts',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6c63ff',
      showBadge: true,
    });
  }

  // ── Request permission ────────────────────────────────────────────────────
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('[Push] Permission denied by user.');
    return null;
  }

  // ── Get Expo push token ───────────────────────────────────────────────────
  let tokenData;
  try {
    tokenData = await Notifications.getExpoPushTokenAsync({
      // projectId is read automatically from app.json expo.extra.eas.projectId
      // if present; otherwise Expo derives it from the app slug + account.
    });
  } catch (err) {
    console.warn('[Push] Could not get push token:', err.message);
    return null;
  }

  const token = tokenData?.data;
  if (!token) return null;

  // ── Skip if token unchanged ───────────────────────────────────────────────
  const cached = await AsyncStorage.getItem(TOKEN_CACHE_KEY).catch(() => null);
  if (cached === token) {
    return token;
  }

  // ── Register with backend ─────────────────────────────────────────────────
  try {
    await api.patch('/auth/me/', { push_token: token });
    await AsyncStorage.setItem(TOKEN_CACHE_KEY, token);
    console.log('[Push] Token registered:', token.slice(0, 40) + '…');
  } catch (err) {
    // Backend may not have the push_token field yet — log and continue
    console.warn('[Push] Failed to register token with backend:', err?.response?.status);
  }

  return token;
}

/**
 * Clear the cached push token (call on logout so the next login
 * always re-registers).
 */
export async function clearPushToken() {
  await AsyncStorage.removeItem(TOKEN_CACHE_KEY).catch(() => {});
}

/**
 * Configure how notifications behave when the app is in the foreground.
 * Call once at app startup (before any listeners are attached).
 *
 * SHOW_BANNER  — display the notification as a heads-up banner
 * SHOW_LIST    — add it to the notification tray
 * PLAY_SOUND   — play the default notification sound
 */
export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList:   true,
      shouldPlaySound:  true,
      shouldSetBadge:   true,
    }),
  });
}
