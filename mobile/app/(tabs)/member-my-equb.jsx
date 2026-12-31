/**
 * My Equb tab — member role.
 * Sub-tabs: My Equbs · My Contributions · My Payouts
 * Mirrors: /my-equbs · /my-contributions · /my-payouts
 *
 * Phase 5: real Chapa + M-Pesa payment flows.
 *
 * Chapa flow:
 *   1. POST /payments/chapa/initiate/  → checkout_url + tx_ref
 *   2. openBrowserAsync(checkout_url)
 *   3. Poll POST /payments/verify/ { tx_ref } every 5 s → status
 *
 * M-Pesa flow:
 *   1. POST /payments/mpesa/stk-push/  → payment_id
 *   2. Show "Check your phone" UI
 *   3. Poll POST /payments/verify/ { payment_id } every 5 s → status
 *
 * Both flows drive PaymentStatus step prop:
 *   0=Initiating  1=Gateway  2=Verifying  3=Done  4=Failed
 */
import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, FlatList,
  RefreshControl, Alert, StyleSheet, ActivityIndicator, Modal,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import api from '../../src/lib/api';
import { initiateChapa, initiateMpesa, startPolling } from '../../src/lib/payments';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import StatusBadge from '../../src/components/StatusBadge';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';
import PaymentStatus from '../../src/components/PaymentStatus';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

const TABS = [
  { key: 'equbs',         label: 'My Equbs' },
  { key: 'contributions', label: 'My Contributions' },
  { key: 'payouts',       label: 'My Payouts' },
];

