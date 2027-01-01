/**
 * Dashboard tab — all roles.
 * Loads /dashboard from the live web app inside a WebView.
 * No title prop → AppHeader shows static "ERCMS".
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import WebScreen from '../../src/components/WebScreen';

export default function DashboardTab() {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader />
      <WebScreen path="/dashboard" />
    </View>
  );
}
