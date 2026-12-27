/**
 * AppHeader — persistent top bar on every screen.
 *
 * Layout: [ERCMS brand]  —spacer—  [🔔 unread]  [☀/🌙 theme]  [EN/አማ lang]
 */
import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { useTheme } from '../lib/theme';
import { useAuth } from '../context/AuthContext';
import { getUnreadCount } from '../lib/ercms';
import { setAppLanguage } from '../lib/i18n';

export default function AppHeader() {
  const { top } = useSafeAreaInsets();
  const theme = useTheme();
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const s = makeStyles(theme, top);

  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetch = () => getUnreadCount().then(c => setUnread(c)).catch(() => {});
    fetch();
    const id = setInterval(fetch, 60000);
    return () => clearInterval(id);
  }, [user]);

  const toggleTheme = () => theme.setMode(theme.mode === 'dark' ? 'light' : 'dark');
  const toggleLang  = () => setAppLanguage(i18n.language === 'am' ? 'en' : 'am');
  const goNotifs    = () => router.push('/(tabs)/notifications');

  return (
    <View style={s.bar}>
      {/* Brand */}
      <Text style={s.brand}>ERCMS</Text>

      <View style={s.actions}>
        {/* Notification bell */}
        <Pressable onPress={goNotifs} style={s.iconBtn} hitSlop={8}>
          <Ionicons
            name={unread > 0 ? 'notifications' : 'notifications-outline'}
            size={22}
            color={unread > 0 ? theme.primary : theme.text}
          />
          {unread > 0 && (
            <View style={s.badge}>
              <Text style={s.badgeText}>{unread > 99 ? '99+' : unread}</Text>
            </View>
          )}
        </Pressable>

        {/* Theme toggle */}
        <Pressable onPress={toggleTheme} style={s.iconBtn} hitSlop={8}>
          <Ionicons
            name={theme.mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
            size={22}
            color={theme.text}
          />
        </Pressable>

        {/* Language toggle */}
        <Pressable onPress={toggleLang} style={[s.iconBtn, s.langBtn]} hitSlop={8}>
          <Text style={s.langText}>{i18n.language === 'am' ? 'EN' : 'አማ'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function makeStyles(theme, top) {
  return StyleSheet.create({
    bar:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: top + 10, paddingBottom: 10, paddingHorizontal: 16, backgroundColor: theme.card, borderBottomWidth: 1, borderBottomColor: theme.border },
    brand:    { color: theme.primary, fontSize: 20, fontWeight: '900', letterSpacing: 2 },
    actions:  { flexDirection: 'row', alignItems: 'center', gap: 4 },
    iconBtn:  { padding: 7, borderRadius: 10 },
    badge:    { position: 'absolute', top: 2, right: 2, backgroundColor: theme.danger, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
    badgeText:{ color: '#fff', fontSize: 9, fontWeight: '900' },
    langBtn:  { backgroundColor: theme.cardAlt, borderWidth: 1, borderColor: theme.border },
    langText: { color: theme.text, fontWeight: '800', fontSize: 12 },
  });
}
