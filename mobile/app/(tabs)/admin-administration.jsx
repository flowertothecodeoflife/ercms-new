/**
 * Administration tab — admin only.
 * Sub-tabs: User Management · Settings · Site Content
 * Mirrors: /admin/users · /admin/settings · /admin/site
 */
import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, FlatList,
  RefreshControl, Alert, StyleSheet, ActivityIndicator, Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import StatusBadge from '../../src/components/StatusBadge';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };

const TABS = [
  { key: 'users',    label: 'User Management' },
  { key: 'settings', label: 'Settings' },
  { key: 'site',     label: 'Site Content' },
];

const ROLES = ['member', 'organizer', 'treasurer', 'auditor', 'admin'];
const ROLE_COLORS = {
  admin: '#6c63ff', organizer: '#2fbf71',
  treasurer: '#f4a81d', member: '#5b8dee', auditor: '#e5484d',
};

// ─────────────────────────────────────────────────────────────────────────────
// USER MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────
function UserManagement({ theme }) {
  const { user: me } = useAuth();
  const s = usersStyles(theme);
  const [users, setUsers]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [savingId, setSavingId]     = useState(null);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/admin/users/').then(r => r.data));
    setUsers(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const changeRole = (u) => {
    if (u.id === me?.id) { Alert.alert('Cannot change your own role.'); return; }
    Alert.alert('Change Role', `New role for ${u.username}:`,
      ROLES.filter(r => r !== u.role).map(r => ({
        text: r.charAt(0).toUpperCase() + r.slice(1),
        onPress: async () => {
          setSavingId(u.id);
          const res = await safe(() => api.patch(`/admin/users/${u.id}/`, { role: r }).then(x => x.data));
          setSavingId(null);
          if (res) setUsers(prev => prev.map(x => x.id === u.id ? { ...x, role: r } : x));
          else Alert.alert('Failed to update role.');
        },
      })).concat([{ text: 'Cancel', style: 'cancel' }])
    );
  };

  const toggleActive = (u) => {
    if (u.id === me?.id) return;
    const action = u.is_active ? 'Deactivate' : 'Activate';
    Alert.alert(action, `${action} ${u.username}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: action, style: u.is_active ? 'destructive' : 'default', onPress: async () => {
        setSavingId(u.id);
        const res = await safe(() =>
          api.patch(`/admin/users/${u.id}/`, { is_active: !u.is_active }).then(x => x.data)
        );
        setSavingId(null);
        if (res) setUsers(prev => prev.map(x => x.id === u.id ? { ...x, is_active: !u.is_active } : x));
        else Alert.alert('Failed to update status.');
      }},
    ]);
  };

  const displayed = users.filter(u => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (u.username || '').toLowerCase().includes(q)
          || (u.email || '').toLowerCase().includes(q)
          || (u.full_name || '').toLowerCase().includes(q);
    }
    return true;
  });

  const pendingCount = users.filter(u => !u.is_active).length;

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      {/* Search */}
      <View style={s.searchRow}>
        <Ionicons name="search-outline" size={15} color={theme.textMuted} style={{ marginRight: 6 }} />
        <TextInput style={s.searchInput} value={search} onChangeText={setSearch}
          placeholder="Search name, email, username…" placeholderTextColor={theme.textMuted} autoCorrect={false} />
        {search ? <Pressable onPress={() => setSearch('')} hitSlop={8}><Ionicons name="close-circle" size={15} color={theme.textMuted} /></Pressable> : null}
      </View>

      {/* Role filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 6, flexDirection: 'row' }}>
        {['all', ...ROLES].map(r => (
          <Pressable key={r} onPress={() => setRoleFilter(r)}
            style={[s.chip, roleFilter === r && s.chipActive]}>
            <Text style={[s.chipText, roleFilter === r && { color: '#fff' }]}>
              {r === 'all' ? 'All' : r.charAt(0).toUpperCase() + r.slice(1)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {pendingCount > 0 && (
        <View style={s.banner}>
          <Ionicons name="time-outline" size={15} color={theme.warning} />
          <Text style={s.bannerText}>{pendingCount} pending activation</Text>
        </View>
      )}

      <FlatList
        data={displayed}
        keyExtractor={item => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={<EmptyState icon="👥" title="No users found" />}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item: u }) => {
          const rc = ROLE_COLORS[u.role] || theme.primary;
          return (
            <View style={[s.row, !u.is_active && { backgroundColor: theme.warning + '18' }]}>
              {/* Avatar */}
              <View style={[s.avatar, { backgroundColor: rc + '33' }]}>
                <Text style={[s.avatarTxt, { color: rc }]}>
                  {(u.full_name?.[0] || u.username?.[0] || '?').toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={s.name} numberOfLines={1}>{u.full_name || u.username}</Text>
                <Text style={s.email} numberOfLines={1}>{u.email}</Text>
              </View>
              {/* Role pill */}
              <Pressable onPress={() => changeRole(u)}
                style={[s.rolePill, { borderColor: rc, backgroundColor: rc + '22' }]}>
                {savingId === u.id
                  ? <ActivityIndicator size="small" color={rc} />
                  : <Text style={[s.roleText, { color: rc }]}>{u.role}</Text>}
              </Pressable>
              {/* Active toggle */}
              {u.id !== me?.id && (
                <Pressable onPress={() => toggleActive(u)} style={s.activeBtn}
                  hitSlop={8}>
                  <Ionicons
                    name={u.is_active ? 'checkmark-circle' : 'close-circle'}
                    size={20}
                    color={u.is_active ? theme.success : theme.danger}
                  />
                </Pressable>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}

const usersStyles = (t) => StyleSheet.create({
  searchRow:  { flexDirection: 'row', alignItems: 'center', backgroundColor: t.card, borderRadius: 12, margin: 12, marginBottom: 0, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: t.border },
  searchInput:{ flex: 1, color: t.text, fontSize: 14 },
  chip:       { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive: { backgroundColor: t.primary, borderColor: t.primary },
  chipText:   { color: t.textMuted, fontSize: 12, fontWeight: '700' },
  banner:     { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.warning + '22', paddingHorizontal: 14, paddingVertical: 8 },
  bannerText: { color: t.warning, fontWeight: '700', fontSize: 13 },
  row:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  avatar:     { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarTxt:  { fontSize: 16, fontWeight: '900' },
  name:       { color: t.text, fontWeight: '700', fontSize: 14 },
  email:      { color: t.textMuted, fontSize: 11, marginTop: 1 },
  rolePill:   { borderRadius: 10, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 4, minWidth: 72, alignItems: 'center', marginLeft: 8 },
  roleText:   { fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },
  activeBtn:  { marginLeft: 8 },
});

// ─────────────────────────────────────────────────────────────────────────────
// SETTINGS (System Overview)
// ─────────────────────────────────────────────────────────────────────────────
function SettingsTab({ theme }) {
  const [ov, setOv]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/reports/system-overview/').then(r => r.data));
    setOv(data);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const s = settStyles(theme);
  if (loading) return <LoadingScreen />;

  return (
    <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
      contentContainerStyle={{ padding: 12, paddingBottom: 32 }}>

      {/* Users */}
      <Text style={s.sectionTitle}>User Accounts</Text>
      <View style={s.card}>
        {[
          { label: 'Total Users', value: ov?.users?.total, accent: theme.text },
          { label: 'Active', value: ov?.users?.active, accent: theme.success },
          { label: 'Pending Activation', value: ov?.users?.inactive, accent: theme.warning },
        ].map(r => (
          <View key={r.label} style={s.metaRow}>
            <Text style={s.metaLabel}>{r.label}</Text>
            <Text style={[s.metaValue, { color: r.accent }]}>{r.value ?? '—'}</Text>
          </View>
        ))}
        {/* By role */}
        {ov?.users?.by_role && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {Object.entries(ov.users.by_role).map(([role, count]) => {
              const rc = ROLE_COLORS[role] || theme.primary;
              return (
                <View key={role} style={[s.roleBadge, { backgroundColor: rc + '22', borderColor: rc }]}>
                  <Text style={[s.roleBadgeText, { color: rc }]}>{role} {count}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Equbs */}
      <Text style={s.sectionTitle}>Equb Groups</Text>
      <View style={s.card}>
        {[
          { label: 'Total', value: ov?.equbs?.total },
          { label: 'Active', value: ov?.equbs?.active, accent: theme.success },
          { label: 'Completed', value: ov?.equbs?.completed, accent: theme.primary },
        ].map(r => (
          <View key={r.label} style={s.metaRow}>
            <Text style={s.metaLabel}>{r.label}</Text>
            <Text style={[s.metaValue, { color: r.accent || theme.text }]}>{r.value ?? '—'}</Text>
          </View>
        ))}
      </View>

      {/* Finance */}
      <Text style={s.sectionTitle}>Financial Activity</Text>
      <View style={s.card}>
        {[
          { label: 'Contributions (verified)', value: ov?.contributions?.verified, accent: theme.success },
          { label: 'Contributions (pending)', value: ov?.contributions?.pending, accent: theme.warning },
          { label: 'Payouts (processed)', value: ov?.payouts?.processed, accent: theme.success },
          { label: 'Payouts (scheduled)', value: ov?.payouts?.scheduled, accent: theme.primary },
        ].map(r => (
          <View key={r.label} style={s.metaRow}>
            <Text style={s.metaLabel}>{r.label}</Text>
            <Text style={[s.metaValue, { color: r.accent || theme.text }]}>{r.value ?? '—'}</Text>
          </View>
        ))}
      </View>

      {/* Meetings */}
      <Text style={s.sectionTitle}>Meetings</Text>
      <View style={s.card}>
        {[
          { label: 'Total', value: ov?.meetings?.total },
          { label: 'Upcoming', value: ov?.meetings?.upcoming, accent: theme.primary },
        ].map(r => (
          <View key={r.label} style={s.metaRow}>
            <Text style={s.metaLabel}>{r.label}</Text>
            <Text style={[s.metaValue, { color: r.accent || theme.text }]}>{r.value ?? '—'}</Text>
          </View>
        ))}
      </View>

      {/* Withdrawals */}
      <Text style={s.sectionTitle}>Withdrawal Requests</Text>
      <View style={s.card}>
        {[
          { label: 'Total', value: ov?.withdrawals?.total },
          { label: 'Pending Review', value: ov?.withdrawals?.pending, accent: theme.warning },
        ].map(r => (
          <View key={r.label} style={s.metaRow}>
            <Text style={s.metaLabel}>{r.label}</Text>
            <Text style={[s.metaValue, { color: r.accent || theme.text }]}>{r.value ?? '—'}</Text>
          </View>
        ))}
      </View>

      {/* System info */}
      <Text style={s.sectionTitle}>System Info</Text>
      <View style={s.card}>
        {[
          { label: 'Application', value: 'ERCMS' },
          { label: 'Backend', value: 'Express / Node.js' },
          { label: 'Mobile', value: 'Expo SDK 58 / React Native' },
          { label: 'Version', value: '1.0' },
        ].map(r => (
          <View key={r.label} style={s.metaRow}>
            <Text style={s.metaLabel}>{r.label}</Text>
            <Text style={s.metaValue}>{r.value}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const settStyles = (t) => StyleSheet.create({
  sectionTitle: { color: t.text, fontWeight: '900', fontSize: 14, marginBottom: 6, marginTop: 10 },
  card:         { backgroundColor: t.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: t.border, marginBottom: 4 },
  metaRow:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: t.border },
  metaLabel:    { color: t.textMuted, fontSize: 13 },
  metaValue:    { color: t.text, fontWeight: '800', fontSize: 14 },
  roleBadge:    { borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  roleBadgeText:{ fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },
});

// ─────────────────────────────────────────────────────────────────────────────
// SITE CONTENT
// ─────────────────────────────────────────────────────────────────────────────
const SITE_INNER_TABS = [
  { key: 'branding', label: 'Branding' },
  { key: 'hero',     label: 'Hero' },
  { key: 'colors',   label: 'Colors' },
  { key: 'advanced', label: 'Advanced' },
];

function SiteContent({ theme }) {
  const [innerTab, setInnerTab] = useState('branding');
  const [form, setForm]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg]       = useState(null);
  const s = siteStyles(theme);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/reports/site-settings/').then(r => r.data));
    setForm(data || {});
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const set = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const save = async () => {
    setSaving(true); setMsg(null);
    const res = await safe(() => api.patch('/reports/site-settings/', form).then(r => r.data));
    setSaving(false);
    setMsg(res ? { type: 'ok', text: 'Settings saved!' } : { type: 'err', text: 'Save failed.' });
  };

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      {/* Inner tab bar for Branding / Hero / Colors / Advanced */}
      <SubTabBar tabs={SITE_INNER_TABS} active={innerTab} onChange={setInnerTab} />

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
        {msg && (
          <View style={[s.msgBox, msg.type === 'ok' ? s.msgOk : s.msgErr]}>
            <Text style={{ color: msg.type === 'ok' ? theme.success : theme.danger, fontWeight: '700' }}>
              {msg.text}
            </Text>
          </View>
        )}

        {innerTab === 'branding' && (
          <>
            <Field label="Site Name" value={form.site_name || ''} onChangeText={v => set('site_name', v)} theme={theme} />
            <Field label="Logo Emoji (fallback)" value={form.logo_emoji || ''} onChangeText={v => set('logo_emoji', v)} theme={theme} />
            <Field label="Logo Icon (Bootstrap class)" value={form.logo_icon || ''} onChangeText={v => set('logo_icon', v)} theme={theme} />
            <Field label="Footer Text" value={form.footer_text || ''} onChangeText={v => set('footer_text', v)} theme={theme} />
          </>
        )}
        {innerTab === 'hero' && (
          <>
            <Field label="Hero Title" value={form.hero_title || ''} onChangeText={v => set('hero_title', v)} multiline theme={theme} />
            <Field label="Hero Subtitle" value={form.hero_subtitle || ''} onChangeText={v => set('hero_subtitle', v)} multiline theme={theme} />
            <Field label="Primary CTA Button" value={form.cta_primary_text || ''} onChangeText={v => set('cta_primary_text', v)} theme={theme} />
            <Field label="Secondary CTA Button" value={form.cta_secondary_text || ''} onChangeText={v => set('cta_secondary_text', v)} theme={theme} />
            <Field label="SVG Watermark 1" value={form.watermark_1 || ''} onChangeText={v => set('watermark_1', v)} theme={theme} />
            <Field label="SVG Watermark 2" value={form.watermark_2 || ''} onChangeText={v => set('watermark_2', v)} theme={theme} />
            <Field label="SVG Watermark 3" value={form.watermark_3 || ''} onChangeText={v => set('watermark_3', v)} theme={theme} />
          </>
        )}
        {innerTab === 'colors' && (
          <>
            <Field label="Primary Color (hex)" value={form.primary_color || ''} onChangeText={v => set('primary_color', v)} placeholder="#6c63ff" theme={theme} />
            <Field label="Primary Dark Color (hex)" value={form.primary_dark_color || ''} onChangeText={v => set('primary_dark_color', v)} placeholder="#4b44cc" theme={theme} />
            <Field label="Accent Color (hex)" value={form.accent_color || ''} onChangeText={v => set('accent_color', v)} placeholder="#f4a81d" theme={theme} />
            {/* Color preview swatches */}
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
              {['primary_color', 'primary_dark_color', 'accent_color'].map(k => (
                <View key={k} style={{ alignItems: 'center' }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: form[k] || '#ccc', borderWidth: 2, borderColor: theme.border }} />
                  <Text style={{ color: theme.textMuted, fontSize: 10, marginTop: 4 }}>
                    {k.replace('_color', '').replace('_', ' ')}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
        {innerTab === 'advanced' && (
          <Field label="SVG Cycle Interval (seconds)" value={String(form.svg_cycle_seconds ?? '')}
            onChangeText={v => set('svg_cycle_seconds', Number(v))}
            keyboardType="numeric" theme={theme} />
        )}

        <Pressable onPress={save} disabled={saving}
          style={[s.saveBtn, saving && { opacity: 0.6 }]}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.saveBtnText}>Save Changes</Text>}
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Field({ label, value, onChangeText, multiline, placeholder, keyboardType, theme }) {
  const s = fieldStyles(theme);
  return (
    <View style={s.wrap}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        style={[s.input, multiline && { minHeight: 72, textAlignVertical: 'top' }]}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        placeholder={placeholder || ''}
        placeholderTextColor={theme.textMuted}
        keyboardType={keyboardType || 'default'}
        autoCorrect={false}
      />
    </View>
  );
}

const fieldStyles = (t) => StyleSheet.create({
  wrap:  { marginBottom: 14 },
  label: { color: t.textMuted, fontSize: 12, fontWeight: '700', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: t.border },
});

const siteStyles = (t) => StyleSheet.create({
  msgBox: { borderRadius: 10, padding: 10, marginBottom: 14 },
  msgOk:  { backgroundColor: t.success + '22' },
  msgErr: { backgroundColor: t.danger + '22' },
  saveBtn:    { backgroundColor: t.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  saveBtnText:{ color: '#fff', fontWeight: '900', fontSize: 15 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function AdminAdministration() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState('users');

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Administration" />
      <SubTabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />
      {activeTab === 'users'    && <UserManagement theme={theme} />}
      {activeTab === 'settings' && <SettingsTab theme={theme} />}
      {activeTab === 'site'     && <SiteContent theme={theme} />}
    </View>
  );
}
