import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { useTheme } from '../src/lib/theme';
import { useAuth } from '../src/context/AuthContext';

/** Auth gate — sends stored sessions to tabs, everyone else to login. */
export default function Gate() {
  const { user, booting } = useAuth();
  const theme = useTheme();

  if (booting) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.bg }}>
        <ActivityIndicator color={theme.primary} size="large" />
      </View>
    );
  }
  return <Redirect href={user ? '/(tabs)' : '/(auth)/login'} />;
}
