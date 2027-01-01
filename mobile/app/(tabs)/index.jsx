/**
 * Dashboard tab — all roles.
 * screenName="index" so WebScreen can detect cross-tab navigation away.
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import WebScreen from '../../src/components/WebScreen';

export default function DashboardTab() {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader />
      <WebScreen path="/dashboard" screenName="index" />
    </View>
  );
}
