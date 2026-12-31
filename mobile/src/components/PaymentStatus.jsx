/**
 * PaymentStatus — full-screen animated payment stepper.
 *
 * Steps:
 *   1. Initiating   — API call in progress
 *   2. Gateway      — waiting for user action in Chapa browser / M-Pesa phone
 *   3. Verifying    — polling the backend
 *   4. Done         — success (green) or Failed (red)
 *
 * Props:
 *   step      {number}   0=Initiating 1=Gateway 2=Verifying 3=Done 4=Failed
 *   method    {'chapa'|'mpesa'}
 *   amount    {string|number}
 *   equbName  {string}
 *   period    {string}
 *   pollMsg   {string}   optional progress sub-text shown during Verifying
 *   onClose   {function} called when user dismisses (only shown on Done/Failed)
 *   onRetry   {function} optional — shown on Failed
 */
import React, { useEffect, useRef } from 'react';
import {
  View, Text, Pressable, StyleSheet, Animated, Easing, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/theme';

const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

const STEPS = [
  { key: 'initiating', label: 'Initiating',  icon: 'sync-outline' },
  { key: 'gateway',    label: 'Gateway',      icon: 'globe-outline' },
  { key: 'verifying',  label: 'Verifying',    icon: 'shield-checkmark-outline' },
  { key: 'done',       label: 'Complete',     icon: 'checkmark-circle' },
];

// Spinning loader for active steps
function Spinner({ color }) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      })
    ).start();
  }, [spin]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Ionicons name="sync-outline" size={22} color={color} />
    </Animated.View>
  );
}

// Single step indicator
function Step({ index, activeStep, isFailed, theme }) {
  const stepData = STEPS[index];
  const isDone    = index < activeStep;
  const isActive  = index === activeStep;
  const isFail    = isFailed && isActive;

  let bgColor   = theme.cardAlt;
  let iconColor = theme.textMuted;
  let iconName  = stepData.icon;

  if (isFail) {
    bgColor   = theme.danger + '33';
    iconColor = theme.danger;
    iconName  = 'close-circle';
  } else if (isDone) {
    bgColor   = theme.success + '33';
    iconColor = theme.success;
    iconName  = 'checkmark-circle';
  } else if (isActive) {
    bgColor   = theme.primary + '22';
    iconColor = theme.primary;
  }

  const s = stepStyles(theme);

  return (
    <View style={s.stepRow}>
      {/* Circle */}
      <View style={[s.circle, { backgroundColor: bgColor }]}>
        {isActive && !isFail ? (
          <Spinner color={iconColor} />
        ) : (
          <Ionicons name={iconName} size={22} color={iconColor} />
        )}
      </View>
      {/* Label */}
      <Text style={[s.stepLabel, isActive && { color: theme.text, fontWeight: '800' }, isDone && { color: theme.success }]}>
        {stepData.label}
      </Text>
      {/* Connector line — not for last step */}
      {index < STEPS.length - 1 && (
        <View style={[s.line, isDone && { backgroundColor: theme.success }]} />
      )}
    </View>
  );
}

const stepStyles = (t) => StyleSheet.create({
  stepRow:   { alignItems: 'center', flex: 1 },
  circle:    { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  stepLabel: { color: t.textMuted, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  line:      { position: 'absolute', top: 23, left: '55%', right: '-55%', height: 2, backgroundColor: '#3a3f5c', zIndex: -1 },
});

export default function PaymentStatus({
  visible = true,
  step = 0,
  method = 'chapa',
  amount,
  equbName,
  period,
  pollMsg,
  onClose,
  onRetry,
}) {
  const theme   = useTheme();
  const isFailed = step === 4;
  const isDone   = step === 3;
  // Map external step (0–4) to STEPS index (0–3), clamping 4→3 for the stepper
  const activeStep = Math.min(step, 3);
  const s = makeStyles(theme);

  const methodLabel = method === 'chapa' ? 'Chapa' : 'M-Pesa';
  const methodIcon  = method === 'chapa' ? 'card-outline' : 'phone-portrait-outline';

  const statusMessages = [
    'Connecting to payment gateway…',
    method === 'chapa'
      ? 'Complete the payment in the browser, then return here.'
      : 'Enter your M-Pesa PIN on your phone.',
    pollMsg || 'Confirming payment with the server…',
    'Payment confirmed! Your contribution has been verified.',
  ];

  const bodyText = isFailed
    ? (pollMsg || 'Payment was not completed. Please try again.')
    : statusMessages[activeStep];

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={s.overlay}>
        <View style={s.card}>
          {/* Amount + equb info */}
          <View style={s.amountRow}>
            <Ionicons name={methodIcon} size={22} color={theme.primary} />
            <Text style={s.amountText}>{fmtETB(amount)}</Text>
            <Text style={s.methodTag}>{methodLabel}</Text>
          </View>
          {equbName ? (
            <Text style={s.equbInfo} numberOfLines={1}>
              {equbName}{period ? `  ·  ${period}` : ''}
            </Text>
          ) : null}

          {/* Step indicators */}
          <View style={s.stepsRow}>
            {STEPS.map((_, i) => (
              <Step key={i} index={i} activeStep={activeStep} isFailed={isFailed} theme={theme} />
            ))}
          </View>

          {/* Status message */}
          <Text style={[s.bodyText, isFailed && { color: theme.danger }, isDone && { color: theme.success }]}>
            {bodyText}
          </Text>

          {/* Actions — only shown when terminal */}
          {(isDone || isFailed) && (
            <View style={s.actions}>
              {isFailed && onRetry && (
                <Pressable onPress={onRetry} style={[s.btn, s.retryBtn]}>
                  <Ionicons name="refresh-outline" size={16} color="#fff" />
                  <Text style={s.btnText}>Try Again</Text>
                </Pressable>
              )}
              <Pressable onPress={onClose} style={[s.btn, isDone ? s.doneBtn : s.closeBtn]}>
                <Text style={s.btnText}>{isDone ? 'Done' : 'Close'}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (t) => StyleSheet.create({
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card:       { backgroundColor: t.card, borderRadius: 20, padding: 24, width: '100%', maxWidth: 380, borderWidth: 1, borderColor: t.border },
  amountRow:  { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  amountText: { color: t.text, fontSize: 26, fontWeight: '900', flex: 1 },
  methodTag:  { backgroundColor: t.primary + '22', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  equbInfo:   { color: t.textMuted, fontSize: 13, marginBottom: 24 },
  stepsRow:   { flexDirection: 'row', marginBottom: 20, paddingHorizontal: 4 },
  bodyText:   { color: t.textMuted, fontSize: 14, lineHeight: 20, textAlign: 'center', minHeight: 42, marginBottom: 20 },
  actions:    { flexDirection: 'row', gap: 10 },
  btn:        { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, paddingVertical: 13 },
  btnText:    { color: '#fff', fontWeight: '800', fontSize: 14 },
  retryBtn:   { backgroundColor: t.warning },
  doneBtn:    { backgroundColor: t.success },
  closeBtn:   { backgroundColor: t.danger },
});
