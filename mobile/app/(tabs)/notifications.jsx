/**
 * Notifications tab — organizer / treasurer / member / auditor.
 * Loads /notifications from the live web app.
 *
 * Phase 6 push notification integration:
 * When a push arrives the DeviceEventEmitter fires 'ercms_notification'.
 * We reload the WebView so the fresh notification appears immediately.
 */
import React, { useEffect, useRef } from 'react';
import { View, DeviceEventEmitter } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import WebScreen from '../../src/components/WebScreen';

const NOTIF_REFRESH_EVENT = 'ercms_notification';

export default function NotificationsTab() {
  const theme     = useTheme();
  const screenRef = useRef(null);

  // Auto-reload when a push notification arrives while on this tab
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(NOTIF_REFRESH_EVENT, () => {
      screenRef.current?.reload();
    });
    return () => sub.remove();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Notifications" />
      <WebScreen ref={screenRef} path="/notifications" />
    </View>
  );
}
