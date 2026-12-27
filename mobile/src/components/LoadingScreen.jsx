import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useTheme } from '../lib/theme';

export default function LoadingScreen() {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.bg }}>
      <ActivityIndicator color={theme.primary} size="large" />
    </View>
  );
}
