/**
 * Account tab — all roles.
 *
 * Sections:
 *   Profile card   — avatar initials, name, username, email, role badge
 *   Preferences    — Appearance toggle, Language toggle
 *   Account        — Edit Profile (inline form), Change Password (inline form)
 *   Session        — Sign Out
 *
 * Phase 7: Edit Profile and Change Password are fully wired.
 * Phase 9: On logout, injects JS into all open WebViews to clear
 *          localStorage (ercms_auth_token + ercms_user) via a global
 *          DeviceEventEmitter event that WebScreen listens for.
 */
import React, { useState, useCallback } from 'react';
import {
  View, Text, Pressable, ScrollView, Alert,
  StyleSheet, ActivityIndicator, TextInput, DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import { updateProfile, changePassword } from '../../src/lib/auth';
import { setAppLanguage } from '../../src/lib/i18n';
import { PASSWORD_RULES, getPasswordErrors } from '../../src/lib/passwordStrength';
import AppHeader from '../../src/components/AppHeader';

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const ROLE_META = {
  admin:     { icon: '🛡️', color: '#6c63ff', label: 'Administrator' },
  organizer: { icon: '📋', color: '#2fbf71', label: 'Organizer' },
  treasurer: { icon: '💼', color: '#f4a81d', label: 'Treasurer' },
  member:    { icon: '👤', color: '#5b8dee', label: 'Member' },
  auditor:   { icon: '🔍', color: '#e5484d', label: 'Auditor' },
};

// ─────────────────────────────────────────────────────────────────────────────
// Small reusable pieces
// ─────────────────────────────────────────────────────────────────────────────
function SectionHeader({ title, theme }) {
  return (
    <Text style={{
      color: theme.textMuted, fontSize: 11, fontWeight: '800',
      letterSpacing: 1, textTransform: 'uppercase',
      paddingHorizontal: 16, paddingTop: 20, paddingBottom: 6,
    }}>
      {title}
    </Text>
  );
}

function SettingRow({ icon, label, value, onPress, danger, theme, rightNode }) {
  const s = rowStyles(theme);
  return (
    <Pressable onPress={onPress} style={s.row} android_ripple={{ color: theme.border }}>
      <View style={[s.iconWrap, danger && { backgroundColor: theme.danger + '22' }]}>
        <Ionicons name={icon} size={18} color={danger ? theme.danger : theme.primary} />
      </View>
      <Text style={[s.label, danger && { color: theme.danger }]}>{label}</Text>
      <View style={{ flex: 1 }} />
      {value !== undefined && <Text style={s.value}>{value}</Text>}
      {rightNode || (
        <Ionicons
          name="chevron-forward" size={16}
          color={danger ? theme.danger : theme.textMuted}
          style={{ marginLeft: 4 }}
        />
      )}
    </Pressable>
  );
}
const rowStyles = (t) => StyleSheet.create({
  row:      { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 },
  iconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: t.primary + '22', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  label:    { color: t.text, fontSize: 15, fontWeight: '600' },
  value:    { color: t.textMuted, fontSize: 14 },
});

// Labelled text input used inside the inline forms
function FormField({ label, value, onChangeText, placeholder, keyboardType, autoCapitalize, theme }) {
  const s = fieldStyles(theme);
  return (
    <View style={s.wrap}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        style={s.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || ''}
        placeholderTextColor={theme.textMuted}
        keyboardType={keyboardType || 'default'}
        autoCapitalize={autoCapitalize || 'words'}
        autoCorrect={false}
      />
    </View>
  );
}

// Password field with eye-toggle
function PasswordField({ label, value, onChangeText, theme }) {
  const [show, setShow] = useState(false);
  const s = fieldStyles(theme);
  return (
    <View style={s.wrap}>
      <Text style={s.label}>{label}</Text>
      <View style={s.pwRow}>
        <TextInput
          style={[s.input, { flex: 1, marginBottom: 0 }]}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="••••••••"
          placeholderTextColor={theme.textMuted}
        />
        <Pressable onPress={() => setShow(p => !p)} style={s.eye} hitSlop={8}>
          <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={theme.textMuted} />
        </Pressable>
      </View>
    </View>
  );
}

const fieldStyles = (t) => StyleSheet.create({
  wrap:  { marginBottom: 12 },
  label: { color: t.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 5 },
  input: { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, borderWidth: 1, borderColor: t.border, marginBottom: 0 },
  pwRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: t.cardAlt, borderRadius: 10, borderWidth: 1, borderColor: t.border, paddingRight: 4 },
  eye:   { padding: 10 },
});

