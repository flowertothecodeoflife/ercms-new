import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable, ActivityIndicator,
  KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import { Link, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/lib/theme';
import PasswordStrength from '../../src/components/PasswordStrength';
import { getPasswordErrors } from '../../src/lib/passwordStrength';
import * as authApi from '../../src/lib/auth';

/**
 * Three-step OTP reset in one screen:
 *   1 username  → backend emails a 6-digit code, returns masked_email
 *   2 code      → verify-otp returns a session_token
 *   3 password  → reset-password completes; jump to login
 */
export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const s = makeStyles(theme);

  const [step, setStep]               = useState(1);
  const [username, setUsername]         = useState('');
  const [maskedEmail, setMaskedEmail]  = useState('');
  const [otp, setOtp]                  = useState('');
  const [sessionToken, setSessionToken] = useState('');
  const [newPass, setNewPass]          = useState('');
  const [confirmPass, setConfirmPass]  = useState('');
  const [busy, setBusy]                = useState(false);
  const [error, setError]              = useState(null);
  const [done, setDone]                = useState(false);

  const clear = () => setError(null);

  const requestOtp = async () => {
    if (!username.trim()) { setError(t('auth.usernameRequired')); return; }
    setBusy(true); clear();
    try {
      const data = await authApi.forgotPassword(username.trim());
      setMaskedEmail(data.masked_email || '');
      setStep(2);
    } catch (err) {
      setError(err?.response?.data?.detail || t('auth.forgotError'));
    } finally { setBusy(false); }
  };

  const verifyCode = async () => {
    if (otp.length !== 6) { setError(t('auth.otpLength')); return; }
    setBusy(true); clear();
    try {
      const data = await authApi.verifyOtp(username.trim(), otp.trim());
      setSessionToken(data.session_token);
      setStep(3);
    } catch (err) {
      setError(err?.response?.data?.detail || t('auth.otpInvalid'));
    } finally { setBusy(false); }
  };

  const resetPassword = async () => {
    if (newPass !== confirmPass) { setError(t('auth.passwordsNoMatch')); return; }
    const pwErrors = getPasswordErrors(newPass);
    if (pwErrors.length) { setError(`Password must contain: ${pwErrors.join(', ')}.`); return; }
    setBusy(true); clear();
    try {
      await authApi.resetPassword({
        session_token: sessionToken,
        new_password: newPass,
        new_password_confirm: confirmPass,
      });
      setDone(true);
    } catch (err) {
      setError(err?.response?.data?.detail || t('auth.resetError'));
    } finally { setBusy(false); }
  };

  if (done) {
    return (
      <View style={s.screen}>
        <View style={s.card}>
          <Text style={{ ...s.stepIcon, color: theme.success }}>✅</Text>
          <Text style={s.title}>{t('auth.passwordResetDone')}</Text>
          <Text style={s.muted}>{t('auth.passwordResetDoneSub')}</Text>
          <Pressable style={s.button} onPress={() => router.replace('/(auth)/login')}>
            <Text style={s.buttonText}>{t('auth.goToLogin')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.card}>
        {/* Progress dots */}
        <View style={s.dots}>
          {[1, 2, 3].map(n => (
            <View key={n} style={{
              height: 6, borderRadius: 3,
              width: step === n ? 22 : 8,
              backgroundColor: step >= n ? theme.primary : theme.border,
            }} />
          ))}
        </View>

        {error ? <Text style={s.error}>{error}</Text> : null}

        {step === 1 && (
          <>
            <Text style={s.title}>{t('auth.forgotPasswordTitle')}</Text>
            <Text style={s.muted}>{t('auth.forgotPasswordSub')}</Text>
            <Text style={s.label}>{t('auth.username')}</Text>
            <TextInput
              style={s.input}
              value={username}
              onChangeText={(v) => { setUsername(v); clear(); }}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={t('auth.usernamePlaceholder')}
              placeholderTextColor={theme.textMuted}
              editable={!busy}
            />
            <Pressable style={s.button} onPress={requestOtp} disabled={busy}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>{t('auth.sendCode')}</Text>}
            </Pressable>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={s.title}>{t('auth.enterCode')}</Text>
            <Text style={s.muted}>{t('auth.codeSentTo')} <Text style={{ fontWeight: '700' }}>{maskedEmail}</Text></Text>
            <Text style={s.label}>{t('auth.sixDigitCode')}</Text>
            <TextInput
              style={s.otpInput}
              value={otp}
              onChangeText={(v) => { setOtp(v.replace(/[^0-9]/g, '').slice(0, 6)); clear(); }}
              keyboardType="number-pad"
              maxLength={6}
              editable={!busy}
            />
            <Pressable style={s.button} onPress={verifyCode} disabled={busy || otp.length !== 6}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>{t('auth.verifyCode')}</Text>}
            </Pressable>
            <Pressable onPress={() => { setStep(1); clear(); }}>
              <Text style={s.linkSmall}>{t('auth.resendCode')}</Text>
            </Pressable>
          </>
        )}

        {step === 3 && (
          <>
            <Text style={s.title}>{t('auth.resetYourPassword')}</Text>
            <Text style={s.muted}>{t('auth.resetYourPasswordSub')}</Text>
            <Text style={s.label}>{t('auth.newPassword')}</Text>
            <TextInput
              style={s.input}
              value={newPass}
              onChangeText={(v) => { setNewPass(v); clear(); }}
              secureTextEntry
              autoCapitalize="none"
              placeholder="8+ chars, A-Z, a-z, 0-9, !@#$"
              placeholderTextColor={theme.textMuted}
              editable={!busy}
            />
            <PasswordStrength password={newPass} />
            <Text style={{ ...s.label, marginTop: 10 }}>{t('auth.confirmNewPassword')}</Text>
            <TextInput
              style={s.input}
              value={confirmPass}
              onChangeText={(v) => { setConfirmPass(v); clear(); }}
              secureTextEntry
              autoCapitalize="none"
              placeholder={t('auth.confirmPasswordPlaceholder')}
              placeholderTextColor={theme.textMuted}
              editable={!busy}
            />
            <Pressable style={s.button} onPress={resetPassword} disabled={busy || !newPass || !confirmPass}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>{t('auth.resetPassword')}</Text>}
            </Pressable>
          </>
        )}

        <Text style={s.hint}>{t('auth.backToLogin')}</Text>
        <Link href="/(auth)/login" style={s.link}>{t('auth.signInLink')}</Link>
      </View>
    </KeyboardAvoidingView>
  );
}

