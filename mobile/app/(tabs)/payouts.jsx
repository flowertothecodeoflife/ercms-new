/**
 * Payouts tab — treasurer role.
 *
 * "Mark as Paid" now has two paths:
 *   1. Manual  — calls PATCH /payouts/<id>/mark-paid/ (simple, no gateway)
 *   2. Chapa   — fetches bank list, shows BankPicker sheet, calls
 *                POST /payments/chapa/payout/  (bank transfer via Chapa)
 *
 * Phase 5: Chapa payout disbursement fully wired.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, Pressable, Alert, TextInput,
  RefreshControl, ScrollView, StyleSheet, ActivityIndicator, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import api from '../../src/lib/api';
import { listBanks, initiateChapaPayout } from '../../src/lib/payments';
import AppHeader from '../../src/components/AppHeader';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';
import StatusBadge from '../../src/components/StatusBadge';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

const STATUS_FILTERS = ['all', 'pending', 'processed', 'paid', 'cancelled'];

// ─────────────────────────────────────────────────────────────────────────────
// BANK PICKER MODAL (Chapa payout)
// ─────────────────────────────────────────────────────────────────────────────
function BankPickerModal({ visible, payout, onConfirm, onCancel, theme }) {
  const [banks, setBanks]             = useState([]);
  const [banksLoading, setBanksLoading] = useState(true);
  const [banksError, setBanksError]   = useState(null);
  const [selectedBank, setSelectedBank] = useState(null);
  const [accountNumber, setAccountNumber] = useState('');
  const [search, setSearch]           = useState('');
  const [submitting, setSubmitting]   = useState(false);
  const [error, setError]             = useState(null);
  const s = bpStyles(theme);

  useEffect(() => {
    if (!visible) return;
    setSelectedBank(null); setAccountNumber(''); setSearch(''); setError(null);
    setBanksLoading(true); setBanksError(null);
    listBanks()
      .then(data => {
        // Chapa returns { data: [...] } or just an array
        const list = Array.isArray(data) ? data : (data?.data ?? []);
        setBanks(list);
        setBanksLoading(false);
      })
      .catch(() => { setBanksError('Failed to load banks.'); setBanksLoading(false); });
  }, [visible]);

  const filtered = search.trim()
    ? banks.filter(b => (b.name || b.bank_name || '').toLowerCase().includes(search.toLowerCase()))
    : banks;

  const handleConfirm = async () => {
    if (!selectedBank) { setError('Please select a bank.'); return; }
    if (!accountNumber.trim()) { setError('Please enter an account number.'); return; }
    setSubmitting(true); setError(null);
    try {
      await onConfirm({
        payout_id:      payout.id,
        account_number: accountNumber.trim(),
        bank_code:      selectedBank.id || selectedBank.code || selectedBank.bank_code,
      });
    } catch (err) {
      setError(err?.response?.data?.detail || 'Transfer failed. Please try again.');
      setSubmitting(false);
    }
  };

  if (!payout) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={s.overlay}>
        <View style={s.sheet}>
          {/* Header */}
          <View style={s.header}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>Chapa Bank Transfer</Text>
              <Text style={s.subtitle}>
                {payout.recipient_name || payout.user_name}  ·  {fmtETB(payout.amount)}
              </Text>
            </View>
            <Pressable onPress={onCancel} hitSlop={8} disabled={submitting}>
              <Ionicons name="close" size={22} color={theme.text} />
            </Pressable>
          </View>

          {banksLoading ? (
            <View style={s.centerBox}>
              <ActivityIndicator color={theme.primary} size="large" />
              <Text style={s.loadingText}>Loading banks…</Text>
            </View>
          ) : banksError ? (
            <View style={s.centerBox}>
              <Ionicons name="alert-circle-outline" size={36} color={theme.danger} />
              <Text style={s.errText}>{banksError}</Text>
              <Pressable onPress={() => { setBanksLoading(true); setBanksError(null); listBanks().then(d => { setBanks(Array.isArray(d) ? d : (d?.data ?? [])); setBanksLoading(false); }).catch(() => { setBanksError('Failed to load banks.'); setBanksLoading(false); }); }}
                style={s.retryBtn}>
                <Text style={{ color: theme.primary, fontWeight: '700' }}>Retry</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Account number */}
              <Text style={s.fieldLabel}>Account Number *</Text>
              <TextInput
                style={s.input}
                value={accountNumber}
                onChangeText={setAccountNumber}
                placeholder="Enter recipient account number"
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
                editable={!submitting}
              />

              {/* Bank search + list */}
              <Text style={s.fieldLabel}>Bank *</Text>
              <View style={s.searchRow}>
                <Ionicons name="search-outline" size={14} color={theme.textMuted} style={{ marginRight: 6 }} />
                <TextInput
                  style={s.searchInput}
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search banks…"
                  placeholderTextColor={theme.textMuted}
                  editable={!submitting}
                  autoCorrect={false}
                />
              </View>

              <ScrollView style={s.bankList} showsVerticalScrollIndicator={false}>
                {filtered.length === 0 ? (
                  <Text style={s.noResult}>No banks found.</Text>
                ) : (
                  filtered.map((b, i) => {
                    const bankName = b.name || b.bank_name || `Bank #${i}`;
                    const isSelected = selectedBank?.id === b.id || selectedBank?.code === b.code;
                    return (
                      <Pressable key={b.id || b.code || i} onPress={() => !submitting && setSelectedBank(b)}
                        style={[s.bankRow, isSelected && s.bankRowActive]}>
                        <Text style={[s.bankName, isSelected && { color: '#fff' }]} numberOfLines={1}>
                          {bankName}
                        </Text>
                        {isSelected && <Ionicons name="checkmark-circle" size={18} color="#fff" />}
                      </Pressable>
                    );
                  })
                )}
              </ScrollView>

              {error && (
                <View style={s.errorBox}>
                  <Text style={{ color: theme.danger, fontSize: 12, fontWeight: '700' }}>{error}</Text>
                </View>
              )}

              {/* Warning */}
              <View style={s.warningBox}>
                <Ionicons name="warning-outline" size={14} color={theme.warning} />
                <Text style={s.warningText}>
                  Chapa bank transfers are irreversible. Verify account details before confirming.
                </Text>
              </View>

              {/* Confirm */}
              <Pressable
                onPress={handleConfirm}
                disabled={submitting || !selectedBank || !accountNumber.trim()}
                style={[s.confirmBtn, (submitting || !selectedBank || !accountNumber.trim()) && { opacity: 0.5 }]}
              >
                {submitting
                  ? <ActivityIndicator color="#fff" />
                  : (
                    <>
                      <Ionicons name="send-outline" size={16} color="#fff" />
                      <Text style={s.confirmText}>Initiate Transfer</Text>
                    </>
                  )}
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const bpStyles = (t) => StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  sheet:       { backgroundColor: t.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 36, maxHeight: '90%' },
  header:      { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  title:       { color: t.text, fontSize: 17, fontWeight: '900' },
  subtitle:    { color: t.textMuted, fontSize: 13, marginTop: 2 },
  fieldLabel:  { color: t.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 5 },
  input:       { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: t.border, marginBottom: 14 },
  searchRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: t.cardAlt, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: t.border, marginBottom: 8 },
  searchInput: { flex: 1, color: t.text, fontSize: 13 },
  bankList:    { maxHeight: 200, marginBottom: 10 },
  bankRow:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11, paddingHorizontal: 12, borderRadius: 10, marginBottom: 4, backgroundColor: t.cardAlt, borderWidth: 1, borderColor: t.border },
  bankRowActive: { backgroundColor: t.primary, borderColor: t.primary },
  bankName:    { color: t.text, fontSize: 13, fontWeight: '600', flex: 1, marginRight: 8 },
  noResult:    { color: t.textMuted, textAlign: 'center', paddingVertical: 20 },
  errorBox:    { backgroundColor: t.danger + '22', borderRadius: 8, padding: 10, marginBottom: 10 },
  warningBox:  { flexDirection: 'row', alignItems: 'flex-start', gap: 7, backgroundColor: t.warning + '22', borderRadius: 8, padding: 10, marginBottom: 14 },
  warningText: { color: t.warning, fontSize: 11, flex: 1, lineHeight: 16 },
  confirmBtn:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: t.primary, borderRadius: 12, paddingVertical: 13 },
  confirmText: { color: '#fff', fontWeight: '900', fontSize: 14 },
  centerBox:   { alignItems: 'center', paddingVertical: 32 },
  loadingText: { color: t.textMuted, marginTop: 12, fontSize: 13 },
  errText:     { color: t.danger, marginTop: 10, fontWeight: '700', marginBottom: 12 },
  retryBtn:    { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: t.primary },
});

