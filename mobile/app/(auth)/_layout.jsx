import React from 'react';
import { Stack } from 'expo-router';
import { useTheme } from '../../src/lib/theme';

/** Auth stack: login / register / forgot — all headerless, faded. */
export default function AuthLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.bg },
        animation: 'fade',
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot" />
    </Stack>
  );
}
