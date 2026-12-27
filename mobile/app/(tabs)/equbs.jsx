import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../src/lib/theme';

export default function EqubsTab() {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>Equbs</Text>
      <Text style={{ color: theme.textMuted, marginTop: 6 }}>Grid + join flow — Phase 2</Text>
    </View>
  );
}
