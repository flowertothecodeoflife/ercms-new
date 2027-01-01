/**
 * Payouts tab — treasurer role.
 * Loads /payouts from the live web app.
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import WebScreen from '../../src/components/WebScreen';

export default function PayoutsTab() {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Payouts" />
      <WebScreen path="/payouts" />
    </View>
  );
}