function makeStyles(theme) {
  return StyleSheet.create({
    screen:   { flex: 1, backgroundColor: theme.bg, justifyContent: 'center', padding: 22 },
    card:     { backgroundColor: theme.card, borderRadius: 18, padding: 22, borderWidth: 1, borderColor: theme.border },
    dots:     { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 14 },
    title:    { color: theme.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
    muted:    { color: theme.textMuted, textAlign: 'center', marginBottom: 14, fontSize: 12, lineHeight: 18 },
    label:    { color: theme.text, fontWeight: '600', marginBottom: 4, fontSize: 12 },
    input:    { backgroundColor: theme.cardAlt, color: theme.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, borderWidth: 1, borderColor: theme.border },
    otpInput: { backgroundColor: theme.cardAlt, color: theme.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 26, letterSpacing: 12, textAlign: 'center', borderWidth: 1, borderColor: theme.border },
    button:   { backgroundColor: theme.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 16 },
    buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
    error:    { color: theme.danger, marginBottom: 8, fontSize: 12, textAlign: 'center' },
    hint:     { color: theme.textMuted, textAlign: 'center', marginTop: 16, fontSize: 12 },
    link:     { color: theme.primary, textAlign: 'center', fontSize: 13, fontWeight: '600', marginTop: 4 },
    linkSmall:{ color: theme.primary, textAlign: 'center', fontSize: 12, marginTop: 10 },
    stepIcon: { fontSize: 40, textAlign: 'center' },
  });
}
