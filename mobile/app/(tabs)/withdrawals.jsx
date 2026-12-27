/**
 * Withdrawals tab — organizer role.
 * Shows withdrawal requests from members; organizer can approve or reject.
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

const STATUS_FILTERS = ['all', 'pending', 'approved', 'rejected'];

function WithdrawalCard({ item, onReview, busy, theme }) {
  const s = cardStyles(theme);
  return (
    <View style={s.card}>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={s.name} numberOfLines={1}>
            {item.user_full_name || item.user_name || `User #${item.user}`}
          </Text>
          <Text style={s.equb} numberOfLines={1}>
            {item.equb_name || `Equb #${item.equb}`}
          </Text>
          {item.reason ? (
            <Text style={s.reason} numberOfLines={2}>{item.reason}</Text>
          ) : null}
          <Text style={s.date}>{item.created_at ? new Date(item.created_at).toLocaleDateString() : '—'}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <Text style={s.amount}>{fmtETB(item.amount)}</Text>
          <StatusBadge status={item.status} />
        </View>
      </View>

      {item.status === 'pending' && (
        <View style={s.actions}>
          <Pressable
            style={[s.btn, s.btnApprove, busy && { opacity: 0.6 }]}
            onPress={() => onReview(item.id, 'approve')}
            disabled={busy}
          >
            {busy
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={s.btnText}>✓ Approve</Text>}
          </Pressable>
          <Pressable
            style={[s.btn, s.btnReject, busy && { opacity: 0.6 }]}
            onPress={() => onReview(item.id, 'reject')}
            disabled={busy}
          >
            <Text style={s.btnText}>✕ Reject</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
const cardStyles = (t) => StyleSheet.create({
  card:       { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  top:        { flexDirection: 'row', alignItems: 'flex-start' },
  name:       { color: t.text, fontWeight: '800', fontSize: 14 },
  equb:       { color: t.textMuted, fontSize: 12, marginTop: 2 },
  reason:     { color: t.textMuted, fontSize: 12, marginTop: 4, fontStyle: 'italic', lineHeight: 17 },
  date:       { color: t.textMuted, fontSize: 11, marginTop: 4 },
  amount:     { color: t.primary, fontWeight: '900', fontSize: 18 },
  actions:    { flexDirection: 'row', gap: 8, marginTop: 10 },
  btn:        { flex: 1, borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  btnApprove: { backgroundColor: '#2fbf71' },
  btnReject:  { backgroundColor: '#e5484d' },
  btnText:    { color: '#fff', fontWeight: '800', fontSize: 13 },
});

export default function WithdrawalsTab() {
  const theme = useTheme();
  const s = styles(theme);

  const [items, setItems]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]         = useState('all');
  const [busyId, setBusyId]         = useState(null);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/withdrawals/').then(r => r.data));
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const review = (id, action) => {
    const label = action === 'approve' ? 'Approve' : 'Reject';
    Alert.alert(
      `${label} Withdrawal`,
      `Are you sure you want to ${action} this withdrawal request?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: label, style: action === 'reject' ? 'destructive' : 'default', onPress: async () => {
          setBusyId(id);
          const res = await safe(() =>
            api.post(`/withdrawals/${id}/review/`, { action }).then(r => r.data)
          );
          if (res) {
            const newStatus = action === 'approve' ? 'approved' : 'rejected';
            setItems(prev => prev.map(w => w.id === id ? { ...w, status: newStatus } : w));
          } else {
            Alert.alert('Action failed. Please try again.');
          }
          setBusyId(null);
        }},
      ]
    );
  };

  const displayed = filter === 'all' ? items : items.filter(w => w.status === filter);
  const pendingCount = items.filter(w => w.status === 'pending').length;

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <AppHeader />

      {pendingCount > 0 && (
        <View style={s.banner}>
          <Text style={s.bannerText}>
            {pendingCount} withdrawal{pendingCount > 1 ? 's' : ''} awaiting your review
          </Text>
        </View>
      )}

      {/* Filter chips */}
      <FlatList
        horizontal
        data={STATUS_FILTERS}
        keyExtractor={f => f}
        showsHorizontalScrollIndicator={false}
        style={s.chipList}
        contentContainerStyle={{ paddingHorizontal: 12, paddingRight: 20, paddingVertical: 10 }}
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
          <WithdrawalCard
            item={item}
            onReview={review}
            busy={busyId === item.id}
            theme={theme}
          />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="💸"
            title={filter !== 'all' ? `No ${filter} requests` : 'No withdrawal requests'}
            subtitle="Withdrawal requests from members will appear here."
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </View>
  );
}

const styles = (theme) => StyleSheet.create({
  screen:    { flex: 1, backgroundColor: theme.bg },
  banner:    { backgroundColor: theme.warning + '22', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.warning + '44' },
  bannerText:{ color: theme.warning, fontWeight: '700', fontSize: 13 },
  chipList:  { flexGrow: 0 },
  chip:      { backgroundColor: theme.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginRight: 6, borderWidth: 1, borderColor: theme.border },
  chipActive:{ backgroundColor: theme.primary, borderColor: theme.primary },
  chipText:  { color: theme.textMuted, fontSize: 12, fontWeight: '700' },
});
