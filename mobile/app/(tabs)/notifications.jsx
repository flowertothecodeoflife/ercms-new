/**
 * Notifications tab — all roles except admin.
 *
 * Phase 6 addition: subscribes to DeviceEventEmitter 'ercms_notification'
 * (emitted by _layout.jsx foreground listener) so the list auto-refreshes
 * when a push arrives while the user is on this tab.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, FlatList, Pressable, RefreshControl, StyleSheet,
  DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';

// Must match the constant exported from _layout.jsx
const NOTIF_REFRESH_EVENT = 'ercms_notification';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };

// ─────────────────────────────────────────────────────────────────────────────
// Single notification row
// ─────────────────────────────────────────────────────────────────────────────
function NotifRow({ item, onMarkRead, theme }) {
  const s = rowStyles(theme);
  return (
    <Pressable
      style={[s.row, !item.is_read && s.unread]}
      onPress={() => !item.is_read && onMarkRead(item.id)}
      android_ripple={{ color: theme.border }}
    >
      <View style={[s.dot, item.is_read && { backgroundColor: 'transparent' }]} />
      <View style={{ flex: 1 }}>
        <Text style={s.title} numberOfLines={1}>{item.title}</Text>
        <Text style={s.msg}   numberOfLines={2}>{item.message}</Text>
        <Text style={s.time}>{new Date(item.created_at).toLocaleString()}</Text>
      </View>
      {!item.is_read && (
        <Ionicons name="ellipse" size={8} color={theme.primary} style={{ marginTop: 4, flexShrink: 0 }} />
      )}
    </Pressable>
  );
}

const rowStyles = (t) => StyleSheet.create({
  row:    { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  unread: { backgroundColor: `${t.primary}11` },
  dot:    { width: 8, height: 8, borderRadius: 4, backgroundColor: t.primary, marginTop: 5, flexShrink: 0 },
  title:  { color: t.text, fontWeight: '700', fontSize: 13 },
  msg:    { color: t.textMuted, fontSize: 12, marginTop: 2, lineHeight: 17 },
  time:   { color: t.textMuted, fontSize: 11, marginTop: 4 },
});

// ─────────────────────────────────────────────────────────────────────────────
// Main screen
// ─────────────────────────────────────────────────────────────────────────────
export default function NotificationsTab() {
  const theme = useTheme();
  const { user } = useAuth();
  const s = listStyles(theme);

  const [items, setItems]             = useState([]);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [unreadOnly, setUnreadOnly]   = useState(false);
  const flatListRef                   = useRef(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const params = unreadOnly ? { unread: 'true' } : {};
    const data = await safe(() => api.get('/notifications/', { params }).then(r => r.data));
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }, [unreadOnly]);

  useEffect(() => { setLoading(true); load(); }, [load]);

  // ── Phase 6: auto-refresh when a push arrives while on this tab ────────────
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(NOTIF_REFRESH_EVENT, () => {
      // Silent reload — don't show spinner, just update the list
      load(true).then(() => {
        // Scroll to top so the new notification is visible
        flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
      });
    });
    return () => sub.remove();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const markRead = async (id) => {
    await safe(() => api.patch(`/notifications/${id}/read/`));
    setItems(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAllRead = async () => {
    await safe(() => api.post('/notifications/read-all/'));
    setItems(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const unreadCount = items.filter(n => !n.is_read).length;

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <AppHeader title="Notifications" />

      {/* Toolbar: unread filter + mark all read */}
      <View style={s.toolbar}>
        <Pressable
          onPress={() => setUnreadOnly(p => !p)}
          style={[s.chip, unreadOnly && s.chipActive]}
        >
          <Text style={[s.chipText, unreadOnly && { color: '#fff' }]}>
            Unread{unreadCount > 0 ? ` (${unreadCount})` : ''}
          </Text>
        </Pressable>

        {unreadCount > 0 && (
          <Pressable onPress={markAllRead} style={s.chip}>
            <Text style={s.chipText}>Mark all read</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        ref={flatListRef}
        data={items}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <NotifRow item={item} onMarkRead={markRead} theme={theme} />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="🔔"
            title={unreadOnly ? 'All caught up!' : 'No notifications'}
            subtitle="Notifications appear here when there is activity in your Equbs."
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </View>
  );
}

const listStyles = (t) => StyleSheet.create({
  screen:    { flex: 1, backgroundColor: t.bg },
  toolbar:   { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border },
  chip:      { backgroundColor: t.cardAlt, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: t.border },
  chipActive:{ backgroundColor: t.primary, borderColor: t.primary },
  chipText:  { color: t.textMuted, fontSize: 12, fontWeight: '700' },
});