// ─────────────────────────────────────────────────────────────────────────────
// PAYOUT CARD
// ─────────────────────────────────────────────────────────────────────────────
function PayoutCard({ item, onManualPaid, onChapaPayout, busy, theme }) {
  const s = cardStyles(theme);
  return (
    <View style={s.card}>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={s.recipient} numberOfLines={1}>
            {item.recipient_name || item.user_name || `User #${item.user}`}
          </Text>
          <Text style={s.equb} numberOfLines={1}>
            {item.equb_name || `Equb #${item.equb}`}
          </Text>
          <Text style={s.round}>
            Round {item.round ?? '—'}  ·  {item.scheduled_date || item.payout_date || '—'}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <Text style={s.amount}>{fmtETB(item.amount)}</Text>
          <StatusBadge status={item.status} />
        </View>
      </View>

      {item.gateway_reference && (
        <Text style={s.ref} numberOfLines={1}>Ref: {item.gateway_reference}</Text>
      )}

      {/* Only pending payouts can be acted on */}
      {item.status === 'pending' && (
        <View style={s.actions}>
          <Pressable
            style={[s.btn, s.chapaBtn, busy && { opacity: 0.6 }]}
            onPress={() => onChapaPayout(item)}
            disabled={busy}
          >
            {busy
              ? <ActivityIndicator size="small" color="#fff" />
              : (
                <>
                  <Ionicons name="send-outline" size={14} color="#fff" />
                  <Text style={s.btnText}>Chapa Transfer</Text>
                </>
              )}
          </Pressable>
          <Pressable
            style={[s.btn, s.manualBtn, busy && { opacity: 0.6 }]}
            onPress={() => onManualPaid(item.id)}
            disabled={busy}
          >
            <Ionicons name="checkmark-circle-outline" size={14} color="#fff" />
            <Text style={s.btnText}>Manual</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const cardStyles = (t) => StyleSheet.create({
  card:      { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  row:       { flexDirection: 'row', alignItems: 'flex-start' },
  recipient: { color: t.text, fontWeight: '800', fontSize: 14 },
  equb:      { color: t.textMuted, fontSize: 12, marginTop: 2 },
  round:     { color: t.textMuted, fontSize: 11, marginTop: 4 },
  amount:    { color: t.primary, fontWeight: '900', fontSize: 18 },
  ref:       { color: t.textMuted, fontSize: 10, fontFamily: 'monospace', marginTop: 4 },
  actions:   { flexDirection: 'row', gap: 8, marginTop: 10 },
  btn:       { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 10, paddingVertical: 10 },
  chapaBtn:  { backgroundColor: t.primary },
  manualBtn: { backgroundColor: t.success },
  btnText:   { color: '#fff', fontWeight: '800', fontSize: 12 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function PayoutsTab() {
  const theme = useTheme();
  const s = styles(theme);

  const [payouts, setPayouts]           = useState([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [filter, setFilter]             = useState('all');
  const [busyId, setBusyId]             = useState(null);

  // Chapa payout state
  const [bankPickerPayout, setBankPickerPayout] = useState(null);
  const [chapaSuccess, setChapaSuccess]         = useState(null); // success banner

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/payouts/').then(r => r.data));
    setPayouts(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  // ── Manual mark-paid ────────────────────────────────────────────────────────
  const markPaid = (id) => {
    Alert.alert(
      'Mark as Paid (Manual)',
      'Record this payout as manually paid? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Mark Paid', onPress: async () => {
          setBusyId(id);
          const res = await safe(() => api.patch(`/payouts/${id}/mark-paid/`).then(r => r.data));
          setBusyId(null);
          if (res) setPayouts(prev => prev.map(p => p.id === id ? { ...p, status: 'paid' } : p));
          else Alert.alert('Action failed. Please try again.');
        }},
      ]
    );
  };

  // ── Chapa bank transfer ──────────────────────────────────────────────────────
  const handleChapaConfirm = async ({ payout_id, account_number, bank_code }) => {
    // Throws on error so BankPickerModal can catch and show error
    const result = await initiateChapaPayout({ payout_id, account_number, bank_code });
    setBankPickerPayout(null);
    setChapaSuccess(`Transfer initiated — Ref: ${result.reference}`);
    // Refresh list; payout status may update asynchronously
    load();
    setTimeout(() => setChapaSuccess(null), 8000);
  };

  const displayed = filter === 'all' ? payouts : payouts.filter(p => p.status === filter);
  const pendingCount = payouts.filter(p => p.status === 'pending').length;
  const totalPaid    = payouts
    .filter(p => ['paid', 'processed'].includes(p.status))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <AppHeader title="Payouts" />

      {/* Chapa success banner */}
      {chapaSuccess && (
        <View style={s.successBanner}>
          <Ionicons name="checkmark-circle" size={16} color={theme.success} />
          <Text style={s.successText}>{chapaSuccess}</Text>
        </View>
      )}

      {/* Summary row */}
      <View style={s.summaryRow}>
        <View style={s.summaryCard}>
          <Text style={s.summaryVal}>{pendingCount}</Text>
          <Text style={s.summaryLbl}>Pending</Text>
        </View>
        <View style={s.summaryCard}>
          <Text style={s.summaryVal}>{payouts.filter(p => ['paid', 'processed'].includes(p.status)).length}</Text>
          <Text style={s.summaryLbl}>Paid</Text>
        </View>
        <View style={[s.summaryCard, { flex: 2 }]}>
          <Text style={[s.summaryVal, { color: theme.success }]}>{fmtETB(totalPaid)}</Text>
          <Text style={s.summaryLbl}>Total Disbursed</Text>
        </View>
      </View>

      {/* Filter chips */}
      <FlatList
        horizontal
        data={STATUS_FILTERS}
        keyExtractor={f => f}
        showsHorizontalScrollIndicator={false}
        style={s.chipList}
        contentContainerStyle={{ paddingHorizontal: 12, paddingRight: 20, paddingVertical: 8 }}
        renderItem={({ item: f }) => (
          <Pressable onPress={() => setFilter(f)} style={[s.chip, filter === f && s.chipActive]}>
            <Text style={[s.chipText, filter === f && { color: '#fff' }]}>
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
              {f === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
            </Text>
          </Pressable>
        )}
      />

      {/* Payout list */}
      <FlatList
        data={displayed}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <PayoutCard
            item={item}
            onManualPaid={markPaid}
            onChapaPayout={setBankPickerPayout}
            busy={busyId === item.id}
            theme={theme}
          />
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh}
            tintColor={theme.primary} colors={[theme.primary]} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="📤"
            title={filter !== 'all' ? `No ${filter} payouts` : 'No payouts yet'}
            subtitle="Payout schedule is managed from each equb's rotation."
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      />

      {/* Bank picker modal for Chapa payout */}
      <BankPickerModal
        visible={!!bankPickerPayout}
        payout={bankPickerPayout}
        onConfirm={handleChapaConfirm}
        onCancel={() => setBankPickerPayout(null)}
        theme={theme}
      />
    </View>
  );
}

const styles = (theme) => StyleSheet.create({
  screen:        { flex: 1, backgroundColor: theme.bg },
  successBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: theme.success + '22', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.success + '44' },
  successText:   { color: theme.success, fontWeight: '700', fontSize: 13, flex: 1 },
  summaryRow:    { flexDirection: 'row', gap: 8, padding: 12 },
  summaryCard:   { flex: 1, backgroundColor: theme.card, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: theme.border },
  summaryVal:    { color: theme.text, fontWeight: '900', fontSize: 20 },
  summaryLbl:    { color: theme.textMuted, fontSize: 10, marginTop: 2 },
  chipList:      { flexGrow: 0 },
  chip:          { backgroundColor: theme.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginRight: 6, borderWidth: 1, borderColor: theme.border },
  chipActive:    { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText:      { color: theme.textMuted, fontSize: 12, fontWeight: '700' },
});
