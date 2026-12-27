import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '../lib/theme';

export default function EmptyState({ icon = '📭', title, subtitle, action, onAction }) {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <Text style={{ fontSize: 48, marginBottom: 12 }}>{icon}</Text>
      {title && <Text style={{ color: theme.text, fontWeight: '800', fontSize: 17, textAlign: 'center' }}>{title}</Text>}
      {subtitle && <Text style={{ color: theme.textMuted, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 20 }}>{subtitle}</Text>}
      {action && (
        <Pressable
          onPress={onAction}
          style={{ marginTop: 18, backgroundColor: theme.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 11 }}
        >
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}
