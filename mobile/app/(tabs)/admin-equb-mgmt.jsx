/**
 * Equb Management tab — admin only.
 * Sub-tabs: Equb Groups · Memberships · Meetings · Rotations · Withdrawals
 * Mirrors: /equbs · /memberships · /meetings · /rotations · /withdrawals
 */
import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, FlatList,
  RefreshControl, Alert, StyleSheet, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import StatusBadge from '../../src/components/StatusBadge';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

const TABS = [
  { key: 'equbs',       label: 'Equb Groups' },
  { key: 'memberships', label: 'Memberships' },
  { key: 'meetings',    label: 'Meetings' },
  { key: 'rotations',   label: 'Rotations' },
  { key: 'withdrawals', label: 'Withdrawals' },
];

const FREQ_LABEL = { weekly: 'Weekly', biweekly: 'Bi-weekly', monthly: 'Monthly' };
const STATUS_NEXT = {
  draft: ['active', 'cancelled'], active: ['suspended', 'completed', 'cancelled'],
  suspended: ['active', 'cancelled'], completed: ['active'], cancelled: ['active'],
};

// ─────────────────────────────────────────────────────────────────────────────
// EQUB GROUPS
// ─────────────────────────────────────────────────────────────────────────────
function EqubGroups({ theme }) {
  const [equbs, setEqubs]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState('');
  const [filter, setFilter]         = useState('all');
  const [creating, setCreating]     = useState(false);
  const [form, setForm]             = useState({ name: '', description: '', contribution_amount: '', frequency: 'monthly', max_members: '' });
  const [saving, setSaving]         = useState(false);
  const [selected, setSelected]     = useState(null); // equb for status change
  const s = equbStyles(theme);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/equbs/').then(r => r.data));
    setEqubs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const createEqub = async () => {
    if (!form.name || !form.contribution_amount) {
      Alert.alert('Name and contribution amount are required.'); return;
    }
    setSaving(true);
    const payload = { ...form, contribution_amount: Number(form.contribution_amount), max_members: form.max_members ? Number(form.max_members) : 0 };
    const res = await safe(() => api.post('/equbs/', payload).then(r => r.data));
    setSaving(false);
    if (res) { setCreating(false); setForm({ name: '', description: '', contribution_amount: '', frequency: 'monthly', max_members: '' }); load(); }
    else Alert.alert('Failed to create equb.');
  };

  const changeStatus = (equb, status) => {
    Alert.alert('Change Status', `Set "${equb.name}" to ${status}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: async () => {
        const res = await safe(() => api.patch(`/equbs/${equb.id}/status/`, { status }).then(r => r.data));
        if (res) load(); else Alert.alert('Status change failed.');
        setSelected(null);
      }},
    ]);
  };

  const statuses = ['all', 'active', 'draft', 'suspended', 'completed', 'cancelled'];
  const displayed = equbs.filter(e => {
    if (filter !== 'all' && e.status !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (e.name || '').toLowerCase().includes(q);
    }
    return true;
  });

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      <View style={s.toolbar}>
        <View style={[s.searchRow, { flex: 1 }]}>
          <Ionicons name="search-outline" size={14} color={theme.textMuted} style={{ marginRight: 5 }} />
          <TextInput style={s.searchInput} value={search} onChangeText={setSearch}
            placeholder="Search equbs…" placeholderTextColor={theme.textMuted} autoCorrect={false} />
        </View>
        <Pressable onPress={() => setCreating(c => !c)} style={s.createBtn}>
          <Ionicons name={creating ? 'close' : 'add'} size={18} color="#fff" />
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 6, gap: 6, flexDirection: 'row' }}>
        {statuses.map(st => (
          <Pressable key={st} onPress={() => setFilter(st)} style={[s.chip, filter === st && s.chipActive]}>
            <Text style={[s.chipText, filter === st && { color: '#fff' }]}>
              {st === 'all' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Create form */}
      {creating && (
        <View style={s.createForm}>
          <Text style={s.formTitle}>New Equb Group</Text>
          {[
            { ph: 'Group Name *', key: 'name' },
            { ph: 'Description', key: 'description' },
            { ph: 'Contribution Amount (ETB) *', key: 'contribution_amount', numeric: true },
            { ph: 'Max Members (0 = unlimited)', key: 'max_members', numeric: true },
          ].map(f => (
            <TextInput key={f.key} style={s.formInput} placeholder={f.ph} placeholderTextColor={theme.textMuted}
              value={form[f.key]} onChangeText={v => setForm(p => ({ ...p, [f.key]: v }))}
              keyboardType={f.numeric ? 'numeric' : 'default'} />
          ))}
          {/* Frequency picker */}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            {['weekly', 'biweekly', 'monthly'].map(fr => (
              <Pressable key={fr} onPress={() => setForm(p => ({ ...p, frequency: fr }))}
                style={[s.chip, form.frequency === fr && s.chipActive]}>
                <Text style={[s.chipText, form.frequency === fr && { color: '#fff' }]}>
                  {FREQ_LABEL[fr]}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={createEqub} disabled={saving} style={[s.saveBtn, saving && { opacity: 0.6 }]}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnText}>Create Equb</Text>}
          </Pressable>
        </View>
      )}

      <FlatList
        data={displayed}
        keyExtractor={item => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={<EmptyState icon="🏦" title="No equbs found" />}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item: eq }) => {
          const nextStatuses = STATUS_NEXT[eq.status] || [];
          return (
            <View style={s.card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Text style={s.equbName} numberOfLines={1}>{eq.name}</Text>
                <StatusBadge status={eq.status} />
              </View>
              <Text style={s.equbMeta}>{FREQ_LABEL[eq.frequency] || eq.frequency}  ·  {fmtETB(eq.contribution_amount)}</Text>
              <Text style={s.equbMeta}>{eq.approved_member_count ?? 0} members  ·  by {eq.organizer_name || '—'}</Text>
              {nextStatuses.length > 0 && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  {nextStatuses.map(st => (
                    <Pressable key={st} onPress={() => changeStatus(eq, st)}
                      style={[s.chip, { backgroundColor: st === 'cancelled' ? theme.danger : st === 'active' ? theme.success : theme.primary + '99' }]}>
                      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 11 }}>
                        → {st.charAt(0).toUpperCase() + st.slice(1)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}

const equbStyles = (t) => StyleSheet.create({
  toolbar:    { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, paddingBottom: 6 },
  searchRow:  { flexDirection: 'row', alignItems: 'center', backgroundColor: t.card, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: t.border },
  searchInput:{ flex: 1, color: t.text, fontSize: 13 },
  createBtn:  { backgroundColor: t.primary, borderRadius: 10, padding: 10 },
  chip:       { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive: { backgroundColor: t.primary, borderColor: t.primary },
  chipText:   { color: t.textMuted, fontSize: 11, fontWeight: '700' },
  createForm: { backgroundColor: t.card, margin: 12, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: t.border },
  formTitle:  { color: t.text, fontWeight: '800', fontSize: 14, marginBottom: 10 },
  formInput:  { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, borderWidth: 1, borderColor: t.border, marginBottom: 8 },
  saveBtn:    { backgroundColor: t.primary, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  saveBtnText:{ color: '#fff', fontWeight: '800', fontSize: 14 },
  card:       { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  equbName:   { color: t.text, fontWeight: '800', fontSize: 14, flex: 1, marginRight: 8 },
  equbMeta:   { color: t.textMuted, fontSize: 12, marginTop: 3 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MEMBERSHIPS
// ─────────────────────────────────────────────────────────────────────────────
function Memberships({ theme }) {
  const [items, setItems]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]         = useState('pending');
  const [busyId, setBusyId]         = useState(null);
  const s = memStyles(theme);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/memberships/').then(r => r.data));
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const review = async (id, action) => {
    setBusyId(id);
    const res = await safe(() => api.post(`/memberships/${id}/review/`, { action }).then(r => r.data));
    setBusyId(null);
    if (res) load();
    else Alert.alert('Action failed.');
  };

  const statuses = ['pending', 'approved', 'rejected', 'suspended', 'all'];
  const displayed = filter === 'all' ? items : items.filter(m => m.status === filter);
  const pendingCount = items.filter(m => m.status === 'pending').length;

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 10, gap: 6, flexDirection: 'row' }}>
        {statuses.map(st => (
          <Pressable key={st} onPress={() => setFilter(st)} style={[s.chip, filter === st && s.chipActive]}>
            <Text style={[s.chipText, filter === st && { color: '#fff' }]}>
              {st === 'all' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1)}
              {st === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <FlatList
        data={displayed}
        keyExtractor={item => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={<EmptyState icon="🤝" title="No memberships" />}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item: m }) => (
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={s.name} numberOfLines={1}>{m.user_full_name || m.user_name}</Text>
              <Text style={s.meta} numberOfLines={1}>{m.equb_name}  ·  joined {new Date(m.created_at).toLocaleDateString()}</Text>
            </View>
            <StatusBadge status={m.status} style={{ marginRight: 8 }} />
            {m.status === 'pending' && (
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Pressable onPress={() => review(m.id, 'approve')} disabled={busyId === m.id}
                  style={[s.btn, { backgroundColor: theme.success }]}>
                  {busyId === m.id ? <ActivityIndicator size="small" color="#fff" /> : <Text style={s.btnTxt}>✓</Text>}
                </Pressable>
                <Pressable onPress={() => review(m.id, 'reject')} disabled={busyId === m.id}
                  style={[s.btn, { backgroundColor: theme.danger }]}>
                  <Text style={s.btnTxt}>✕</Text>
                </Pressable>
              </View>
            )}
            {m.status === 'approved' && (
              <Pressable onPress={() => review(m.id, 'suspend')} disabled={busyId === m.id}
                style={[s.btn, { backgroundColor: theme.warning }]}>
                <Text style={s.btnTxt}>Suspend</Text>
              </Pressable>
            )}
          </View>
        )}
      />
    </View>
  );
}

const memStyles = (t) => StyleSheet.create({
  chip:    { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive: { backgroundColor: t.primary, borderColor: t.primary },
  chipText:   { color: t.textMuted, fontSize: 12, fontWeight: '700' },
  row:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  name:    { color: t.text, fontWeight: '700', fontSize: 14 },
  meta:    { color: t.textMuted, fontSize: 11, marginTop: 2 },
  btn:     { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, minWidth: 36, alignItems: 'center' },
  btnTxt:  { color: '#fff', fontWeight: '800', fontSize: 12 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MEETINGS
// ─────────────────────────────────────────────────────────────────────────────
function Meetings({ theme }) {
  const [items, setItems]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating]     = useState(false);
  const [equbs, setEqubs]           = useState([]);
  const [form, setForm]             = useState({ title: '', equb: '', scheduled_date: '', agenda: '' });
  const [saving, setSaving]         = useState(false);
  const s = meetStyles(theme);

  const load = useCallback(async () => {
    const [meetings, eq] = await Promise.all([
      safe(() => api.get('/meetings/').then(r => r.data)),
      safe(() => api.get('/equbs/').then(r => r.data)),
    ]);
    setItems(Array.isArray(meetings) ? meetings : []);
    setEqubs(Array.isArray(eq) ? eq.filter(e => e.status === 'active') : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const create = async () => {
    if (!form.title || !form.equb || !form.scheduled_date) {
      Alert.alert('Title, Equb, and date are required.'); return;
    }
    setSaving(true);
    const res = await safe(() => api.post('/meetings/', { ...form, equb: Number(form.equb) }).then(r => r.data));
    setSaving(false);
    if (res) { setCreating(false); setForm({ title: '', equb: '', scheduled_date: '', agenda: '' }); load(); }
    else Alert.alert('Failed to create meeting.');
  };

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={() => setCreating(c => !c)} style={s.addRow}>
        <Ionicons name={creating ? 'close-circle-outline' : 'add-circle-outline'} size={18} color={theme.primary} />
        <Text style={s.addText}>{creating ? 'Cancel' : 'Schedule Meeting'}</Text>
      </Pressable>

      {creating && (
        <View style={s.form}>
          {[
            { ph: 'Meeting Title *', key: 'title' },
            { ph: 'Date (YYYY-MM-DD) *', key: 'scheduled_date' },
            { ph: 'Agenda', key: 'agenda', multi: true },
          ].map(f => (
            <TextInput key={f.key} style={[s.input, f.multi && { minHeight: 60, textAlignVertical: 'top' }]}
              placeholder={f.ph} placeholderTextColor={theme.textMuted}
              value={form[f.key]} onChangeText={v => setForm(p => ({ ...p, [f.key]: v }))}
              multiline={!!f.multi} />
          ))}
          {/* Equb picker */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}
            contentContainerStyle={{ gap: 6, flexDirection: 'row' }}>
            {equbs.map(eq => (
              <Pressable key={eq.id} onPress={() => setForm(p => ({ ...p, equb: String(eq.id) }))}
                style={[s.chip, String(form.equb) === String(eq.id) && s.chipActive]}>
                <Text style={[s.chipText, String(form.equb) === String(eq.id) && { color: '#fff' }]} numberOfLines={1}>
                  {eq.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable onPress={create} disabled={saving} style={[s.saveBtn, saving && { opacity: 0.6 }]}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnTxt}>Schedule</Text>}
          </Pressable>
        </View>
      )}

      <FlatList
        data={items}
        keyExtractor={item => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={<EmptyState icon="📅" title="No meetings yet" />}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item: m }) => (
          <View style={s.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.title} numberOfLines={1}>{m.title}</Text>
              <StatusBadge status={m.status || 'scheduled'} />
            </View>
            <Text style={s.meta}>{m.equb_name}  ·  {m.scheduled_date || m.date || '—'}</Text>
            {m.agenda ? <Text style={s.agenda} numberOfLines={2}>{m.agenda}</Text> : null}
            <Text style={s.meta}>{m.attendee_count ?? 0} attendees</Text>
          </View>
        )}
      />
    </View>
  );
}

const meetStyles = (t) => StyleSheet.create({
  addRow:    { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  addText:   { color: t.primary, fontWeight: '700', fontSize: 14 },
  form:      { backgroundColor: t.card, margin: 12, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: t.border },
  input:     { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, borderWidth: 1, borderColor: t.border, marginBottom: 8 },
  chip:      { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive:{ backgroundColor: t.primary, borderColor: t.primary },
  chipText:  { color: t.textMuted, fontSize: 11, fontWeight: '700' },
  saveBtn:   { backgroundColor: t.primary, borderRadius: 10, paddingVertical: 11, alignItems: 'center', marginTop: 4 },
  saveBtnTxt:{ color: '#fff', fontWeight: '800', fontSize: 14 },
  card:      { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  title:     { color: t.text, fontWeight: '800', fontSize: 14, flex: 1 },
  meta:      { color: t.textMuted, fontSize: 12, marginTop: 4 },
  agenda:    { color: t.textMuted, fontSize: 12, marginTop: 4, fontStyle: 'italic' },
});

// ─────────────────────────────────────────────────────────────────────────────
// ROTATIONS
// ─────────────────────────────────────────────────────────────────────────────
function Rotations({ theme }) {
  const [schedules, setSchedules]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const s = rotStyles(theme);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/rotations/').then(r => r.data));
    setSchedules(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  if (loading) return <LoadingScreen />;

  return (
    <FlatList
      data={schedules}
      keyExtractor={item => String(item.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
      ListEmptyComponent={<EmptyState icon="🔄" title="No rotation schedules" subtitle="Create schedules from the Equb Groups tab." />}
      contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
      renderItem={({ item: sc }) => (
        <View style={s.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Text style={s.name} numberOfLines={1}>{sc.equb_name || `Schedule #${sc.id}`}</Text>
            <StatusBadge status={sc.status} />
          </View>
          <Text style={s.meta}>{sc.total_entries ?? sc.entries?.length ?? 0} entries  ·  starts {sc.start_date || '—'}</Text>
          {/* Entry list */}
          {(sc.entries || []).slice(0, 5).map(e => (
            <View key={e.id} style={s.entry}>
              <Text style={s.entryPos}>#{e.position}</Text>
              <Text style={s.entryName} numberOfLines={1}>{e.member_name || `Member #${e.membership}`}</Text>
              <Text style={s.entryDate}>{e.expected_payout_date || '—'}</Text>
              <StatusBadge status={e.status} />
            </View>
          ))}
          {sc.entries?.length > 5 && (
            <Text style={{ color: theme.textMuted, fontSize: 11, marginTop: 4 }}>
              +{sc.entries.length - 5} more entries
            </Text>
          )}
        </View>
      )}
    />
  );
}

