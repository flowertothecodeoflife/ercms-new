import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable, ActivityIndicator,
  KeyboardAvoidingView, ScrollView, Platform, StyleSheet,
} from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';

export default function LoginScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { login } = useAuth();

  const [username, setUsername]       = useState('');
  const [password, setPassword]       = useState('');
  const [showPass, setShowPass]       = useState(false);
  const [busy, setBusy]               = useState(false);
  const [error, setError]             = useState(null);

  const submit = async () => {
    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }
    setBusy(true); setError(null);
    try {
      await login(username.trim(), password);
      router.replace('/(tabs)');
    } catch (err) {
      setError(err?.response?.data?.detail || t('auth.loginFailed'));
      setPassword('');
    } finally { setBusy(false); }
  };

  const s = makeStyles(theme);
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
          <Text style={s.subtitle}>{t('auth.signInSubtitle')}</Text>

          {error ? <Text style={s.error}>{error}</Text> : null}

          {/* Username */}
          <Text style={s.label}>{t('auth.username')}</Text>
          <TextInput
            style={s.input}
            value={username}
            onChangeText={(v) => { setUsername(v); setError(null); }}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!busy}
            placeholder="your username"
            placeholderTextColor={theme.textMuted}
            returnKeyType="next"
          />

          {/* Password with eye toggle */}
          <Text style={s.label}>{t('auth.password')}</Text>
          <View style={s.inputRow}>
            <TextInput
              style={[s.input, { flex: 1, borderRightWidth: 0, borderTopRightRadius: 0, borderBottomRightRadius: 0 }]}
              value={password}
              onChangeText={(v) => { setPassword(v); setError(null); }}
              secureTextEntry={!showPass}
              editable={!busy}
              placeholder="••••••••"
              placeholderTextColor={theme.textMuted}
              returnKeyType="done"
              onSubmitEditing={submit}
            />
            <Pressable
              style={[s.eyeBtn, { borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }]}
              onPress={() => setShowPass(p => !p)}
              hitSlop={8}
            >
              <Ionicons
                name={showPass ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={theme.textMuted}
              />
            </Pressable>
          </View>

          <Pressable style={s.button} onPress={submit} disabled={busy}>
            {busy
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.buttonText}>{t('auth.signIn')}</Text>}
          </Pressable>

          <Pressable onPress={() => router.push('/(auth)/forgot')} style={{ marginTop: 14 }}>
            <Text style={{ color: theme.primary, textAlign: 'center', fontSize: 13, textDecorationLine: 'underline', fontWeight: '600' }}>
              {t('auth.forgotPassword')}
            </Text>
          </Pressable>
          <Text style={s.hint}>{t('auth.noAccount')}</Text>
          <Link href="/(auth)/register" style={s.link}>{t('auth.registerHere')}</Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    scroll:     { flexGrow: 1, justifyContent: 'center', padding: 24 },
    card:       { backgroundColor: theme.card, borderRadius: 18, padding: 24, borderWidth: 1, borderColor: theme.border },
    brand:      { color: theme.primary, fontSize: 34, fontWeight: '900', textAlign: 'center', letterSpacing: 2 },
    subtitle:   { color: theme.textMuted, textAlign: 'center', marginBottom: 22, fontSize: 13 },
    label:      { color: theme.text, fontWeight: '600', marginTop: 12, marginBottom: 4, fontSize: 13 },
    input:      { backgroundColor: theme.cardAlt, color: theme.text, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, borderWidth: 1, borderColor: theme.border },
    inputRow:   { flexDirection: 'row', alignItems: 'center' },
    eyeBtn:     { backgroundColor: theme.cardAlt, borderWidth: 1, borderColor: theme.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, justifyContent: 'center', alignItems: 'center' },
    button:     { backgroundColor: theme.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 22 },
    buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    error:      { color: theme.danger, marginBottom: 8, fontSize: 13, textAlign: 'center' },
    hint:       { color: theme.textMuted, textAlign: 'center', marginTop: 18, fontSize: 12 },
    link:       { color: theme.primary, textAlign: 'center', fontSize: 13, fontWeight: '600', marginTop: 4 },
  });
}
