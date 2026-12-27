import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';

/** Instagram-style bottom tab bar: Home, Equbs, Pay, Notifications, Profile. */
export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.tabInactive,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          borderTopWidth: 1,
        },
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen name="index" options={{
        title: 'Home',
        tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size ?? 24} color={color} />,
      }} />
      <Tabs.Screen name="equbs" options={{
        title: 'Equbs',
        tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" size={size ?? 24} color={color} />,
      }} />
      <Tabs.Screen name="pay" options={{
        title: 'Pay',
        tabBarIcon: ({ color, size }) => <Ionicons name="card-outline" size={size ?? 24} color={color} />,
      }} />
      <Tabs.Screen name="notifications" options={{
        title: 'Notifications',
        tabBarIcon: ({ color, size }) => <Ionicons name="notifications-outline" size={size ?? 24} color={color} />,
      }} />
      <Tabs.Screen name="profile" options={{
        title: 'Profile',
        tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" size={size ?? 24} color={color} />,
      }} />
    </Tabs>
  );
}
