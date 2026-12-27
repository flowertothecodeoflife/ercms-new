/**
 * Administration tab — admin role only.
 * Shows: Users list with role badges, quick role-change, equb overview counts.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, Pressable, RefreshControl,
  TextInput, Alert, StyleSheet, ActivityIndicator,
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

const ROLE_COLORS = {
  admin: '#6c63ff',
  organizer: '#2fbf71',
  treasurer: '#f4a81d',
  member: '#5b8dee',
  auditor: '#e5484d',
};

const ALL_ROLES = ['member', 'organizer', 'treasurer', 'auditor', 'admin'];

function UserRow({ item, onChangeRole, theme }) {
  const s = rowStyles(theme);
  const roleColor = ROLE_COLORS[item.role] || theme.textMuted;

  return (
    <View style={s.row}>
      {/* Avatar initials */}
      <View style={[s.avatar, { backgroundColor: roleColor + '22' }]}>
        <Text style={[s.avatarText, { color: roleColor }]}>
          {(item.first_name?.[0] || item.username?.[0] || '?').toUpperCase()}
        </Text>
      </View>

      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={s.name} numberOfLines={1}>
          {item.first_name && item.last_name
            ? `${item.first_name} ${item.last_name}`
            : item.username}
        </Text>
        <Text style={s.email} numberOfLines={1}>{item.email}</Text>
      </View>

      {/* Role pill — tap to cycle */}
      <Pressable
        onPress={() => onChangeRole(item)}
        style={[s.rolePill, { backgroundColor: roleColor + '22', borderColor: roleColor }]}
        hitSlop={8}
      >
        <Text style={[s.roleText, { color: roleColor }]}>{item.role}</Text>
      </Pressable>
    </View>
  );
}

const rowStyles = (theme) => StyleSheet.create({
  row:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: theme.border },
  avatar:     { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '900' },
  name:       { color: theme.text, fontWeight: '700', fontSize: 14 },
  email:      { color: theme.textMuted, fontSize: 12, marginTop: 1 },
  rolePill:   { borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  roleText:   { fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },
});

export default function AdministrationTab() {
  const theme = useTheme();
  const { user: me } = useAuth();
  const s = styles(theme);

  const [users, setUsers]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState('');
  const [stats, setStats]           = useState(null);
  const [savingId, setSavingId]     = useState(null);

  const load = useCallback(async () => {
    const [usersData, overview] = await Promise.all([
      safe(() => api.get('/admin/users/').then(r => r.data)),
      safe(() => api.get('/reports/system-overview/').then(r => r.data)),
    ]);
    setUsers(Array.isArray(usersData) ? usersData : []);
    setStats(overview);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleChangeRole = (targetUser) => {
    if (targetUser.id === me?.id) {
      Alert.alert('Cannot change your own role.');
      return;
    }
    Alert.alert(
      'Change Role',
      `Select a new role for ${targetUser.username}:`,
      ALL_ROLES.filter(r => r !== targetUser.role).map(r => ({
        text: r.charAt(0).toUpperCase() + r.slice(1),
        onPress: async () => {
          setSavingId(targetUser.id);
          const res = await safe(() =>
            api.patch(`/admin/users/${targetUser.id}/`, { role: r }).then(r2 => r2.data)
          );
          setSavingId(null);
          if (res) {
            setUsers(prev => prev.map(u => u.id === targetUser.id ? { ...u, role: r } : u));
          } else {
            Alert.alert('Failed to update role.');
          }
        },
      })).concat([{ text: 'Cancel', style: 'cancel' }])
    );
  };

  const displayed = users.filter(u => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (u.username || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.first_name || '').toLowerCase().includes(q) ||
      (u.last_name || '').toLowerCase().includes(q)
    );
  });

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <AppHeader />

      {/* Stats row */}
      {stats && (
        <View style={s.statsRow}>
          {[
            { label: 'Users', value: stats.users?.total ?? users.length, icon: '👥' },
            { label: 'Equbs', value: stats.equbs?.total ?? '—', icon: '🏦' },
            { label: 'Active', value: stats.equbs?.active ?? '—', icon: '✅' },
            { label: 'Members', value: stats.memberships?.approved ?? '—', icon: '🤝' },
          ].map(c => (
            <View key={c.label} style={s.statCard}>
              <Text style={s.statIcon}>{c.icon}</Text>
              <Text style={s.statVal}>{c.value ?? '—'}</Text>
              <Text style={s.statLbl}>{c.label}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Search */}
      <View style={s.searchRow}>
        <Ionicons name="search-outline" size={15} color={theme.textMuted} style={{ marginRight: 6 }} />
        <TextInput
          style={s.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search users…"
          placeholderTextColor={theme.textMuted}
          autoCorrect={false}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={15} color={theme.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <Text style={s.sectionTitle}>Users ({displayed.length})</Text>

      <FlatList
        data={displayed}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <View>
            <UserRow item={item} onChangeRole={handleChangeRole} theme={theme} />
            {savingId === item.id && (
              <ActivityIndicator size="small" color={theme.primary} style={{ position: 'absolute', right: 14, top: 20 }} />
            )}
          </View>
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="👥"
            title={search ? 'No users match' : 'No users found'}
            subtitle={search ? `No results for "${search}"` : 'Users will appear here once registered.'}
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
  statsRow:    { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12 },
  statCard:    { flex: 1, minWidth: '22%', backgroundColor: theme.card, borderRadius: 12, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: theme.border },
  statIcon:    { fontSize: 18 },
  statVal:     { color: theme.text, fontWeight: '800', fontSize: 18, marginTop: 2 },
  statLbl:     { color: theme.textMuted, fontSize: 10, marginTop: 1 },
  searchRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card, borderRadius: 12, marginHorizontal: 12, marginBottom: 8, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: theme.border },
  searchInput: { flex: 1, color: theme.text, fontSize: 14 },
  sectionTitle:{ color: theme.text, fontWeight: '800', fontSize: 14, paddingHorizontal: 14, marginBottom: 4 },
});
