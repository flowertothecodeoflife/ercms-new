/**
 * Audit Log tab — auditor role.
 * Shows immutable log of system actions: who did what, when.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, Pressable, TextInput,
  RefreshControl, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };

const ACTION_COLORS = {
  create: '#2fbf71',
  update: '#5b8dee',
  delete: '#e5484d',
  approve: '#2fbf71',
  reject: '#e5484d',
  suspend: '#f4a81d',
  login: '#6c63ff',
  logout: '#9aa0c3',
};

function getActionColor(action, theme) {
  if (!action) return theme.textMuted;
  const key = Object.keys(ACTION_COLORS).find(k => action.toLowerCase().includes(k));
  return key ? ACTION_COLORS[key] : theme.primary;
}

function LogRow({ item, theme }) {
  const s = rowStyles(theme);
  const color = getActionColor(item.action, theme);
  const ts = item.timestamp || item.created_at;
  return (
    <View style={s.row}>
      {/* Action badge */}
      <View style={[s.badge, { backgroundColor: color + '22' }]}>
        <Text style={[s.badgeText, { color }]} numberOfLines={1}>
          {item.action || 'action'}
        </Text>
      </View>

      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={s.actor} numberOfLines={1}>
          {item.actor_name || item.user_name || `User #${item.actor || item.user}`}
        </Text>
        {item.target_repr ? (
          <Text style={s.target} numberOfLines={1}>→ {item.target_repr}</Text>
        ) : null}
        {item.detail ? (
          <Text style={s.detail} numberOfLines={2}>{item.detail}</Text>
        ) : null}
      </View>

      <Text style={s.time} numberOfLines={2}>
        {ts ? new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
        {'\n'}
        {ts ? new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : ''}
      </Text>
    </View>
  );
}
const rowStyles = (t) => StyleSheet.create({
  row:       { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  badge:     { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, minWidth: 70, alignItems: 'center', marginTop: 2 },
  badgeText: { fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },
  actor:     { color: t.text, fontWeight: '700', fontSize: 13 },
  target:    { color: t.primary, fontSize: 12, marginTop: 1 },
  detail:    { color: t.textMuted, fontSize: 11, marginTop: 2, lineHeight: 16 },
  time:      { color: t.textMuted, fontSize: 10, textAlign: 'right', marginLeft: 8, lineHeight: 15 },
});

const ACTION_FILTERS = ['all', 'create', 'update', 'delete', 'approve', 'reject', 'suspend'];

export default function AuditLogTab() {
  const theme = useTheme();
  const s = styles(theme);

  const [logs, setLogs]             = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState('');
  const [filter, setFilter]         = useState('all');

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/audit-log/').then(r => r.data));
    setLogs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const displayed = logs.filter(item => {
    if (filter !== 'all' && !(item.action || '').toLowerCase().includes(filter)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (item.action || '').toLowerCase().includes(q) ||
        (item.actor_name || item.user_name || '').toLowerCase().includes(q) ||
        (item.target_repr || '').toLowerCase().includes(q) ||
        (item.detail || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <AppHeader title="Audit Log" />

      {/* Search */}
      <View style={s.searchRow}>
        <Ionicons name="search-outline" size={15} color={theme.textMuted} style={{ marginRight: 6 }} />
        <TextInput
          style={s.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search log entries…"
          placeholderTextColor={theme.textMuted}
          autoCorrect={false}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={15} color={theme.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {/* Action filter chips */}
      <FlatList
        horizontal
        data={ACTION_FILTERS}
        keyExtractor={f => f}
        showsHorizontalScrollIndicator={false}
        style={s.chipList}
        contentContainerStyle={{ paddingHorizontal: 12, paddingRight: 20 }}
        renderItem={({ item: f }) => (
          <Pressable
            onPress={() => setFilter(f)}
            style={[s.chip, filter === f && s.chipActive]}
          >
            <Text style={[s.chipText, filter === f && { color: '#fff' }]}>
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </Pressable>
        )}
      />

      <Text style={s.count}>{displayed.length} entr{displayed.length === 1 ? 'y' : 'ies'}</Text>

      <FlatList
        data={displayed}
        keyExtractor={(item, i) => `${item.id ?? i}`}
        renderItem={({ item }) => <LogRow item={item} theme={theme} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="📋"
            title={search || filter !== 'all' ? 'No matching entries' : 'Audit log is empty'}
            subtitle="All system actions are recorded here."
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
  searchRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card, borderRadius: 12, marginHorizontal: 12, marginTop: 10, marginBottom: 6, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: theme.border },
  searchInput: { flex: 1, color: theme.text, fontSize: 14 },
  chipList:    { flexGrow: 0, marginBottom: 6 },
  chip:        { backgroundColor: theme.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginRight: 6, borderWidth: 1, borderColor: theme.border },
  chipActive:  { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText:    { color: theme.textMuted, fontSize: 12, fontWeight: '700' },
  count:       { color: theme.textMuted, fontSize: 11, paddingHorizontal: 14, marginBottom: 4 },
});
