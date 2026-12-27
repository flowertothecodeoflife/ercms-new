/**
 * Equb Management tab — organizer role.
 * Sub-tabs: Equb Groups · Memberships · Meetings
 * Mirrors: /equbs · /memberships · /meetings
 */
import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, FlatList,
  RefreshControl, Alert, StyleSheet, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/lib/theme';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import StatusBadge from '../../src/components/StatusBadge';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;
const FREQ_LABEL = { weekly: 'Weekly', biweekly: 'Bi-weekly', monthly: 'Monthly' };
const STATUS_NEXT = {
  draft: ['active', 'cancelled'], active: ['suspended', 'completed', 'cancelled'],
  suspended: ['active', 'cancelled'],
};

const TABS = [
  { key: 'equbs',       label: 'Equb Groups' },
  { key: 'memberships', label: 'Memberships' },
  { key: 'meetings',    label: 'Meetings' },
];

// ─────────────────────────────────────────────────────────────────────────────
// EQUB GROUPS (organizer sees own equbs + can create)
// ─────────────────────────────────────────────────────────────────────────────
function EqubGroups({ theme }) {
  const { user } = useAuth();
  const [equbs, setEqubs]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating]     = useState(false);
  const [form, setForm]             = useState({ name: '', description: '', contribution_amount: '', frequency: 'monthly', max_members: '', start_date: '' });
  const [saving, setSaving]         = useState(false);
  const [selected, setSelected]     = useState(null);
  const s = es(theme);

  const load = useCallback(async () => {
    // organizer: /equbs/my/ shows only their equbs
    const data = await safe(() => api.get('/equbs/my/').then(r => r.data));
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
    const payload = {
      name: form.name, description: form.description,
      contribution_amount: Number(form.contribution_amount),
      frequency: form.frequency,
      max_members: form.max_members ? Number(form.max_members) : 0,
      ...(form.start_date ? { start_date: form.start_date } : {}),
    };
    const res = await safe(() => api.post('/equbs/', payload).then(r => r.data));
    setSaving(false);
    if (res) {
      setCreating(false);
      setForm({ name: '', description: '', contribution_amount: '', frequency: 'monthly', max_members: '', start_date: '' });
      load();
    } else { Alert.alert('Failed to create equb.'); }
  };

  const changeStatus = (eq, status) => {
    Alert.alert('Change Status', `Set "${eq.name}" to ${status}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: async () => {
        const res = await safe(() => api.patch(`/equbs/${eq.id}/status/`, { status }).then(r => r.data));
        if (res) load(); else Alert.alert('Status change failed.');
      }},
    ]);
  };

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={() => setCreating(c => !c)} style={s.addRow}>
        <Ionicons name={creating ? 'close-circle-outline' : 'add-circle-outline'} size={18} color={theme.primary} />
        <Text style={s.addText}>{creating ? 'Cancel' : 'Create New Equb'}</Text>
      </Pressable>

      {creating && (
        <View style={s.form}>
          <Text style={s.formTitle}>New Equb Group</Text>
          {[
            { ph: 'Group Name *', key: 'name' },
            { ph: 'Description', key: 'description' },
            { ph: 'Contribution Amount (ETB) *', key: 'contribution_amount', numeric: true },
            { ph: 'Max Members (0 = unlimited)', key: 'max_members', numeric: true },
            { ph: 'Start Date (YYYY-MM-DD)', key: 'start_date' },
          ].map(f => (
            <TextInput key={f.key} style={s.input}
              placeholder={f.ph} placeholderTextColor={theme.textMuted}
              value={form[f.key]} onChangeText={v => setForm(p => ({ ...p, [f.key]: v }))}
              keyboardType={f.numeric ? 'numeric' : 'default'} />
          ))}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}
            contentContainerStyle={{ gap: 6, flexDirection: 'row' }}>
            {Object.entries(FREQ_LABEL).map(([val, lbl]) => (
              <Pressable key={val} onPress={() => setForm(p => ({ ...p, frequency: val }))}
                style={[s.chip, form.frequency === val && s.chipActive]}>
                <Text style={[s.chipText, form.frequency === val && { color: '#fff' }]}>{lbl}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable onPress={createEqub} disabled={saving} style={[s.saveBtn, saving && { opacity: 0.6 }]}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnText}>Create Equb</Text>}
          </Pressable>
        </View>
      )}

      <FlatList
        data={equbs}
        keyExtractor={item => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={<EmptyState icon="🏦" title="No equbs yet" subtitle="Tap 'Create New Equb' to get started." />}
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
              <Text style={s.equbMeta}>{eq.approved_member_count ?? 0} / {eq.max_members || '∞'} members</Text>
              {eq.description ? <Text style={s.equbDesc} numberOfLines={2}>{eq.description}</Text> : null}
              {nextStatuses.length > 0 && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  {nextStatuses.map(st => (
                    <Pressable key={st} onPress={() => changeStatus(eq, st)}
                      style={[s.chip, {
                        backgroundColor: st === 'cancelled' ? theme.danger
                          : st === 'active' ? theme.success : theme.primary + '99',
                      }]}>
                      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 11 }}>→ {st}</Text>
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

const es = (t) => StyleSheet.create({
  addRow:    { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  addText:   { color: t.primary, fontWeight: '700', fontSize: 14 },
  form:      { backgroundColor: t.card, margin: 12, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: t.border },
  formTitle: { color: t.text, fontWeight: '800', fontSize: 14, marginBottom: 10 },
  input:     { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, borderWidth: 1, borderColor: t.border, marginBottom: 8 },
  chip:      { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive:{ backgroundColor: t.primary, borderColor: t.primary },
  chipText:  { color: t.textMuted, fontSize: 11, fontWeight: '700' },
  saveBtn:   { backgroundColor: t.primary, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  saveBtnText:{ color: '#fff', fontWeight: '800', fontSize: 14 },
  card:      { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  equbName:  { color: t.text, fontWeight: '800', fontSize: 14, flex: 1, marginRight: 8 },
  equbMeta:  { color: t.textMuted, fontSize: 12, marginTop: 3 },
  equbDesc:  { color: t.textMuted, fontSize: 12, marginTop: 6, fontStyle: 'italic' },
});

// ─────────────────────────────────────────────────────────────────────────────
// MEMBERSHIPS (organizer reviews requests for their equbs)
// ─────────────────────────────────────────────────────────────────────────────
function Memberships({ theme }) {
  const [items, setItems]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]         = useState('pending');
  const [busyId, setBusyId]         = useState(null);
  const s = ms(theme);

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
    if (res) load(); else Alert.alert('Action failed.');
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
              <Text style={s.meta} numberOfLines={1}>{m.equb_name}  ·  {new Date(m.created_at).toLocaleDateString()}</Text>
              {m.request_note ? <Text style={s.note} numberOfLines={2}>"{m.request_note}"</Text> : null}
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

const ms = (t) => StyleSheet.create({
  chip:      { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive:{ backgroundColor: t.primary, borderColor: t.primary },
  chipText:  { color: t.textMuted, fontSize: 12, fontWeight: '700' },
  row:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  name:      { color: t.text, fontWeight: '700', fontSize: 14 },
  meta:      { color: t.textMuted, fontSize: 11, marginTop: 2 },
  note:      { color: t.textMuted, fontSize: 11, marginTop: 4, fontStyle: 'italic' },
  btn:       { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, minWidth: 36, alignItems: 'center' },
  btnTxt:    { color: '#fff', fontWeight: '800', fontSize: 12 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MEETINGS (organizer schedules + records attendance)
// ─────────────────────────────────────────────────────────────────────────────
function Meetings({ theme }) {
  const [items, setItems]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating]     = useState(false);
  const [equbs, setEqubs]           = useState([]);
  const [form, setForm]             = useState({ title: '', equb: '', scheduled_date: '', agenda: '' });
  const [saving, setSaving]         = useState(false);
  // attendance view
  const [attendMeeting, setAttendMeeting] = useState(null);
  const [attendMembers, setAttendMembers] = useState([]);
  const [attendMap, setAttendMap]   = useState({});
  const [attendSaving, setAttendSaving] = useState(false);
  const s = mts(theme);

  const load = useCallback(async () => {
    const [meetings, eq] = await Promise.all([
      safe(() => api.get('/meetings/').then(r => r.data)),
      safe(() => api.get('/equbs/my/').then(r => r.data)),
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

  const openAttendance = async (meeting) => {
    setAttendMeeting(meeting);
    const data = await safe(() => api.get('/memberships/', { params: { equb: meeting.equb } }).then(r => r.data));
    const approved = Array.isArray(data) ? data.filter(m => m.status === 'approved') : [];
    setAttendMembers(approved);
    // Pre-fill from existing
    const init = {};
    (meeting.attendances || []).forEach(a => { init[a.membership] = a.status; });
    approved.forEach(m => { if (!init[m.id]) init[m.id] = 'absent'; });
    setAttendMap(init);
  };

  const saveAttendance = async () => {
    setAttendSaving(true);
    const records = Object.entries(attendMap).map(([mid, status]) => ({ membership: Number(mid), status }));
    const res = await safe(() => api.post(`/meetings/${attendMeeting.id}/attendance/`, { records }).then(r => r.data));
    setAttendSaving(false);
    if (res) { Alert.alert('Attendance saved!'); setAttendMeeting(null); load(); }
    else Alert.alert('Failed to save attendance.');
  };

  const ATTEND_STATUSES = ['present', 'absent', 'excused'];

  if (loading) return <LoadingScreen />;

  // Attendance recorder overlay
  if (attendMeeting) {
    return (
      <View style={{ flex: 1 }}>
        <Pressable onPress={() => setAttendMeeting(null)} style={s.backBtn}>
          <Ionicons name="arrow-back" size={18} color={theme.text} />
          <Text style={s.backText}>Back to Meetings</Text>
        </Pressable>
        <Text style={s.attendTitle}>{attendMeeting.title} — Attendance</Text>
        <FlatList
          data={attendMembers}
          keyExtractor={item => String(item.id)}
          ListEmptyComponent={<EmptyState icon="👥" title="No approved members" />}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item: m }) => (
            <View style={s.attendRow}>
              <Text style={s.attendName} numberOfLines={1}>{m.user_full_name}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {ATTEND_STATUSES.map(st => (
                  <Pressable key={st} onPress={() => setAttendMap(p => ({ ...p, [m.id]: st }))}
                    style={[s.attendBtn, {
                      backgroundColor: attendMap[m.id] === st
                        ? (st === 'present' ? theme.success : st === 'excused' ? theme.warning : theme.danger)
                        : theme.cardAlt,
                      borderColor: attendMap[m.id] === st
                        ? (st === 'present' ? theme.success : st === 'excused' ? theme.warning : theme.danger)
                        : theme.border,
                    }]}>
                    <Text style={{ color: attendMap[m.id] === st ? '#fff' : theme.textMuted, fontSize: 10, fontWeight: '700', textTransform: 'capitalize' }}>
                      {st.charAt(0).toUpperCase() + st.slice(1)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        />
        <Pressable onPress={saveAttendance} disabled={attendSaving}
          style={[s.saveBtn, { margin: 14 }, attendSaving && { opacity: 0.6 }]}>
          {attendSaving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnTxt}>Save Attendance</Text>}
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={() => setCreating(c => !c)} style={s.addRow}>
        <Ionicons name={creating ? 'close-circle-outline' : 'add-circle-outline'} size={18} color={theme.primary} />
        <Text style={s.addText}>{creating ? 'Cancel' : 'Schedule Meeting'}</Text>
      </Pressable>

      {creating && (
        <View style={s.form}>
          <Text style={s.formTitle}>New Meeting</Text>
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
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}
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
            <Pressable onPress={() => openAttendance(m)} style={s.attendanceLinkBtn}>
              <Ionicons name="people-outline" size={14} color={theme.primary} />
              <Text style={s.attendanceLinkText}>Record Attendance ({m.attendee_count ?? 0})</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const mts = (t) => StyleSheet.create({
  addRow:          { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  addText:         { color: t.primary, fontWeight: '700', fontSize: 14 },
  form:            { backgroundColor: t.card, margin: 12, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: t.border },
  formTitle:       { color: t.text, fontWeight: '800', fontSize: 14, marginBottom: 10 },
  input:           { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, borderWidth: 1, borderColor: t.border, marginBottom: 8 },
  chip:            { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive:      { backgroundColor: t.primary, borderColor: t.primary },
  chipText:        { color: t.textMuted, fontSize: 11, fontWeight: '700' },
  saveBtn:         { backgroundColor: t.primary, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  saveBtnTxt:      { color: '#fff', fontWeight: '800', fontSize: 14 },
  card:            { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  title:           { color: t.text, fontWeight: '800', fontSize: 14, flex: 1 },
  meta:            { color: t.textMuted, fontSize: 12, marginTop: 4 },
  agenda:          { color: t.textMuted, fontSize: 12, marginTop: 4, fontStyle: 'italic' },
  attendanceLinkBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 },
  attendanceLinkText:{ color: t.primary, fontWeight: '700', fontSize: 12 },
  backBtn:         { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  backText:        { color: t.text, fontSize: 14, fontWeight: '600' },
  attendTitle:     { color: t.text, fontWeight: '800', fontSize: 16, padding: 14, paddingBottom: 8 },
  attendRow:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  attendName:      { color: t.text, fontWeight: '600', fontSize: 13, flex: 1, marginRight: 8 },
  attendBtn:       { borderRadius: 8, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 5 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function OrganizerEqubMgmt() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState('equbs');

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Equb Management" />
      <SubTabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />
      {activeTab === 'equbs'       && <EqubGroups theme={theme} />}
      {activeTab === 'memberships' && <Memberships theme={theme} />}
      {activeTab === 'meetings'    && <Meetings theme={theme} />}
    </View>
  );
}
