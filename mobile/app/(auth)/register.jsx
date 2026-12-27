import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable, ActivityIndicator,
  ScrollView, KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Link, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/lib/theme';
import PasswordStrength from '../../src/components/PasswordStrength';
import { getPasswordErrors } from '../../src/lib/passwordStrength';
import * as authApi from '../../src/lib/auth';

const ROLE_OPTIONS = [
  { value: 'member',    label: 'Equb Member' },
  { value: 'organizer', label: 'Equb Organizer' },
  { value: 'treasurer', label: 'Treasurer' },
  { value: 'auditor',   label: 'Auditor' },
];
const APPROVAL_ROLES = ['organizer', 'treasurer', 'auditor'];

export default function RegisterScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const s = makeStyles(theme);

  const [form, setForm] = useState({
    first_name: '', last_name: '', username: '', email: '',
    phone: '', role: 'member', password: '', password_confirm: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const set = (key) => (value) => setForm(p => ({ ...p, [key]: value }));

  const submit = async () => {
    setError(null);
    if (!form.first_name || !form.last_name || !form.username || !form.email) {
      setError('First name, last name, username and email are required.');
      return;
    }
    if (form.password !== form.password_confirm) {
      setError(t('auth.passwordsNoMatch'));
      return;
    }
    const pwErrors = getPasswordErrors(form.password);
    if (pwErrors.length) {
      setError(`Password must contain: ${pwErrors.join(', ')}.`);
      return;
    }
    setBusy(true);
    try {
      const result = await authApi.register(form);
      setSuccess(result.detail || 'Account created.');
    } catch (err) {
      const d = err?.response?.data;
      setError(
        typeof d === 'string' ? d :
        d?.detail ? d.detail :
        d?.password ? (Array.isArray(d.password) ? d.password.join(' ') : String(d.password)) :
        d?.password_confirm ? 'Passwords do not match.' :
        d?.email ? 'That email is already registered.' :
        d?.username ? 'That username is taken.' :
        'Registration failed. Please check your details.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (success) {
    const pending = APPROVAL_ROLES.includes(form.role);
    return (
      <View style={s.screen}>
        <View style={s.card}>
          <Text style={{ ...s.brand, color: pending ? theme.warning : theme.success, fontSize: 42 }}>
            {pending ? '⏳' : '✅'}
          </Text>
          <Text style={s.title}>{pending ? t('auth.accountSubmitted') : t('auth.accountCreated')}</Text>
          <Text style={s.muted}>{success}</Text>
          <Pressable style={s.button} onPress={() => router.replace('/(auth)/login')}>
            <Text style={s.buttonText}>{t('auth.goToLogin')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.card}>
          <Text style={s.brand}>ERCMS</Text>
          <Text style={s.subtitle}>{t('auth.joinSubtitle')}</Text>
          {error ? <Text style={s.error}>{error}</Text> : null}

          {[
            ['first_name', 'First Name', 'Abebe', 'default'],
            ['last_name',  'Last Name',  'Kebede', 'default'],
            ['username',   'Username',   'abebe.k', 'default'],
            ['email',      'Email',      'you@example.com', 'email-address'],
            ['phone',      'Phone (optional)', '09XXXXXXXX', 'phone-pad'],
          ].map(([key, label, placeholder, kb]) => (
            <View key={key} style={s.field}>
              <Text style={s.label}>{label}</Text>
              <TextInput
                style={s.input}
                value={form[key]}
                onChangeText={set(key)}
                placeholder={placeholder}
                placeholderTextColor={theme.textMuted}
                autoCapitalize={key === 'username' || key === 'email' ? 'none' : 'words'}
                autoCorrect={false}
                keyboardType={kb}
                editable={!busy}
              />
            </View>
          ))}

          <View style={s.field}>
            <Text style={s.label}>Role</Text>
            <View style={s.pickerWrap}>
              <Picker
                selectedValue={form.role}
                onValueChange={set('role')}
                style={{ color: theme.text }}
                dropdownIconColor={theme.text}
                enabled={!busy}
              >
                {ROLE_OPTIONS.map(r => (
                  <Picker.Item key={r.value} label={r.label} value={r.value} />
                ))}
              </Picker>
            </View>
            {APPROVAL_ROLES.includes(form.role) && (
              <Text style={{ color: theme.warning, fontSize: 11, marginTop: 4 }}>
                Requires Administrator approval before login.
              </Text>
            )}
          </View>

          <View style={s.field}>
            <Text style={s.label}>Password</Text>
            <TextInput
              style={s.input}
              value={form.password}
              onChangeText={set('password')}
              secureTextEntry
              autoCapitalize="none"
              placeholder="8+ chars, A-Z, a-z, 0-9, !@#$"
              placeholderTextColor={theme.textMuted}
              editable={!busy}
            />
          </View>
          <PasswordStrength password={form.password} />
          <View style={s.field}>
            <Text style={s.label}>Confirm Password</Text>
            <TextInput
              style={s.input}
              value={form.password_confirm}
              onChangeText={set('password_confirm')}
              secureTextEntry
              autoCapitalize="none"
              placeholder="Repeat"
              placeholderTextColor={theme.textMuted}
              editable={!busy}
            />
          </View>

          <Pressable style={s.button} onPress={submit} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>{t('auth.createAccount')}</Text>}
          </Pressable>

          <Text style={s.hint}>{t('auth.alreadyHaveAccount')}</Text>
          <Link href="/(auth)/login" style={s.link}>{t('auth.signInLink')}</Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    scroll:     { flexGrow: 1, justifyContent: 'center', padding: 20 },
    card:       { backgroundColor: theme.card, borderRadius: 18, padding: 22, borderWidth: 1, borderColor: theme.border },
    brand:      { color: theme.primary, fontSize: 30, fontWeight: '900', textAlign: 'center', letterSpacing: 2 },
    subtitle:   { color: theme.textMuted, textAlign: 'center', marginBottom: 16, fontSize: 12 },
    title:      { color: theme.text, fontSize: 20, fontWeight: '800', textAlign: 'center', marginTop: 8 },
    field:      { marginTop: 10 },
    label:      { color: theme.text, fontWeight: '600', marginBottom: 4, fontSize: 12 },
    input:      { backgroundColor: theme.cardAlt, color: theme.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, borderWidth: 1, borderColor: theme.border },
    pickerWrap: { backgroundColor: theme.cardAlt, borderRadius: 10, borderWidth: 1, borderColor: theme.border, overflow: 'hidden' },
    button:     { backgroundColor: theme.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 18 },
    buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
    error:      { color: theme.danger, marginBottom: 8, fontSize: 12, textAlign: 'center' },
    muted:      { color: theme.textMuted, textAlign: 'center', marginTop: 8, fontSize: 13, lineHeight: 19 },
    hint:       { color: theme.textMuted, textAlign: 'center', marginTop: 16, fontSize: 12 },
    link:       { color: theme.primary, textAlign: 'center', fontSize: 13, fontWeight: '600', marginTop: 4 },
  });
}
