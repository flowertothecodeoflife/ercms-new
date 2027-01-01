/**
 * Contributions tab — treasurer role.
 * Loads /contributions from the live web app.
 */
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import WebScreen from '../../src/components/WebScreen';

export default function ContributionsTab() {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Contributions" />
      <WebScreen path="/contributions" />
    </View>
  );
}