// ─────────────────────────────────────────────────────────────────────────────
// MY EQUBS
// ─────────────────────────────────────────────────────────────────────────────
function MyEqubs({ theme }) {
  const [memberships, setMemberships] = useState([]);
  const [allEqubs, setAllEqubs]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [showJoin, setShowJoin]       = useState(false);
  const [joinEqubId, setJoinEqubId]   = useState('');
  const [joinNote, setJoinNote]       = useState('');
  const [joining, setJoining]         = useState(false);
  const [joinMsg, setJoinMsg]         = useState(null);
  const s = meqs(theme);

  const load = useCallback(async () => {
    const [mem, eq] = await Promise.all([
      safe(() => api.get('/memberships/my/').then(r => r.data)),
      safe(() => api.get('/equbs/').then(r => r.data)),
    ]);
    setMemberships(Array.isArray(mem) ? mem : []);
    setAllEqubs(Array.isArray(eq) ? eq : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const joinedIds = new Set(
    memberships.filter(m => ['pending', 'approved'].includes(m.status)).map(m => m.equb)
  );
  const available = allEqubs.filter(e => ['active', 'draft'].includes(e.status) && !joinedIds.has(e.id));

  const submitJoin = async () => {
    if (!joinEqubId) { setJoinMsg({ type: 'err', text: 'Please select an equb.' }); return; }
    setJoining(true); setJoinMsg(null);
    const res = await safe(() => api.post('/memberships/', { equb: Number(joinEqubId), request_note: joinNote }).then(r => r.data));
    setJoining(false);
    if (res) {
      setJoinMsg({ type: 'ok', text: 'Membership request submitted! Waiting for organizer approval.' });
      setTimeout(() => { setShowJoin(false); setJoinEqubId(''); setJoinNote(''); setJoinMsg(null); load(); }, 1500);
    } else {
      setJoinMsg({ type: 'err', text: 'Failed to request membership.' });
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={() => setShowJoin(true)} style={s.joinBtn}>
        <Ionicons name="add-circle-outline" size={18} color={theme.primary} />
        <Text style={s.joinBtnText}>Join an Equb Group</Text>
      </Pressable>

      <FlatList
        data={memberships}
        keyExtractor={item => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={
          <EmptyState icon="🏦" title="No memberships yet" subtitle="Tap 'Join an Equb Group' to get started." />
        }
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item: m }) => (
          <View style={s.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Text style={s.equbName} numberOfLines={1}>{m.equb_name}</Text>
              <StatusBadge status={m.status} />
            </View>
            {m.rotation_position != null && (
              <Text style={s.meta}>Rotation position: #{m.rotation_position}</Text>
            )}
            <Text style={s.meta}>Joined {new Date(m.created_at).toLocaleDateString()}</Text>
            {m.review_note ? <Text style={s.note}>Note: {m.review_note}</Text> : null}
          </View>
        )}
      />

      {/* Join modal */}
      <Modal visible={showJoin} transparent animationType="slide" onRequestClose={() => setShowJoin(false)}>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Text style={s.modalTitle}>Join an Equb Group</Text>
              <Pressable onPress={() => { setShowJoin(false); setJoinMsg(null); }} hitSlop={8}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
            </View>
            {joinMsg && (
              <View style={[s.msgBox, joinMsg.type === 'ok' ? { backgroundColor: theme.success + '22' } : { backgroundColor: theme.danger + '22' }]}>
                <Text style={{ color: joinMsg.type === 'ok' ? theme.success : theme.danger, fontWeight: '700' }}>{joinMsg.text}</Text>
              </View>
            )}
            {available.length === 0 ? (
              <Text style={{ color: theme.textMuted, textAlign: 'center', marginVertical: 20 }}>
                No equb groups available to join right now.
              </Text>
            ) : (
              <>
                <Text style={s.fieldLabel}>Select Equb Group *</Text>
                <ScrollView style={{ maxHeight: 200 }} showsVerticalScrollIndicator={false}>
                  {available.map(eq => (
                    <Pressable key={eq.id} onPress={() => setJoinEqubId(String(eq.id))}
                      style={[s.equbOption, String(joinEqubId) === String(eq.id) && s.equbOptionActive]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.optionName, String(joinEqubId) === String(eq.id) && { color: '#fff' }]}
                          numberOfLines={1}>{eq.name}</Text>
                        <Text style={[s.optionMeta, String(joinEqubId) === String(eq.id) && { color: 'rgba(255,255,255,0.7)' }]}>
                          {fmtETB(eq.contribution_amount)} / {eq.frequency}
                        </Text>
                      </View>
                      {String(joinEqubId) === String(eq.id) && (
                        <Ionicons name="checkmark-circle" size={18} color="#fff" />
                      )}
                    </Pressable>
                  ))}
                </ScrollView>
                <Text style={[s.fieldLabel, { marginTop: 12 }]}>Note (optional)</Text>
                <TextInput style={s.noteInput} value={joinNote} onChangeText={setJoinNote}
                  placeholder="Introduce yourself to the organizer…"
                  placeholderTextColor={theme.textMuted} multiline />
                <Pressable onPress={submitJoin} disabled={joining || !joinEqubId}
                  style={[s.submitBtn, (joining || !joinEqubId) && { opacity: 0.5 }]}>
                  {joining ? <ActivityIndicator color="#fff" /> : <Text style={s.submitBtnText}>Request Membership</Text>}
                </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const meqs = (t) => StyleSheet.create({
  joinBtn:       { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  joinBtnText:   { color: t.primary, fontWeight: '700', fontSize: 14 },
  card:          { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  equbName:      { color: t.text, fontWeight: '800', fontSize: 15, flex: 1, marginRight: 8 },
  meta:          { color: t.textMuted, fontSize: 12, marginTop: 4 },
  note:          { color: t.textMuted, fontSize: 12, marginTop: 4, fontStyle: 'italic' },
  modalOverlay:  { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet:    { backgroundColor: t.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 36, maxHeight: '85%' },
  modalTitle:    { color: t.text, fontWeight: '900', fontSize: 18 },
  fieldLabel:    { color: t.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  equbOption:    { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, marginBottom: 6, backgroundColor: t.cardAlt, borderWidth: 1, borderColor: t.border },
  equbOptionActive: { backgroundColor: t.primary, borderColor: t.primary },
  optionName:    { color: t.text, fontWeight: '700', fontSize: 14 },
  optionMeta:    { color: t.textMuted, fontSize: 12, marginTop: 1 },
  noteInput:     { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, borderWidth: 1, borderColor: t.border, minHeight: 70, textAlignVertical: 'top', marginBottom: 14 },
  submitBtn:     { backgroundColor: t.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  msgBox:        { borderRadius: 10, padding: 10, marginBottom: 12 },
});

// ─────────────────────────────────────────────────────────────────────────────
// PHONE NUMBER PROMPT MODAL (for M-Pesa)
// ─────────────────────────────────────────────────────────────────────────────
function PhonePrompt({ visible, onConfirm, onCancel, theme }) {
  const [phone, setPhone] = useState('');
  const s = ppStyles(theme);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={s.overlay} onPress={onCancel}>
        <Pressable style={s.sheet} onPress={e => e.stopPropagation()}>
          <Text style={s.title}>M-Pesa Phone Number</Text>
          <Text style={s.sub}>Enter the Safaricom number to receive the payment prompt.</Text>
          <TextInput
            style={s.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="e.g. 0712345678"
            placeholderTextColor={theme.textMuted}
            keyboardType="phone-pad"
            autoFocus
          />
          <Text style={s.hint}>Format: 07XXXXXXXX or 2547XXXXXXXX</Text>
          <View style={s.btnRow}>
            <Pressable onPress={onCancel} style={[s.btn, s.cancelBtn]}>
              <Text style={s.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => { if (phone.trim()) { onConfirm(phone.trim()); setPhone(''); } }}
              disabled={!phone.trim()}
              style={[s.btn, s.confirmBtn, !phone.trim() && { opacity: 0.5 }]}
            >
              <Text style={s.confirmText}>Send Push</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const ppStyles = (t) => StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet:       { backgroundColor: t.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, paddingBottom: 36 },
  title:       { color: t.text, fontSize: 18, fontWeight: '900', marginBottom: 4 },
  sub:         { color: t.textMuted, fontSize: 13, marginBottom: 16, lineHeight: 18 },
  input:       { backgroundColor: t.cardAlt, color: t.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, borderWidth: 1, borderColor: t.border, marginBottom: 6 },
  hint:        { color: t.textMuted, fontSize: 11, marginBottom: 20 },
  btnRow:      { flexDirection: 'row', gap: 10 },
  btn:         { flex: 1, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  cancelBtn:   { backgroundColor: t.cardAlt, borderWidth: 1, borderColor: t.border },
  cancelText:  { color: t.text, fontWeight: '700', fontSize: 14 },
  confirmBtn:  { backgroundColor: t.primary },
  confirmText: { color: '#fff', fontWeight: '900', fontSize: 14 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MY CONTRIBUTIONS
// ─────────────────────────────────────────────────────────────────────────────
function MyContributions({ theme }) {
  const [contribs, setContribs]       = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [innerTab, setInnerTab]       = useState('history');
  const [form, setForm]               = useState({ membership: '', amount: '', period_label: '', notes: '' });
  const [submitting, setSubmitting]   = useState(false);
  const [submitMsg, setSubmitMsg]     = useState(null);

  // Payment state
  const [methodSheet, setMethodSheet]   = useState(null);  // contrib being paid
  const [phonePrompt, setPhonePrompt]   = useState(false); // M-Pesa phone modal
  const [payStep, setPayStep]           = useState(-1);    // -1 = hidden
  const [payMethod, setPayMethod]       = useState('chapa');
  const [payTarget, setPayTarget]       = useState(null);  // contrib being paid
  const [pollMsg, setPollMsg]           = useState('');
  const cancelPollRef                   = useRef(null);

  const s = mcs(theme);

  const load = useCallback(async () => {
    const [data, mem] = await Promise.all([
      safe(() => api.get('/contributions/').then(r => r.data)),
      safe(() => api.get('/memberships/my/').then(r => r.data)),
    ]);
    setContribs(Array.isArray(data) ? data : []);
    setMemberships(Array.isArray(mem) ? mem.filter(m => m.status === 'approved') : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  // ── Submit contribution record (manual) ────────────────────────────────────
  const submitContrib = async () => {
    if (!form.membership || !form.amount || !form.period_label) {
      setSubmitMsg({ type: 'err', text: 'Equb, amount, and period are required.' }); return;
    }
    setSubmitting(true); setSubmitMsg(null);
    const res = await safe(() => api.post('/contributions/', {
      membership: Number(form.membership),
      amount: form.amount,
      period_label: form.period_label,
      notes: form.notes,
    }).then(r => r.data));
    setSubmitting(false);
    if (res) {
      setSubmitMsg({ type: 'ok', text: `Submitted — ref: ${res.transaction_reference || res.id}` });
      setForm({ membership: '', amount: '', period_label: '', notes: '' });
      load();
    } else {
      setSubmitMsg({ type: 'err', text: 'Failed to submit contribution.' });
    }
  };

  // ── Shared: start polling after gateway action ──────────────────────────────
  const beginPolling = (pollParams, method, contrib) => {
    if (cancelPollRef.current) cancelPollRef.current();
    setPayStep(2); // Verifying
    setPollMsg('Confirming payment…');

    cancelPollRef.current = startPolling(
      pollParams,
      (status, attempt) => {
        setPollMsg(`Checking payment status… (${attempt * 5}s)`);
      },
      (finalStatus) => {
        cancelPollRef.current = null;
        if (finalStatus === 'verified' || finalStatus === 'already_verified') {
          setPayStep(3); // Done
          load();
        } else if (finalStatus === 'timeout') {
          setPollMsg('Payment not confirmed after 90 s. The treasurer can verify manually if you paid.');
          setPayStep(4); // Failed — but payment may still arrive
        } else {
          setPollMsg('Payment was not completed or was cancelled.');
          setPayStep(4); // Failed
        }
      },
      5000,
      18, // 90 s max
    );
  };

  // ── Chapa: initiate → open browser → poll ──────────────────────────────────
  const handleChapa = async (contrib) => {
    setMethodSheet(null);
    setPayTarget(contrib);
    setPayMethod('chapa');
    setPayStep(0); // Initiating
    setPollMsg('');

    let result;
    try {
      result = await initiateChapa(contrib.id);
    } catch (err) {
      setPollMsg(err?.response?.data?.detail || 'Failed to connect to payment gateway.');
      setPayStep(4);
      return;
    }

    if (!result?.checkout_url) {
      setPollMsg('Gateway did not return a checkout URL.');
      setPayStep(4);
      return;
    }

    setPayStep(1); // Gateway — opening browser
    setPollMsg('');

    // Open Chapa checkout in in-app browser
    await WebBrowser.openBrowserAsync(result.checkout_url, {
      dismissButtonStyle: 'close',
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.FORM_SHEET,
    });

    // Browser closed (user finished or dismissed) — start polling
    beginPolling({ tx_ref: result.tx_ref }, 'chapa', contrib);
  };

  // ── M-Pesa: show phone prompt → initiate STK → poll ────────────────────────
  const handleMpesaPhone = async (phone) => {
    setPhonePrompt(false);
    setPayStep(0); // Initiating
    setPollMsg('');

    let result;
    try {
      result = await initiateMpesa(payTarget.id, phone);
    } catch (err) {
      setPollMsg(err?.response?.data?.detail || 'M-Pesa gateway error.');
      setPayStep(4);
      return;
    }

    if (!result?.payment_id) {
      setPollMsg('Gateway did not return a payment ID.');
      setPayStep(4);
      return;
    }

    setPayStep(1); // Gateway — user checks phone
    beginPolling({ payment_id: result.payment_id }, 'mpesa', payTarget);
  };

  const handleMpesa = (contrib) => {
    setMethodSheet(null);
    setPayTarget(contrib);
    setPayMethod('mpesa');
    setPhonePrompt(true);
  };

  const closePaymentStatus = () => {
    if (cancelPollRef.current) { cancelPollRef.current(); cancelPollRef.current = null; }
    setPayStep(-1);
    setPayTarget(null);
    setPollMsg('');
  };

  const retryPayment = () => {
    closePaymentStatus();
    if (payTarget) setMethodSheet(payTarget);
  };

  const verified  = contribs.filter(c => c.status === 'verified').length;
  const submitted = contribs.filter(c => c.status === 'submitted').length;

  const INNER = [
    { key: 'history', label: 'History' },
    { key: 'submit',  label: 'Submit New' },
  ];

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      {/* Summary */}
      <View style={s.summaryRow}>
        <View style={s.sumCard}><Text style={s.sumVal}>{contribs.length}</Text><Text style={s.sumLbl}>Total</Text></View>
        <View style={s.sumCard}><Text style={[s.sumVal, { color: theme.success }]}>{verified}</Text><Text style={s.sumLbl}>Verified</Text></View>
        <View style={s.sumCard}><Text style={[s.sumVal, { color: theme.warning }]}>{submitted}</Text><Text style={s.sumLbl}>Pending</Text></View>
      </View>

      <View style={s.innerNav}>
        {INNER.map(t => (
          <Pressable key={t.key} onPress={() => setInnerTab(t.key)}
            style={[s.innerBtn, innerTab === t.key && s.innerBtnActive]}>
            <Text style={[s.innerBtnText, innerTab === t.key && { color: theme.primary }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* ── History tab ── */}
      {innerTab === 'history' && (
        <FlatList
          data={contribs}
          keyExtractor={item => String(item.id)}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}
            tintColor={theme.primary} colors={[theme.primary]} />}
          ListEmptyComponent={
            <EmptyState icon="💵" title="No contributions yet"
              subtitle="Switch to 'Submit New' to record your first contribution." />
          }
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item: c }) => (
            <View style={s.card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.equbName} numberOfLines={1}>{c.equb_name || `Equb #${c.equb}`}</Text>
                  <Text style={s.meta}>{c.period_label}  ·  {new Date(c.created_at).toLocaleDateString()}</Text>
                  <Text style={s.ref} numberOfLines={1}>{c.transaction_reference}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={s.amount}>{fmtETB(c.amount)}</Text>
                  <StatusBadge status={c.status} />
                </View>
              </View>
              {c.verification_note ? <Text style={s.verNote}>{c.verification_note}</Text> : null}
              {/* Pay button — only for unverified/unrejected contributions */}
              {c.status !== 'verified' && c.status !== 'rejected' && (
                <Pressable onPress={() => setMethodSheet(c)} style={s.payBtn}>
                  <Ionicons name="card-outline" size={14} color="#fff" />
                  <Text style={s.payBtnTxt}>Pay Now</Text>
                </Pressable>
              )}
            </View>
          )}
        />
      )}

      {/* ── Submit New tab ── */}
      {innerTab === 'submit' && (
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
          {submitMsg && (
            <View style={[s.msgBox,
              submitMsg.type === 'ok'
                ? { backgroundColor: theme.success + '22' }
                : { backgroundColor: theme.danger + '22' }]}>
              <Text style={{ color: submitMsg.type === 'ok' ? theme.success : theme.danger, fontWeight: '700' }}>
                {submitMsg.text}
              </Text>
            </View>
          )}
          <Text style={s.fieldLabel}>Equb Group *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 12 }}
            contentContainerStyle={{ gap: 6, flexDirection: 'row' }}>
            {memberships.map(m => (
              <Pressable key={m.id} onPress={() => setForm(p => ({ ...p, membership: String(m.id) }))}
                style={[s.chip, String(form.membership) === String(m.id) && s.chipActive]}>
                <Text style={[s.chipText, String(form.membership) === String(m.id) && { color: '#fff' }]}>
                  {m.equb_name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {[
            { label: 'Period (e.g. 2026-10) *', key: 'period_label' },
            { label: 'Amount (ETB) *',           key: 'amount',       numeric: true },
            { label: 'Notes (optional)',          key: 'notes' },
          ].map(f => (
            <View key={f.key} style={{ marginBottom: 12 }}>
              <Text style={s.fieldLabel}>{f.label}</Text>
              <TextInput style={s.input} value={form[f.key]}
                onChangeText={v => setForm(p => ({ ...p, [f.key]: v }))}
                placeholderTextColor={theme.textMuted}
                keyboardType={f.numeric ? 'numeric' : 'default'} />
            </View>
          ))}
          <Pressable onPress={submitContrib} disabled={submitting}
            style={[s.submitBtn2, submitting && { opacity: 0.6 }]}>
            {submitting
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.submitBtn2Txt}>Submit Contribution</Text>}
          </Pressable>
        </ScrollView>
      )}

      {/* ── Payment method bottom sheet ── */}
      {methodSheet && (
        <>
          <Pressable style={s.payOverlay} onPress={() => setMethodSheet(null)} />
          <View style={s.paySheet}>
            <Text style={s.paySheetTitle}>Pay {fmtETB(methodSheet.amount)}</Text>
            <Text style={s.paySheetSub}>{methodSheet.equb_name}  ·  {methodSheet.period_label}</Text>
            {[
              { id: 'chapa', label: 'Chapa',  icon: 'card-outline',           note: 'Credit / Debit card via Chapa',    action: handleChapa },
              { id: 'mpesa', label: 'M-Pesa', icon: 'phone-portrait-outline', note: 'Mobile money — STK push to phone', action: handleMpesa },
            ].map(m => (
              <Pressable key={m.id} onPress={() => m.action(methodSheet)} style={s.payMethodRow}>
                <Ionicons name={m.icon} size={22} color={theme.primary} style={{ marginRight: 12 }} />
                <View style={{ flex: 1 }}>
                  <Text style={s.payMethodLabel}>{m.label}</Text>
                  <Text style={s.payMethodNote}>{m.note}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
              </Pressable>
            ))}
            <Pressable onPress={() => setMethodSheet(null)} style={s.payCancel}>
              <Text style={{ color: theme.textMuted, fontWeight: '700' }}>Cancel</Text>
            </Pressable>
          </View>
        </>
      )}

      {/* ── M-Pesa phone number prompt ── */}
      <PhonePrompt
        visible={phonePrompt}
        onConfirm={handleMpesaPhone}
        onCancel={() => { setPhonePrompt(false); setPayTarget(null); }}
        theme={theme}
      />

      {/* ── Payment progress stepper ── */}
      {payStep >= 0 && payTarget && (
        <PaymentStatus
          visible
          step={payStep}
          method={payMethod}
          amount={payTarget.amount}
          equbName={payTarget.equb_name}
          period={payTarget.period_label}
          pollMsg={pollMsg}
          onClose={closePaymentStatus}
          onRetry={payStep === 4 ? retryPayment : undefined}
        />
      )}
    </View>
  );
}

const mcs = (t) => StyleSheet.create({
  summaryRow:    { flexDirection: 'row', gap: 8, padding: 12 },
  sumCard:       { flex: 1, backgroundColor: t.card, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: t.border },
  sumVal:        { color: t.text, fontWeight: '900', fontSize: 20 },
  sumLbl:        { color: t.textMuted, fontSize: 10, marginTop: 2 },
  innerNav:      { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: t.border },
  innerBtn:      { flex: 1, paddingVertical: 10, alignItems: 'center' },
  innerBtnActive:{ borderBottomWidth: 2, borderBottomColor: t.primary },
  innerBtnText:  { color: t.textMuted, fontWeight: '700', fontSize: 13 },
  card:          { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  equbName:      { color: t.text, fontWeight: '700', fontSize: 14 },
  meta:          { color: t.textMuted, fontSize: 12, marginTop: 2 },
  ref:           { color: t.textMuted, fontSize: 11, fontFamily: 'monospace', marginTop: 1 },
  amount:        { color: t.primary, fontWeight: '900', fontSize: 15 },
  verNote:       { color: t.textMuted, fontSize: 11, marginTop: 6, fontStyle: 'italic' },
  payBtn:        { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.primary, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 14, alignSelf: 'flex-start', marginTop: 10 },
  payBtnTxt:     { color: '#fff', fontWeight: '800', fontSize: 13 },
  fieldLabel:    { color: t.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  chip:          { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive:    { backgroundColor: t.primary, borderColor: t.primary },
  chipText:      { color: t.textMuted, fontSize: 12, fontWeight: '700' },
  input:         { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, borderWidth: 1, borderColor: t.border },
  msgBox:        { borderRadius: 10, padding: 10, marginBottom: 12 },
  submitBtn2:    { backgroundColor: t.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  submitBtn2Txt: { color: '#fff', fontWeight: '900', fontSize: 14 },
  payOverlay:    { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 10 },
  paySheet:      { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: t.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 36, zIndex: 20 },
  paySheetTitle: { color: t.text, fontWeight: '900', fontSize: 18, marginBottom: 2 },
  paySheetSub:   { color: t.textMuted, fontSize: 13, marginBottom: 16 },
  payMethodRow:  { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderTopWidth: 1, borderTopColor: t.border },
  payMethodLabel:{ color: t.text, fontWeight: '800', fontSize: 15 },
  payMethodNote: { color: t.textMuted, fontSize: 12, marginTop: 1 },
  payCancel:     { paddingVertical: 14, alignItems: 'center', marginTop: 4 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MY PAYOUTS
// ─────────────────────────────────────────────────────────────────────────────
function MyPayouts({ theme }) {
  const [payouts, setPayouts]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const s = mps(theme);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/payouts/my/').then(r => r.data));
    setPayouts(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const totalReceived = payouts.filter(p => p.status === 'processed' || p.status === 'paid')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      {payouts.length > 0 && (
        <View style={s.summaryRow}>
          <View style={[s.sumCard, { flex: 2, borderColor: theme.success }]}>
            <Text style={[s.sumVal, { color: theme.success }]}>{fmtETB(totalReceived)}</Text>
            <Text style={s.sumLbl}>Total Received</Text>
          </View>
          <View style={s.sumCard}>
            <Text style={s.sumVal}>{payouts.filter(p => p.status === 'processed' || p.status === 'paid').length}</Text>
            <Text style={s.sumLbl}>Paid Out</Text>
          </View>
        </View>
      )}
      <FlatList
        data={payouts}
        keyExtractor={item => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={
          <EmptyState icon="💰" title="No payouts yet"
            subtitle="Payouts are processed by your treasurer according to the rotation schedule." />
        }
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item: p }) => (
          <View style={s.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={s.equbName} numberOfLines={1}>{p.equb_name || `Equb #${p.equb}`}</Text>
                <Text style={s.meta}>Position #{p.position}  ·  {p.method_display || p.method || '—'}</Text>
                <Text style={s.meta}>
                  {p.processed_at
                    ? new Date(p.processed_at).toLocaleDateString()
                    : new Date(p.created_at).toLocaleDateString()}
                </Text>
                <Text style={s.ref} numberOfLines={1}>{p.payout_reference}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text style={[s.amount, (p.status === 'processed' || p.status === 'paid') && { color: theme.success }]}>
                  {fmtETB(p.amount)}
                </Text>
                <StatusBadge status={p.status} />
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const mps = (t) => StyleSheet.create({
  summaryRow: { flexDirection: 'row', gap: 8, padding: 12 },
  sumCard:    { flex: 1, backgroundColor: t.card, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: t.border },
  sumVal:     { color: t.text, fontWeight: '900', fontSize: 20 },
  sumLbl:     { color: t.textMuted, fontSize: 10, marginTop: 2 },
  card:       { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  equbName:   { color: t.text, fontWeight: '700', fontSize: 14 },
  meta:       { color: t.textMuted, fontSize: 12, marginTop: 3 },
  ref:        { color: t.textMuted, fontSize: 11, fontFamily: 'monospace', marginTop: 2 },
  amount:     { color: t.primary, fontWeight: '900', fontSize: 16 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function MemberMyEqub() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState('equbs');

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="My Equb" />
      <SubTabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />
      {activeTab === 'equbs'         && <MyEqubs theme={theme} />}
      {activeTab === 'contributions' && <MyContributions theme={theme} />}
      {activeTab === 'payouts'       && <MyPayouts theme={theme} />}
    </View>
  );
}