// Mini password strength bar shown while typing new password
function StrengthBar({ password, theme }) {
  const errors  = getPasswordErrors(password);
  const passed  = PASSWORD_RULES.length - errors.length;
  const pct     = PASSWORD_RULES.length > 0 ? passed / PASSWORD_RULES.length : 0;
  const color   = pct < 0.4 ? theme.danger : pct < 0.8 ? theme.warning : theme.success;

  if (!password) return null;

  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ height: 4, backgroundColor: theme.border, borderRadius: 2, marginBottom: 6 }}>
        <View style={{ height: 4, width: `${pct * 100}%`, backgroundColor: color, borderRadius: 2 }} />
      </View>
      {errors.map(e => (
        <View key={e} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 2 }}>
          <Ionicons name="close-circle" size={12} color={theme.danger} />
          <Text style={{ color: theme.textMuted, fontSize: 11 }}>{e}</Text>
        </View>
      ))}
    </View>
  );
}

// Inline feedback message (success / error)
function FeedbackMsg({ msg, theme }) {
  if (!msg) return null;
  const isOk = msg.type === 'ok';
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: isOk ? theme.success + '22' : theme.danger + '22',
      borderRadius: 10, padding: 10, marginBottom: 12,
    }}>
      <Ionicons
        name={isOk ? 'checkmark-circle' : 'alert-circle'}
        size={16}
        color={isOk ? theme.success : theme.danger}
      />
      <Text style={{ color: isOk ? theme.success : theme.danger, fontWeight: '700', fontSize: 13, flex: 1 }}>
        {msg.text}
      </Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Edit Profile inline form
