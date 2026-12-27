import React from 'react';
import { View, Text } from 'react-native';
import { PASSWORD_RULES } from '../lib/passwordStrength';
import { useTheme } from '../lib/theme';

/** Live checklist: colour bar + per-rule ticks, identical rules to backend. */
export default function PasswordStrength({ password }) {
  const theme = useTheme();
  if (!password) return null;

  const passing = PASSWORD_RULES.map(r => r.test(password));
  const score   = passing.filter(Boolean).length;
  const pct     = Math.round((score / PASSWORD_RULES.length) * 100);
  const colour  =
    score <= 1 ? theme.danger :
    score <= 2 ? theme.warning :
    score <= 3 ? '#f4c430' :
    score <= 4 ? '#2fbf9f' : theme.success;

  return (
    <View style={{ marginTop: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: theme.border, overflow: 'hidden' }}>
          <View style={{ width: `${pct}%`, height: '100%', borderRadius: 3, backgroundColor: colour }} />
        </View>
        <Text style={{ color: colour, fontSize: 11, fontWeight: '700', minWidth: 64, textAlign: 'right' }}>
          {score}/{PASSWORD_RULES.length}
        </Text>
      </View>
      {PASSWORD_RULES.map((rule, i) => (
        <View key={rule.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <Text style={{ color: passing[i] ? theme.success : theme.textMuted, fontSize: 11 }}>●</Text>
          <Text style={{ color: passing[i] ? theme.success : theme.textMuted, fontSize: 12 }}>
            {rule.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
