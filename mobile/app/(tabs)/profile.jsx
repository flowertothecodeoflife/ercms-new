import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import { setAppLanguage } from '../../src/lib/i18n';

export default function ProfileTab() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { user, logout } = useAuth();

  const s = makeStyles(theme);
  const toggleLang = () => setAppLanguage(i18n.language === 'am' ? 'en' : 'am');
  const toggleTheme = () => theme.setMode(theme.mode === 'dark' ? 'light' : 'dark');

  return (
    <View style={s.screen}>
      <View style={s.card}>
        <Text style={s.name}>{user?.full_name || user?.username || ''}</Text>
        <Text style={s.muted}>@{user?.username} · {user?.role}</Text>
      </View>

      <Pressable style={s.row} onPress={toggleLang}>
        <Text style={s.rowText}>{t('language.switchTo')} ({i18n.language === 'am' ? 'EN' : 'አማ'})</Text>
      </Pressable>
      <Pressable style={s.row} onPress={toggleTheme}>
        <Text style={s.rowText}>{theme.mode === 'dark' ? t('theme.light') : t('theme.dark')}</Text>
      </Pressable>

      <Pressable style={s.logout} onPress={async () => { await logout(); router.replace('/(auth)/login'); }}>
        <Text style={s.logoutText}>{t('nav.logout')}</Text>
      </Pressable>
    </View>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    screen:  { flex: 1, backgroundColor: theme.bg, padding: 16, paddingTop: 48 },
    card:    { backgroundColor: theme.card, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: theme.border },
    name:    { color: theme.text, fontSize: 20, fontWeight: '800' },
    muted:   { color: theme.textMuted, marginTop: 4, fontSize: 13 },
    row:     { backgroundColor: theme.card, borderRadius: 12, padding: 14, marginTop: 12, borderWidth: 1, borderColor: theme.border },
    rowText: { color: theme.text, fontWeight: '600' },
    logout:  { backgroundColor: theme.danger, borderRadius: 12, padding: 14, marginTop: 24, alignItems: 'center' },
    logoutText: { color: '#fff', fontWeight: '700' },
  });
}
