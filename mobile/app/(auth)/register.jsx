import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable, ActivityIndicator,
  ScrollView, KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Ionicons } from '@expo/vector-icons';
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

  const [form, setForm] = useState({
    first_name: '', last_name: '', username: '', email: '',
    phone: '', role: 'member', password: '', password_confirm: '',
  });
  const [showPass, setShowPass]     = useState(false);
  const [showConf, setShowConf]     = useState(false);
  const [busy, setBusy]             = useState(false);
  const [error, setError]           = useState(null);
  const [success, setSuccess]       = useState(null);

  const set = (key) => (value) => setForm(p => ({ ...p, [key]: value }));
  const clearErr = () => setError(null);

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
        d?.username ? 'That username is already taken.' :
        'Registration failed. Please check your details.'
      );
    } finally { setBusy(false); }
  };

  const s = makeStyles(theme);

  if (success) {
    const pending = APPROVAL_ROLES.includes(form.role);
    return (
      <View style={[s.scroll, { justifyContent: 'center', flex: 1 }]}>
        <View style={s.card}>
          <Text style={{ fontSize: 48, textAlign: 'center' }}>{pending ? '⏳' : '✅'}</Text>
          <Text style={{ ...s.sectionTitle, textAlign: 'center', marginTop: 10, fontSize: 18 }}>
            {pending ? t('auth.accountSubmitted') : t('auth.accountCreated')}
          </Text>
          <Text style={{ color: theme.textMuted, textAlign: 'center', marginTop: 8, lineHeight: 20 }}>
            {success}
          </Text>
          <Pressable style={[s.button, { marginTop: 20 }]} onPress={() => router.replace('/(auth)/login')}>
            <Text style={s.buttonText}>{t('auth.goToLogin')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
    >
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.card}>
          <Text style={s.brand}>ERCMS</Text>
          <Text style={s.subtitle}>{t('auth.joinSubtitle')}</Text>

          {error ? <Text style={s.error}>{error}</Text> : null}

          {/* Text fields */}
          {[
            ['first_name', 'First Name',       'Abebe',          'words',    'default'],
            ['last_name',  'Last Name',         'Kebede',         'words',    'default'],
            ['username',   'Username',          'abebe.k',        'none',     'default'],
            ['email',      'Email',             'you@example.com','none',     'email-address'],
            ['phone',      'Phone (optional)',  '09XXXXXXXX',     'none',     'phone-pad'],
          ].map(([key, label, ph, autoC, kb]) => (
            <View key={key}>
              <Text style={s.label}>{label}</Text>
              <TextInput
                style={s.input}
                value={form[key]}
                onChangeText={(v) => { set(key)(v); clearErr(); }}
                placeholder={ph}
                placeholderTextColor={theme.textMuted}
                autoCapitalize={autoC}
                autoCorrect={false}
                keyboardType={kb}
                editable={!busy}
                returnKeyType="next"
              />
            </View>
          ))}

          {/* Role picker */}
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

          {/* Password with eye toggle */}
          <Text style={s.label}>Password</Text>
          <View style={s.inputRow}>
            <TextInput
              style={[s.input, { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }]}
              value={form.password}
              onChangeText={(v) => { set('password')(v); clearErr(); }}
              secureTextEntry={!showPass}
              autoCapitalize="none"
              placeholder="8+ chars, A-Z, a-z, 0-9, !@#$"
              placeholderTextColor={theme.textMuted}
              editable={!busy}
            />
            <Pressable
              style={[s.eyeBtn, { borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }]}
              onPress={() => setShowPass(p => !p)}
              hitSlop={8}
            >
              <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color={theme.textMuted} />
            </Pressable>
          </View>

          {/* Live strength meter */}
          <PasswordStrength password={form.password} />

          {/* Confirm password with eye toggle */}
          <Text style={[s.label, { marginTop: 12 }]}>Confirm Password</Text>
          <View style={s.inputRow}>
            <TextInput
              style={[s.input, { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }]}
              value={form.password_confirm}
              onChangeText={(v) => { set('password_confirm')(v); clearErr(); }}
              secureTextEntry={!showConf}
              autoCapitalize="none"
              placeholder="Repeat password"
              placeholderTextColor={theme.textMuted}
              editable={!busy}
              returnKeyType="done"
              onSubmitEditing={submit}
            />
            <Pressable
              style={[s.eyeBtn, { borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }]}
              onPress={() => setShowConf(p => !p)}
              hitSlop={8}
            >
              <Ionicons name={showConf ? 'eye-off-outline' : 'eye-outline'} size={20} color={theme.textMuted} />
            </Pressable>
          </View>

          <Pressable style={s.button} onPress={submit} disabled={busy}>
            {busy
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.buttonText}>{t('auth.createAccount')}</Text>}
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
    scroll:      { flexGrow: 1, padding: 20, paddingTop: 48 },
    card:        { backgroundColor: theme.card, borderRadius: 18, padding: 20, borderWidth: 1, borderColor: theme.border },
    brand:       { color: theme.primary, fontSize: 28, fontWeight: '900', textAlign: 'center', letterSpacing: 2 },
    subtitle:    { color: theme.textMuted, textAlign: 'center', marginBottom: 14, fontSize: 12 },
    sectionTitle:{ color: theme.text, fontWeight: '800' },
    label:       { color: theme.text, fontWeight: '600', marginTop: 10, marginBottom: 4, fontSize: 12 },
    input:       { backgroundColor: theme.cardAlt, color: theme.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: theme.border },
    inputRow:    { flexDirection: 'row', alignItems: 'center' },
    eyeBtn:      { backgroundColor: theme.cardAlt, borderWidth: 1, borderColor: theme.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, justifyContent: 'center', alignItems: 'center' },
    pickerWrap:  { backgroundColor: theme.cardAlt, borderRadius: 10, borderWidth: 1, borderColor: theme.border, overflow: 'hidden', marginTop: 4 },
    button:      { backgroundColor: theme.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 18 },
    buttonText:  { color: '#fff', fontWeight: '700', fontSize: 15 },
    error:       { color: theme.danger, marginBottom: 8, fontSize: 12, textAlign: 'center' },
    hint:        { color: theme.textMuted, textAlign: 'center', marginTop: 16, fontSize: 12 },
    link:        { color: theme.primary, textAlign: 'center', fontSize: 13, fontWeight: '600', marginTop: 4 },
  });
}
