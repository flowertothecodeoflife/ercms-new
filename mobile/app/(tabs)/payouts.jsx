/**
 * Payouts tab — treasurer role.
 * Shows rotation-scheduled payouts; treasurer can mark as paid.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, Pressable, Alert,
  RefreshControl, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useTheme } from '../../src/lib/theme';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';
import StatusBadge from '../../src/components/StatusBadge';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

const STATUS_FILTERS = ['all', 'pending', 'paid', 'cancelled'];

function PayoutCard({ item, onMarkPaid, busy, theme }) {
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
          <Text style={s.round}>Round {item.round ?? '—'}  ·  {item.scheduled_date || item.payout_date || '—'}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <Text style={s.amount}>{fmtETB(item.amount)}</Text>
          <StatusBadge status={item.status} />
        </View>
      </View>

      {item.status === 'pending' && (
        <Pressable
          style={[s.payBtn, busy && { opacity: 0.6 }]}
          onPress={() => onMarkPaid(item.id)}
          disabled={busy}
        >
          {busy
            ? <ActivityIndicator size="small" color="#fff" />
            : <Text style={s.payBtnText}>Mark as Paid</Text>}
        </Pressable>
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
  payBtn:    { backgroundColor: t.success, borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 10 },
  payBtnText:{ color: '#fff', fontWeight: '800', fontSize: 13 },
});

export default function PayoutsTab() {
  const theme = useTheme();
  const s = styles(theme);

  const [payouts, setPayouts]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]         = useState('all');
  const [busyId, setBusyId]         = useState(null);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/payouts/').then(r => r.data));
    setPayouts(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const markPaid = (id) => {
    Alert.alert(
      'Confirm Payout',
      'Mark this payout as paid? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: async () => {
          setBusyId(id);
          const res = await safe(() =>
            api.patch(`/payouts/${id}/mark-paid/`).then(r => r.data)
          );
          if (res) {
            setPayouts(prev => prev.map(p => p.id === id ? { ...p, status: 'paid' } : p));
          } else {
            Alert.alert('Action failed. Please try again.');
          }
          setBusyId(null);
        }},
      ]
    );
  };

  const displayed = filter === 'all' ? payouts : payouts.filter(p => p.status === filter);

  const pendingCount = payouts.filter(p => p.status === 'pending').length;
  const totalPaid    = payouts.filter(p => p.status === 'paid').reduce((sum, p) => sum + Number(p.amount || 0), 0);

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <AppHeader title="Payouts" />

      {/* Summary row */}
      <View style={s.summaryRow}>
        <View style={s.summaryCard}>
          <Text style={s.summaryVal}>{pendingCount}</Text>
          <Text style={s.summaryLbl}>Pending</Text>
        </View>
        <View style={s.summaryCard}>
          <Text style={s.summaryVal}>{payouts.filter(p => p.status === 'paid').length}</Text>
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

      <FlatList
        data={displayed}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <PayoutCard
            item={item}
            onMarkPaid={markPaid}
            busy={busyId === item.id}
            theme={theme}
          />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="📤"
            title={filter !== 'all' ? `No ${filter} payouts` : 'No payouts yet'}
            subtitle="Payout schedule is managed from each equb's rotation."
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </View>
  );
}

const styles = (theme) => StyleSheet.create({
  screen:      { flex: 1, backgroundColor: theme.bg },
  summaryRow:  { flexDirection: 'row', gap: 8, padding: 12 },
  summaryCard: { flex: 1, backgroundColor: theme.card, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: theme.border },
  summaryVal:  { color: theme.text, fontWeight: '900', fontSize: 20 },
  summaryLbl:  { color: theme.textMuted, fontSize: 10, marginTop: 2 },
  chipList:    { flexGrow: 0 },
  chip:        { backgroundColor: theme.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginRight: 6, borderWidth: 1, borderColor: theme.border },
  chipActive:  { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText:    { color: theme.textMuted, fontSize: 12, fontWeight: '700' },
});
