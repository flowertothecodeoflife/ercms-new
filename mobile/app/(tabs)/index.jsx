import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';

/** Phase 1 will turn this into the role-aware activity feed. */
export default function HomeTab() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user } = useAuth();

  const s = makeStyles(theme);
  return (
    <View style={s.screen}>
      <Text style={s.title}>{t('dashboard.welcome', { name: user?.first_name || user?.username })}</Text>
      <Text style={s.muted}>Role: {user?.role}</Text>
      <Text style={s.muted}>Home feed — Phase 1</Text>
    </View>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.bg, padding: 16, paddingTop: 48 },
    title:  { color: theme.text, fontSize: 22, fontWeight: '800' },
    muted:  { color: theme.textMuted, marginTop: 6, fontSize: 13 },
  });
}