// ─────────────────────────────────────────────────────────────────────────────
function EditProfileForm({ user, onSaved, onCancel, theme }) {
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name:  user?.last_name  || '',
    phone:      user?.phone      || '',
  });
  const [saving, setSaving] = useState(false);
  const [msg,    setMsg]    = useState(null);
  const s = formStyles(theme);

  const set = (key) => (val) => { setForm(p => ({ ...p, [key]: val })); setMsg(null); };

  const handleSave = async () => {
    if (!form.first_name.trim() || !form.last_name.trim()) {
      setMsg({ type: 'err', text: 'First name and last name are required.' });
      return;
    }
    setSaving(true);
    try {
      await updateProfile(form);
      await onSaved();
      setMsg({ type: 'ok', text: 'Profile updated successfully.' });
    } catch (err) {
      const detail = err?.response?.data;
      const text = typeof detail === 'string'
        ? detail
        : Object.values(detail || {})?.[0]?.[0] || 'Failed to update profile.';
      setMsg({ type: 'err', text });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={s.form}>
      <FeedbackMsg msg={msg} theme={theme} />
      <FormField label="First Name *"  value={form.first_name} onChangeText={set('first_name')} theme={theme} />
      <FormField label="Last Name *"   value={form.last_name}  onChangeText={set('last_name')}  theme={theme} />
      <FormField label="Phone Number"  value={form.phone}      onChangeText={set('phone')}
        keyboardType="phone-pad" autoCapitalize="none" theme={theme} />

      {/* Read-only info */}
      <View style={s.readonlyRow}>
        <Text style={s.readonlyLabel}>Username</Text>
        <Text style={s.readonlyValue}>@{user?.username}</Text>
      </View>
      <View style={s.readonlyRow}>
        <Text style={s.readonlyLabel}>Email</Text>
        <Text style={s.readonlyValue}>{user?.email}</Text>
      </View>
      <View style={s.readonlyRow}>
        <Text style={s.readonlyLabel}>Role</Text>
        <Text style={s.readonlyValue}>{user?.role}</Text>
      </View>

      <View style={s.btnRow}>
        <Pressable onPress={onCancel} style={[s.btn, s.cancelBtn]} disabled={saving}>
          <Text style={s.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable onPress={handleSave} style={[s.btn, s.saveBtn, saving && { opacity: 0.6 }]} disabled={saving}>
          {saving
            ? <ActivityIndicator size="small" color="#fff" />
            : <Text style={s.saveText}>Save Changes</Text>}
        </Pressable>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Change Password inline form
// ─────────────────────────────────────────────────────────────────────────────
function ChangePasswordForm({ onCancel, theme }) {
  const [form, setForm] = useState({
    old_password:         '',
    new_password:         '',
    new_password_confirm: '',
  });
  const [saving, setSaving] = useState(false);
  const [msg,    setMsg]    = useState(null);
  const s = formStyles(theme);

  const set = (key) => (val) => { setForm(p => ({ ...p, [key]: val })); setMsg(null); };

  const handleSave = async () => {
    if (!form.old_password) {
      setMsg({ type: 'err', text: 'Current password is required.' }); return;
    }
    const errors = getPasswordErrors(form.new_password);
    if (errors.length > 0) {
      setMsg({ type: 'err', text: `Password must contain: ${errors[0]}.` }); return;
    }
    if (form.new_password !== form.new_password_confirm) {
      setMsg({ type: 'err', text: 'New passwords do not match.' }); return;
    }
    setSaving(true);
    try {
      await changePassword({
        old_password: form.old_password,
        new_password: form.new_password,
      });
      setMsg({ type: 'ok', text: 'Password changed successfully.' });
      setForm({ old_password: '', new_password: '', new_password_confirm: '' });
    } catch (err) {
      const detail = err?.response?.data;
      const text = typeof detail === 'string'
        ? detail
        : detail?.old_password?.[0] || detail?.new_password?.[0]
          || Object.values(detail || {})?.[0]?.[0]
          || 'Failed to change password.';
      setMsg({ type: 'err', text });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={s.form}>
      <FeedbackMsg msg={msg} theme={theme} />
      <PasswordField label="Current Password *"    value={form.old_password}         onChangeText={set('old_password')}         theme={theme} />
      <PasswordField label="New Password *"         value={form.new_password}         onChangeText={set('new_password')}         theme={theme} />
      <StrengthBar   password={form.new_password}  theme={theme} />
      <PasswordField label="Confirm New Password *" value={form.new_password_confirm} onChangeText={set('new_password_confirm')} theme={theme} />

      {/* Match indicator */}
      {form.new_password_confirm.length > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 12 }}>
          <Ionicons
            name={form.new_password === form.new_password_confirm ? 'checkmark-circle' : 'close-circle'}
            size={14}
            color={form.new_password === form.new_password_confirm ? theme.success : theme.danger}
          />
          <Text style={{
            fontSize: 11,
            color: form.new_password === form.new_password_confirm ? theme.success : theme.danger,
          }}>
            {form.new_password === form.new_password_confirm ? 'Passwords match' : 'Passwords do not match'}
          </Text>
        </View>
      )}

      <View style={s.btnRow}>
        <Pressable onPress={onCancel} style={[s.btn, s.cancelBtn]} disabled={saving}>
          <Text style={s.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable onPress={handleSave} style={[s.btn, s.saveBtn, saving && { opacity: 0.6 }]} disabled={saving}>
          {saving
            ? <ActivityIndicator size="small" color="#fff" />
            : <Text style={s.saveText}>Change Password</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const formStyles = (t) => StyleSheet.create({
  form:          { backgroundColor: t.cardAlt, borderTopWidth: 1, borderTopColor: t.border, padding: 16 },
  readonlyRow:   { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.border },
  readonlyLabel: { color: t.textMuted, fontSize: 13 },
  readonlyValue: { color: t.text, fontSize: 13, fontWeight: '600' },
  btnRow:        { flexDirection: 'row', gap: 10, marginTop: 14 },
  btn:           { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  cancelBtn:     { backgroundColor: t.cardAlt, borderWidth: 1, borderColor: t.border },
  cancelText:    { color: t.text, fontWeight: '700', fontSize: 14 },
  saveBtn:       { backgroundColor: t.primary },
  saveText:      { color: '#fff', fontWeight: '900', fontSize: 14 },
});

// ─────────────────────────────────────────────────────────────────────────────
// Main screen
// ─────────────────────────────────────────────────────────────────────────────
export default function AccountTab() {
  const theme = useTheme();
  const { user, logout, refreshUser } = useAuth();
  const { i18n } = useTranslation();
  const s = styles(theme);

  const [loggingOut,      setLoggingOut]      = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showChangePw,    setShowChangePw]    = useState(false);

  const roleMeta    = ROLE_META[user?.role] || ROLE_META.member;
  const displayName = user?.first_name && user?.last_name
    ? `${user.first_name} ${user.last_name}`
    : user?.username || 'User';

  const toggleTheme = () => theme.setMode(theme.mode === 'dark' ? 'light' : 'dark');
  const toggleLang  = () => setAppLanguage(i18n.language === 'am' ? 'en' : 'am');

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => {
        setLoggingOut(true);
        // Signal all open WebViews to clear their localStorage before session ends
        DeviceEventEmitter.emit('ercms_webview_clear_auth');
        await logout();
        router.replace('/(auth)/login');
      }},
    ]);
  };

  const openEditProfile = () => {
    setShowChangePw(false);
    setShowEditProfile(p => !p);
  };

  const openChangePw = () => {
    setShowEditProfile(false);
    setShowChangePw(p => !p);
  };

  return (
    <View style={s.screen}>
      <AppHeader title="Account" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 48 }}>

        {/* ── Profile card ─────────────────────────────────────────── */}
        <View style={s.profileCard}>
          <View style={[s.avatar, { backgroundColor: roleMeta.color + '33' }]}>
            <Text style={[s.avatarText, { color: roleMeta.color }]}>
              {(user?.first_name?.[0] || user?.username?.[0] || '?').toUpperCase()}
            </Text>
          </View>
          <View style={{ marginLeft: 14, flex: 1 }}>
            <Text style={s.displayName} numberOfLines={1}>{displayName}</Text>
            <Text style={s.username}    numberOfLines={1}>@{user?.username}</Text>
            <Text style={s.email}       numberOfLines={1}>{user?.email}</Text>
          </View>
          <View style={[s.roleBadge, { backgroundColor: roleMeta.color + '22', borderColor: roleMeta.color }]}>
            <Text style={s.roleIcon}>{roleMeta.icon}</Text>
            <Text style={[s.roleLabel, { color: roleMeta.color }]}>{roleMeta.label}</Text>
          </View>
        </View>

        {/* ── Preferences ──────────────────────────────────────────── */}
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

        {/* ── Account ──────────────────────────────────────────────── */}
        <SectionHeader title="Account" theme={theme} />
        <View style={s.section}>

          {/* Edit Profile row + expandable form */}
          <SettingRow
            icon="person-outline"
            label="Edit Profile"
            onPress={openEditProfile}
            theme={theme}
            rightNode={
              <Ionicons
                name={showEditProfile ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={theme.textMuted}
                style={{ marginLeft: 4 }}
              />
            }
          />
          {showEditProfile && (
            <EditProfileForm
              user={user}
              onSaved={refreshUser}
              onCancel={() => setShowEditProfile(false)}
              theme={theme}
            />
          )}

          <View style={s.divider} />

          {/* Change Password row + expandable form */}
          <SettingRow
            icon="lock-closed-outline"
            label="Change Password"
            onPress={openChangePw}
            theme={theme}
            rightNode={
              <Ionicons
                name={showChangePw ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={theme.textMuted}
                style={{ marginLeft: 4 }}
              />
            }
          />
          {showChangePw && (
            <ChangePasswordForm
              onCancel={() => setShowChangePw(false)}
              theme={theme}
            />
          )}
        </View>

        {/* ── Session ──────────────────────────────────────────────── */}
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
