/**
 * Notifications tab — Phase 2 (basic list with mark-read).
 * Full Phase 4 version adds pull-to-refresh + per-item action links.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, Pressable, RefreshControl, StyleSheet,
} from 'react-native';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import api from '../../src/lib/api';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };

function NotifRow({ item, onMarkRead, theme }) {
  const s = rowStyles(theme);
  return (
    <Pressable style={[s.row, !item.is_read && s.unread]} onPress={() => !item.is_read && onMarkRead(item.id)}>
      <View style={[s.dot, item.is_read && { backgroundColor: 'transparent' }]} />
      <View style={{ flex: 1 }}>
        <Text style={s.title} numberOfLines={1}>{item.title}</Text>
        <Text style={s.msg} numberOfLines={2}>{item.message}</Text>
        <Text style={s.time}>{new Date(item.created_at).toLocaleString()}</Text>
      </View>
    </Pressable>
  );
}
const rowStyles = (theme) => StyleSheet.create({
  row:    { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: theme.border },
  unread: { backgroundColor: `${theme.primary}11` },
  dot:    { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.primary, marginTop: 5, flexShrink: 0 },
  title:  { color: theme.text, fontWeight: '700', fontSize: 13 },
  msg:    { color: theme.textMuted, fontSize: 12, marginTop: 2, lineHeight: 17 },
  time:   { color: theme.textMuted, fontSize: 11, marginTop: 4 },
});

export default function NotificationsTab() {
  const theme = useTheme();
  const { user } = useAuth();
  const s = listStyles(theme);

  const [items, setItems]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const load = useCallback(async () => {
    const params = unreadOnly ? { unread: 'true' } : {};
    const data = await safe(() => api.get('/notifications/', { params }).then(r => r.data));
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }, [unreadOnly]);

  useEffect(() => { setLoading(true); load(); }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const markRead = async (id) => {
    await safe(() => api.patch(`/notifications/${id}/read/`));
    setItems(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAllRead = async () => {
    await safe(() => api.post('/notifications/read-all/'));
    setItems(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <View style={s.header}>
        <Text style={s.title}>Notifications</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={() => setUnreadOnly(p => !p)} style={[s.chip, unreadOnly && s.chipActive]}>
            <Text style={[s.chipText, unreadOnly && { color: '#fff' }]}>Unread</Text>
          </Pressable>
          <Pressable onPress={markAllRead} style={s.chip}>
            <Text style={s.chipText}>Mark all read</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={items}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => <NotifRow item={item} onMarkRead={markRead} theme={theme} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={
          <EmptyState icon="🔔" title={unreadOnly ? 'All caught up!' : 'No notifications'} subtitle="Notifications appear here when there is activity in your Equbs." />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
const listStyles = (theme) => StyleSheet.create({
  screen:       { flex: 1, backgroundColor: theme.bg },
  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingTop: 50, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: theme.border },
  title:        { color: theme.text, fontWeight: '900', fontSize: 20 },
  chip:         { backgroundColor: theme.cardAlt, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: theme.border },
  chipActive:   { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText:     { color: theme.textMuted, fontSize: 12, fontWeight: '600' },
});
