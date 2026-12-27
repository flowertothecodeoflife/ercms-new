/**
 * Account tab — all roles.
 * Shows: profile info, role badge, theme toggle, language toggle, logout.
 * Replaces the old profile.jsx (which is hidden in the layout).
 */
import React, { useState } from 'react';
import {
  View, Text, Pressable, ScrollView, Alert, StyleSheet, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import { setAppLanguage } from '../../src/lib/i18n';
import AppHeader from '../../src/components/AppHeader';

const ROLE_META = {
  admin:     { icon: '🛡️', color: '#6c63ff', label: 'Administrator' },
  organizer: { icon: '📋', color: '#2fbf71', label: 'Organizer' },
  treasurer: { icon: '💼', color: '#f4a81d', label: 'Treasurer' },
  member:    { icon: '👤', color: '#5b8dee', label: 'Member' },
  auditor:   { icon: '🔍', color: '#e5484d', label: 'Auditor' },
};

function SettingRow({ icon, label, value, onPress, danger, theme }) {
  const s = rowStyles(theme);
  return (
    <Pressable onPress={onPress} style={s.row} android_ripple={{ color: theme.border }}>
      <View style={[s.iconWrap, danger && { backgroundColor: theme.danger + '22' }]}>
        <Ionicons name={icon} size={18} color={danger ? theme.danger : theme.primary} />
      </View>
      <Text style={[s.label, danger && { color: theme.danger }]}>{label}</Text>
      <View style={{ flex: 1 }} />
      {value !== undefined && (
        <Text style={s.value}>{value}</Text>
      )}
      <Ionicons
        name="chevron-forward"
        size={16}
        color={danger ? theme.danger : theme.textMuted}
        style={{ marginLeft: 4 }}
      />
    </Pressable>
  );
}
const rowStyles = (t) => StyleSheet.create({
  row:      { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 },
  iconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: t.primary + '22', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  label:    { color: t.text, fontSize: 15, fontWeight: '600' },
  value:    { color: t.textMuted, fontSize: 14 },
});

function SectionHeader({ title, theme }) {
  return (
    <Text style={{ color: theme.textMuted, fontSize: 11, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 6 }}>
      {title}
    </Text>
  );
}

export default function AccountTab() {
  const theme = useTheme();
  const { user, logout } = useAuth();
  const { i18n, t } = useTranslation();
  const s = styles(theme);

  const [loggingOut, setLoggingOut] = useState(false);

  const roleMeta = ROLE_META[user?.role] || ROLE_META.member;

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: async () => {
          setLoggingOut(true);
          await logout();
          router.replace('/(auth)/login');
        }},
      ]
    );
  };

  const toggleTheme = () => theme.setMode(theme.mode === 'dark' ? 'light' : 'dark');
  const toggleLang  = () => setAppLanguage(i18n.language === 'am' ? 'en' : 'am');

  const displayName = user?.first_name && user?.last_name
    ? `${user.first_name} ${user.last_name}`
    : user?.username || 'User';

  return (
    <View style={s.screen}>
      <AppHeader title="Account" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Profile card */}
        <View style={s.profileCard}>
          {/* Avatar */}
          <View style={[s.avatar, { backgroundColor: roleMeta.color + '33' }]}>
            <Text style={[s.avatarText, { color: roleMeta.color }]}>
              {(user?.first_name?.[0] || user?.username?.[0] || '?').toUpperCase()}
            </Text>
          </View>

          <View style={{ marginLeft: 14, flex: 1 }}>
            <Text style={s.displayName} numberOfLines={1}>{displayName}</Text>
            <Text style={s.username} numberOfLines={1}>@{user?.username}</Text>
            <Text style={s.email} numberOfLines={1}>{user?.email}</Text>
          </View>

          {/* Role badge */}
          <View style={[s.roleBadge, { backgroundColor: roleMeta.color + '22', borderColor: roleMeta.color }]}>
            <Text style={s.roleIcon}>{roleMeta.icon}</Text>
            <Text style={[s.roleLabel, { color: roleMeta.color }]}>{roleMeta.label}</Text>
          </View>
        </View>

        {/* Preferences */}
        <SectionHeader title="Preferences" theme={theme} />
        <View style={s.section}>
          <SettingRow
            icon={theme.mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
            label="Appearance"
            value={theme.mode === 'dark' ? 'Dark' : 'Light'}
            onPress={toggleTheme}
            theme={theme}
          />
          <View style={s.divider} />
          <SettingRow
            icon="language-outline"
            label="Language"
            value={i18n.language === 'am' ? 'አማርኛ' : 'English'}
            onPress={toggleLang}
            theme={theme}
          />
        </View>

        {/* Account section */}
        <SectionHeader title="Account" theme={theme} />
        <View style={s.section}>
          <SettingRow
            icon="person-outline"
            label="Edit Profile"
            onPress={() => Alert.alert('Coming soon', 'Profile editing will be available in a future update.')}
            theme={theme}
          />
          <View style={s.divider} />
          <SettingRow
            icon="lock-closed-outline"
            label="Change Password"
            onPress={() => router.push('/(auth)/forgot')}
            theme={theme}
          />
        </View>

        {/* Sign out */}
        <SectionHeader title="Session" theme={theme} />
        <View style={s.section}>
          <SettingRow
            icon="log-out-outline"
            label={loggingOut ? 'Signing out…' : 'Sign Out'}
            onPress={handleLogout}
            danger
            theme={theme}
          />
        </View>

        {/* App info */}
        <Text style={s.appVersion}>ERCMS  ·  v1.0.0  ·  {user?.role}</Text>

      </ScrollView>

      {loggingOut && (
        <View style={s.logoutOverlay}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      )}
    </View>
  );
}

const styles = (theme) => StyleSheet.create({
  screen:        { flex: 1, backgroundColor: theme.bg },
  profileCard:   { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card, margin: 12, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: theme.border },
  avatar:        { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText:    { fontSize: 24, fontWeight: '900' },
  displayName:   { color: theme.text, fontSize: 16, fontWeight: '900' },
  username:      { color: theme.textMuted, fontSize: 12, marginTop: 1 },
  email:         { color: theme.textMuted, fontSize: 12, marginTop: 1 },
  roleBadge:     { borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center', marginLeft: 8 },
  roleIcon:      { fontSize: 18 },
  roleLabel:     { fontSize: 10, fontWeight: '800', marginTop: 2 },
  section:       { backgroundColor: theme.card, borderRadius: 14, marginHorizontal: 12, borderWidth: 1, borderColor: theme.border, overflow: 'hidden' },
  divider:       { height: 1, backgroundColor: theme.border, marginLeft: 64 },
  appVersion:    { color: theme.textMuted, fontSize: 11, textAlign: 'center', marginTop: 24, letterSpacing: 0.5 },
  logoutOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: '#00000066', alignItems: 'center', justifyContent: 'center' },
});
