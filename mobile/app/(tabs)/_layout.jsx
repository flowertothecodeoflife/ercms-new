import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import { getUnreadCount } from '../../src/lib/ercms';

/** Notification bell with an unread dot. */
function BellIcon({ color, size, unread }) {
  return (
    <View>
      <Ionicons name="notifications-outline" size={size ?? 24} color={color} />
      {unread > 0 && (
        <View style={{
          position: 'absolute', top: -2, right: -4,
          width: 8, height: 8, borderRadius: 4, backgroundColor: '#e5484d',
        }} />
      )}
    </View>
  );
}

export default function TabsLayout() {
  const theme = useTheme();
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    getUnreadCount().then(c => setUnread(c)).catch(() => {});
    const id = setInterval(() => getUnreadCount().then(c => setUnread(c)).catch(() => {}), 60000);
    return () => clearInterval(id);
  }, [user]);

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
        tabBarIcon: ({ color, size }) => <BellIcon color={color} size={size} unread={unread} />,
      }} />
      <Tabs.Screen name="profile" options={{
        title: 'Profile',
        tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" size={size ?? 24} color={color} />,
      }} />
    </Tabs>
  );
}
