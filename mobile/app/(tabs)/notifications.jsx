import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../src/lib/theme';

export default function NotificationsTab() {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>Notifications</Text>
      <Text style={{ color: theme.textMuted, marginTop: 6 }}>Feed + unread badge — Phase 4</Text>
    </View>
  );
}
