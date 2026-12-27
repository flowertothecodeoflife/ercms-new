/**
 * Pay tab — member role.
 * Shows the member's equb contribution schedule and lets them
 * submit a contribution (Chapa / M-Pesa — Phase 3 stubs).
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, Pressable, Alert,
  RefreshControl, StyleSheet, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';
import StatusBadge from '../../src/components/StatusBadge';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

function ContribCard({ item, onPay, busy, theme }) {
  const s = cardStyles(theme);
  const isPending  = item.status === 'pending' || !item.status;
  const isVerified = item.status === 'verified';

  return (
    <View style={s.card}>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={s.equbName} numberOfLines={1}>{item.equb_name || `Equb #${item.equb}`}</Text>
          <Text style={s.period}>{item.period_label || `Period ${item.period ?? '—'}`}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={s.amount}>{fmtETB(item.amount)}</Text>
          <StatusBadge status={item.status || 'pending'} />
        </View>
      </View>

      {item.due_date && (
        <Text style={s.due}>Due: {item.due_date}</Text>
      )}

      {/* Pay button — only for pending items */}
      {isPending && (
        <Pressable
          style={[s.payBtn, busy && { opacity: 0.6 }]}
          onPress={() => onPay(item)}
          disabled={busy}
        >
          {busy
            ? <ActivityIndicator size="small" color="#fff" />
            : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="card-outline" size={16} color="#fff" />
                <Text style={s.payBtnText}>Pay Now</Text>
              </View>
            )}
        </Pressable>
      )}
    </View>
  );
}
const cardStyles = (t) => StyleSheet.create({
  card:       { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  top:        { flexDirection: 'row', alignItems: 'flex-start' },
  equbName:   { color: t.text, fontWeight: '800', fontSize: 14 },
  period:     { color: t.textMuted, fontSize: 12, marginTop: 2 },
  amount:     { color: t.primary, fontWeight: '900', fontSize: 18 },
  due:        { color: t.warning, fontSize: 12, marginTop: 6 },
  payBtn:     { backgroundColor: t.primary, borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 10, flexDirection: 'row', justifyContent: 'center' },
  payBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});

// Payment method picker modal placeholder
function PaymentSheet({ item, onClose, onConfirm, theme }) {
  const s = sheetStyles(theme);
  const methods = [
    { id: 'chapa',  label: 'Chapa',   icon: '💳', note: 'Credit / Debit card via Chapa' },
    { id: 'mpesa',  label: 'M-Pesa',  icon: '📱', note: 'Mobile money via Safaricom' },
    { id: 'manual', label: 'Manual',  icon: '🏦', note: 'Bank transfer — submit receipt' },
  ];

  return (
    <View style={s.overlay}>
      <View style={s.sheet}>
        <Text style={s.title}>Pay {fmtETB(item.amount)}</Text>
        <Text style={s.subtitle}>{item.equb_name}  ·  {item.period_label}</Text>

        {methods.map(m => (
          <Pressable key={m.id} style={s.methodRow} onPress={() => onConfirm(item, m.id)}>
            <Text style={s.methodIcon}>{m.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.methodLabel}>{m.label}</Text>
              <Text style={s.methodNote}>{m.note}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </Pressable>
        ))}

        <Pressable onPress={onClose} style={s.cancel}>
          <Text style={{ color: theme.textMuted, fontSize: 14, fontWeight: '700' }}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}
const sheetStyles = (t) => StyleSheet.create({
  overlay:     { position: 'absolute', inset: 0, backgroundColor: '#00000080', justifyContent: 'flex-end', zIndex: 100 },
  sheet:       { backgroundColor: t.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 36 },
  title:       { color: t.text, fontWeight: '900', fontSize: 20, marginBottom: 2 },
  subtitle:    { color: t.textMuted, fontSize: 13, marginBottom: 16 },
  methodRow:   { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderTopWidth: 1, borderTopColor: t.border },
  methodIcon:  { fontSize: 24, marginRight: 14 },
  methodLabel: { color: t.text, fontWeight: '800', fontSize: 15 },
  methodNote:  { color: t.textMuted, fontSize: 12, marginTop: 1 },
  cancel:      { marginTop: 14, alignItems: 'center', paddingVertical: 12 },
});

export default function PayTab() {
  const theme = useTheme();
  const { user } = useAuth();
  const s = styles(theme);

  const [contribs, setContribs]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected]     = useState(null); // item being paid
  const [busyId, setBusyId]         = useState(null);
  const [filter, setFilter]         = useState('pending');

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/contributions/', { params: { my: true } }).then(r => r.data));
    setContribs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const confirmPay = async (item, method) => {
    setSelected(null);
    setBusyId(item.id);

    // Phase 3: redirect to Chapa/MPesa checkout URL.
    // For now we submit a manual contribution record.
    if (method === 'chapa' || method === 'mpesa') {
      Alert.alert(
        `${method === 'chapa' ? 'Chapa' : 'M-Pesa'} payment`,
        'Online payment integration coming in Phase 3.\n\nFor now, please use Manual transfer.',
        [{ text: 'OK' }]
      );
      setBusyId(null);
      return;
    }

    // Manual — create contribution record with status 'submitted'
    const res = await safe(() =>
      api.post('/contributions/', {
        equb: item.equb,
        amount: item.amount,
        period: item.period,
        payment_method: 'manual',
      }).then(r => r.data)
    );
    if (res) {
      Alert.alert('Receipt submitted!', 'Your contribution has been submitted for verification by the treasurer.');
      load();
    } else {
      Alert.alert('Submission failed', 'Please try again or contact your organizer.');
    }
    setBusyId(null);
  };

  const displayed = filter === 'all'
    ? contribs
    : contribs.filter(c => (c.status || 'pending') === filter);

  const pendingCount = contribs.filter(c => !c.status || c.status === 'pending').length;
  const totalPaid    = contribs.filter(c => c.status === 'verified').reduce((sum, c) => sum + Number(c.amount || 0), 0);

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <AppHeader />

      {/* Summary */}
      <View style={s.summaryRow}>
        <View style={s.sumCard}>
          <Text style={s.sumVal}>{pendingCount}</Text>
          <Text style={s.sumLbl}>Due</Text>
        </View>
        <View style={s.sumCard}>
          <Text style={s.sumVal}>{contribs.filter(c => c.status === 'submitted').length}</Text>
          <Text style={s.sumLbl}>Submitted</Text>
        </View>
        <View style={[s.sumCard, { flex: 2 }]}>
          <Text style={[s.sumVal, { color: theme.success }]}>{fmtETB(totalPaid)}</Text>
          <Text style={s.sumLbl}>Total Verified</Text>
        </View>
      </View>

      {/* Filter chips */}
      <FlatList
        horizontal
        data={['pending', 'submitted', 'verified', 'failed', 'all']}
        keyExtractor={f => f}
        showsHorizontalScrollIndicator={false}
        style={s.chipList}
        contentContainerStyle={{ paddingHorizontal: 12, paddingRight: 20, paddingVertical: 8 }}
        renderItem={({ item: f }) => (
          <Pressable onPress={() => setFilter(f)} style={[s.chip, filter === f && s.chipActive]}>
            <Text style={[s.chipText, filter === f && { color: '#fff' }]}>
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </Pressable>
        )}
      />

      <FlatList
        data={displayed}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <ContribCard
            item={item}
            onPay={setSelected}
            busy={busyId === item.id}
            theme={theme}
          />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="💳"
            title={filter !== 'all' ? `No ${filter} contributions` : 'No contributions found'}
            subtitle="Your equb contribution schedule will appear here."
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      />

      {/* Payment bottom sheet */}
      {selected && (
        <PaymentSheet
          item={selected}
          theme={theme}
          onClose={() => setSelected(null)}
          onConfirm={confirmPay}
        />
      )}
    </View>
  );
}

const styles = (theme) => StyleSheet.create({
  screen:    { flex: 1, backgroundColor: theme.bg },
  summaryRow:{ flexDirection: 'row', gap: 8, padding: 12 },
  sumCard:   { flex: 1, backgroundColor: theme.card, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: theme.border },
  sumVal:    { color: theme.text, fontWeight: '900', fontSize: 20 },
  sumLbl:    { color: theme.textMuted, fontSize: 10, marginTop: 2 },
  chipList:  { flexGrow: 0 },
  chip:      { backgroundColor: theme.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginRight: 6, borderWidth: 1, borderColor: theme.border },
  chipActive:{ backgroundColor: theme.primary, borderColor: theme.primary },
  chipText:  { color: theme.textMuted, fontSize: 12, fontWeight: '700' },
});