const rotStyles = (t) => StyleSheet.create({
  card:      { backgroundColor: t.card, borderRadius: 14, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  name:      { color: t.text, fontWeight: '800', fontSize: 14, flex: 1 },
  meta:      { color: t.textMuted, fontSize: 12, marginTop: 4, marginBottom: 8 },
  entry:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderTopWidth: 1, borderTopColor: t.border, gap: 8 },
  entryPos:  { color: t.textMuted, fontSize: 11, minWidth: 24 },
  entryName: { color: t.text, fontWeight: '600', fontSize: 12, flex: 1 },
  entryDate: { color: t.textMuted, fontSize: 11, marginRight: 4 },
});

// ─────────────────────────────────────────────────────────────────────────────
// WITHDRAWALS
// ─────────────────────────────────────────────────────────────────────────────
function Withdrawals({ theme }) {
  const [items, setItems]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]         = useState('pending');
  const [busyId, setBusyId]         = useState(null);
  const s = wdStyles(theme);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/withdrawals/').then(r => r.data));
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const review = (id, action) => {
    Alert.alert(`${action === 'approve' ? 'Approve' : 'Reject'} Withdrawal`, 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: action === 'reject' ? 'destructive' : 'default', onPress: async () => {
        setBusyId(id);
        const res = await safe(() => api.post(`/withdrawals/${id}/review/`, { action }).then(r => r.data));
        setBusyId(null);
        if (res) load(); else Alert.alert('Action failed.');
      }},
    ]);
  };

  const statuses = ['pending', 'approved', 'rejected', 'all'];
  const displayed = filter === 'all' ? items : items.filter(w => w.status === filter);
  const pendingCount = items.filter(w => w.status === 'pending').length;

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 10, gap: 6, flexDirection: 'row' }}>
        {statuses.map(st => (
          <Pressable key={st} onPress={() => setFilter(st)} style={[s.chip, filter === st && s.chipActive]}>
            <Text style={[s.chipText, filter === st && { color: '#fff' }]}>
              {st === 'all' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1)}
              {st === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <FlatList
        data={displayed}
        keyExtractor={item => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={<EmptyState icon="💸" title="No withdrawal requests" />}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item: w }) => (
          <View style={s.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={s.name} numberOfLines={1}>{w.user_full_name || w.user_name}</Text>
                <Text style={s.meta} numberOfLines={1}>{w.equb_name}  ·  {new Date(w.created_at).toLocaleDateString()}</Text>
                {w.reason ? <Text style={s.reason} numberOfLines={2}>{w.reason}</Text> : null}
              </View>
              <StatusBadge status={w.status} />
            </View>
            {w.status === 'pending' && (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <Pressable onPress={() => review(w.id, 'approve')} disabled={busyId === w.id}
                  style={[s.btn, { backgroundColor: theme.success, flex: 1 }]}>
                  {busyId === w.id ? <ActivityIndicator size="small" color="#fff" /> : <Text style={s.btnTxt}>✓ Approve</Text>}
                </Pressable>
                <Pressable onPress={() => review(w.id, 'reject')} disabled={busyId === w.id}
                  style={[s.btn, { backgroundColor: theme.danger, flex: 1 }]}>
                  <Text style={s.btnTxt}>✕ Reject</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      />
    </View>
  );
}

const wdStyles = (t) => StyleSheet.create({
  chip:    { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive: { backgroundColor: t.primary, borderColor: t.primary },
  chipText:   { color: t.textMuted, fontSize: 12, fontWeight: '700' },
  card:    { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  name:    { color: t.text, fontWeight: '700', fontSize: 14 },
  meta:    { color: t.textMuted, fontSize: 12, marginTop: 2 },
  reason:  { color: t.textMuted, fontSize: 12, marginTop: 4, fontStyle: 'italic' },
  btn:     { borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  btnTxt:  { color: '#fff', fontWeight: '800', fontSize: 13 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function AdminEqubMgmt() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState('equbs');

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Equb Management" />
      <SubTabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />
      {activeTab === 'equbs'       && <EqubGroups theme={theme} />}
      {activeTab === 'memberships' && <Memberships theme={theme} />}
      {activeTab === 'meetings'    && <Meetings theme={theme} />}
      {activeTab === 'rotations'   && <Rotations theme={theme} />}
      {activeTab === 'withdrawals' && <Withdrawals theme={theme} />}
    </View>
  );
}
