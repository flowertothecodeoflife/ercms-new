/**
 * Contributions tab — treasurer role.
 * Shows all contributions with status filters; treasurer can verify or flag.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, Pressable, TextInput, Alert,
  RefreshControl, StyleSheet, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';
import StatusBadge from '../../src/components/StatusBadge';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

const STATUS_FILTERS = ['all', 'submitted', 'verified', 'failed', 'pending'];

function ContribCard({ item, onVerify, onFlag, busy, theme }) {
  const s = cardStyles(theme);
  return (
    <View style={s.card}>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={s.name} numberOfLines={1}>
            {item.user_full_name || item.user_name || `User #${item.user}`}
          </Text>
          <Text style={s.meta}>
            {item.equb_name || `Equb #${item.equb}`}  ·  {item.period_label || '—'}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={s.amount}>{fmtETB(item.amount)}</Text>
          <StatusBadge status={item.status} />
        </View>
      </View>

      {item.payment_method && (
        <Text style={s.method}>via {item.payment_method}</Text>
      )}
      {item.transaction_ref && (
        <Text style={s.ref}>Ref: {item.transaction_ref}</Text>
      )}

      {/* Treasurer actions: only for 'submitted' */}
      {item.status === 'submitted' && (
        <View style={s.actions}>
          <Pressable
            style={[s.btn, s.btnVerify, busy && { opacity: 0.6 }]}
            onPress={() => onVerify(item.id)}
            disabled={busy}
          >
            {busy
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={s.btnText}>✓ Verify</Text>}
          </Pressable>
          <Pressable
            style={[s.btn, s.btnFlag, busy && { opacity: 0.6 }]}
            onPress={() => onFlag(item.id)}
            disabled={busy}
          >
            <Text style={s.btnText}>✕ Flag</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
const cardStyles = (t) => StyleSheet.create({
  card:      { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  top:       { flexDirection: 'row', alignItems: 'flex-start' },
  name:      { color: t.text, fontWeight: '800', fontSize: 14 },
  meta:      { color: t.textMuted, fontSize: 12, marginTop: 2 },
  amount:    { color: t.primary, fontWeight: '900', fontSize: 16 },
  method:    { color: t.textMuted, fontSize: 11, marginTop: 6 },
  ref:       { color: t.textMuted, fontSize: 11, fontFamily: 'monospace' },
  actions:   { flexDirection: 'row', gap: 8, marginTop: 10 },
  btn:       { flex: 1, borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  btnVerify: { backgroundColor: '#2fbf71' },
  btnFlag:   { backgroundColor: '#e5484d' },
  btnText:   { color: '#fff', fontWeight: '800', fontSize: 13 },
});

export default function ContributionsTab() {
  const theme = useTheme();
  const s = styles(theme);

  const [contribs, setContribs]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]         = useState('all');
  const [search, setSearch]         = useState('');
  const [busyId, setBusyId]         = useState(null);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/contributions/').then(r => r.data));
    setContribs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const verify = async (id) => {
    setBusyId(id);
    const res = await safe(() => api.patch(`/contributions/${id}/verify/`).then(r => r.data));
    if (res) {
      setContribs(prev => prev.map(c => c.id === id ? { ...c, status: 'verified' } : c));
    } else {
      Alert.alert('Verification failed. Please try again.');
    }
    setBusyId(null);
  };

  const flag = (id) => {
    Alert.alert(
      'Flag Contribution',
      'Mark this contribution as failed?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Flag as Failed', style: 'destructive', onPress: async () => {
          setBusyId(id);
          const res = await safe(() => api.patch(`/contributions/${id}/flag/`).then(r => r.data));
          if (res) {
            setContribs(prev => prev.map(c => c.id === id ? { ...c, status: 'failed' } : c));
          } else {
            Alert.alert('Action failed. Please try again.');
          }
          setBusyId(null);
        }},
      ]
    );
  };

  const displayed = contribs.filter(c => {
    if (filter !== 'all' && c.status !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (c.user_full_name || c.user_name || '').toLowerCase().includes(q) ||
        (c.equb_name || '').toLowerCase().includes(q) ||
        (c.transaction_ref || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pendingCount = contribs.filter(c => c.status === 'submitted').length;

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <AppHeader title="Contributions" />

      {/* Summary banner */}
      {pendingCount > 0 && (
        <View style={s.banner}>
          <Ionicons name="time-outline" size={16} color={theme.warning} />
          <Text style={s.bannerText}>
            {pendingCount} contribution{pendingCount > 1 ? 's' : ''} awaiting verification
          </Text>
        </View>
      )}

      {/* Search */}
      <View style={s.searchRow}>
        <Ionicons name="search-outline" size={15} color={theme.textMuted} style={{ marginRight: 6 }} />
        <TextInput
          style={s.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name, equb, ref…"
          placeholderTextColor={theme.textMuted}
          autoCorrect={false}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={15} color={theme.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {/* Status filter chips */}
      <FlatList
        horizontal
        data={STATUS_FILTERS}
        keyExtractor={f => f}
        showsHorizontalScrollIndicator={false}
        style={s.chipList}
        contentContainerStyle={{ paddingHorizontal: 12, paddingRight: 20 }}
        renderItem={({ item: f }) => (
          <Pressable onPress={() => setFilter(f)} style={[s.chip, filter === f && s.chipActive]}>
            <Text style={[s.chipText, filter === f && { color: '#fff' }]}>
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
              {f === 'submitted' && pendingCount > 0 ? ` (${pendingCount})` : ''}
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
            onVerify={verify}
            onFlag={flag}
            busy={busyId === item.id}
            theme={theme}
          />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="💵"
            title={search || filter !== 'all' ? 'No matching contributions' : 'No contributions yet'}
            subtitle="Contributions from all equbs appear here."
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24, paddingTop: 4 }}
      />
    </View>
  );
}

const styles = (theme) => StyleSheet.create({
  screen:      { flex: 1, backgroundColor: theme.bg },
  banner:      { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: theme.warning + '22', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.warning + '44' },
  bannerText:  { color: theme.warning, fontWeight: '700', fontSize: 13 },
  searchRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card, borderRadius: 12, marginHorizontal: 12, marginTop: 10, marginBottom: 6, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: theme.border },
  searchInput: { flex: 1, color: theme.text, fontSize: 14 },
  chipList:    { flexGrow: 0, marginBottom: 8 },
  chip:        { backgroundColor: theme.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginRight: 6, borderWidth: 1, borderColor: theme.border },
  chipActive:  { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText:    { color: theme.textMuted, fontSize: 12, fontWeight: '700' },
});
