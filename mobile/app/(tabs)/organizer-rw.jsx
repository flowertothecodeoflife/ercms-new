/**
 * Rotations & Withdrawals tab — organizer role.
 * Sub-tabs: Rotations · Withdrawals
 * Mirrors: /rotations · /withdrawals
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

const TABS = [
  { key: 'rotations',   label: 'Rotations' },
  { key: 'withdrawals', label: 'Withdrawals' },
];

// ─────────────────────────────────────────────────────────────────────────────
// ROTATIONS
// ─────────────────────────────────────────────────────────────────────────────
function Rotations({ theme }) {
  const [schedules, setSchedules]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating]     = useState(false);
  const [equbs, setEqubs]           = useState([]);
  const [form, setForm]             = useState({ equb: '', start_date: '' });
  const [saving, setSaving]         = useState(false);
  // entry management
  const [expanded, setExpanded]     = useState(null); // schedule id
  const [entryForm, setEntryForm]   = useState({ membership: '', position: '', expected_payout_date: '' });
  const [members, setMembers]       = useState([]);
  const [entrySaving, setEntrySaving] = useState(false);
  const s = rs(theme);

  const load = useCallback(async () => {
    const [sched, eq] = await Promise.all([
      safe(() => api.get('/rotations/').then(r => r.data)),
      safe(() => api.get('/equbs/my/').then(r => r.data)),
    ]);
    setSchedules(Array.isArray(sched) ? sched : []);
    setEqubs(Array.isArray(eq) ? eq.filter(e => e.status === 'active') : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const createSchedule = async () => {
    if (!form.equb || !form.start_date) {
      Alert.alert('Equb and start date are required.'); return;
    }
    setSaving(true);
    const res = await safe(() => api.post('/rotations/', { equb: Number(form.equb), start_date: form.start_date }).then(r => r.data));
    setSaving(false);
    if (res) { setCreating(false); setForm({ equb: '', start_date: '' }); load(); }
    else Alert.alert('Failed to create rotation schedule.');
  };

  const toggleExpand = async (sc) => {
    if (expanded === sc.id) { setExpanded(null); return; }
    setExpanded(sc.id);
    // load members for this equb to allow adding entries
    const data = await safe(() => api.get('/memberships/', { params: { equb: sc.equb } }).then(r => r.data));
    setMembers(Array.isArray(data) ? data.filter(m => m.status === 'approved') : []);
    setEntryForm({ membership: '', position: '', expected_payout_date: '' });
  };

  const addEntry = async (scheduleId) => {
    if (!entryForm.membership || !entryForm.position) {
      Alert.alert('Member and position are required.'); return;
    }
    setEntrySaving(true);
    const res = await safe(() => api.post(`/rotations/${scheduleId}/entries/`, {
      membership: Number(entryForm.membership),
      position: Number(entryForm.position),
      ...(entryForm.expected_payout_date ? { expected_payout_date: entryForm.expected_payout_date } : {}),
    }).then(r => r.data));
    setEntrySaving(false);
    if (res) { load(); setEntryForm({ membership: '', position: '', expected_payout_date: '' }); }
    else Alert.alert('Failed to add entry.');
  };

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={() => setCreating(c => !c)} style={s.addRow}>
        <Ionicons name={creating ? 'close-circle-outline' : 'add-circle-outline'} size={18} color={theme.primary} />
        <Text style={s.addText}>{creating ? 'Cancel' : 'Create Rotation Schedule'}</Text>
      </Pressable>

      {creating && (
        <View style={s.form}>
          <Text style={s.formTitle}>New Rotation Schedule</Text>
          <TextInput style={s.input} placeholder="Start Date (YYYY-MM-DD) *"
            placeholderTextColor={theme.textMuted} value={form.start_date}
            onChangeText={v => setForm(p => ({ ...p, start_date: v }))} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}
            contentContainerStyle={{ gap: 6, flexDirection: 'row' }}>
            {equbs.map(eq => (
              <Pressable key={eq.id} onPress={() => setForm(p => ({ ...p, equb: String(eq.id) }))}
                style={[s.chip, String(form.equb) === String(eq.id) && s.chipActive]}>
                <Text style={[s.chipText, String(form.equb) === String(eq.id) && { color: '#fff' }]}>{eq.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable onPress={createSchedule} disabled={saving} style={[s.saveBtn, saving && { opacity: 0.6 }]}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnTxt}>Create</Text>}
          </Pressable>
        </View>
      )}

      <FlatList
        data={schedules}
        keyExtractor={item => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={<EmptyState icon="🔄" title="No rotation schedules" subtitle="Create one above." />}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item: sc }) => (
          <View style={s.card}>
            <Pressable onPress={() => toggleExpand(sc)} style={s.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={s.schedName} numberOfLines={1}>{sc.equb_name || `Schedule #${sc.id}`}</Text>
                <Text style={s.schedMeta}>
                  {sc.total_entries ?? (sc.entries?.length ?? 0)} entries  ·  starts {sc.start_date || '—'}
                </Text>
              </View>
              <StatusBadge status={sc.status} />
              <Ionicons name={expanded === sc.id ? 'chevron-up' : 'chevron-down'} size={16} color={theme.textMuted} style={{ marginLeft: 8 }} />
            </Pressable>

            {expanded === sc.id && (
              <View style={s.detail}>
                {/* Existing entries */}
                {(sc.entries || []).map(e => (
                  <View key={e.id} style={s.entryRow}>
                    <Text style={s.entryPos}>#{e.position}</Text>
                    <Text style={s.entryName} numberOfLines={1}>{e.member_name || `Member #${e.membership}`}</Text>
                    <Text style={s.entryDate}>{e.expected_payout_date || '—'}</Text>
                    <StatusBadge status={e.status} />
                  </View>
                ))}
                {/* Add entry */}
                <Text style={s.addEntryTitle}>Add Member to Schedule</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}
                  contentContainerStyle={{ gap: 6, flexDirection: 'row' }}>
                  {members.map(m => (
                    <Pressable key={m.id} onPress={() => setEntryForm(p => ({ ...p, membership: String(m.id) }))}
                      style={[s.chip, String(entryForm.membership) === String(m.id) && s.chipActive]}>
                      <Text style={[s.chipText, String(entryForm.membership) === String(m.id) && { color: '#fff' }]}
                        numberOfLines={1}>
                        {m.user_full_name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput style={[s.input, { flex: 1 }]} placeholder="Position #" keyboardType="numeric"
                    placeholderTextColor={theme.textMuted}
                    value={entryForm.position} onChangeText={v => setEntryForm(p => ({ ...p, position: v }))} />
                  <TextInput style={[s.input, { flex: 1.5 }]} placeholder="Expected date"
                    placeholderTextColor={theme.textMuted}
                    value={entryForm.expected_payout_date} onChangeText={v => setEntryForm(p => ({ ...p, expected_payout_date: v }))} />
                </View>
                <Pressable onPress={() => addEntry(sc.id)} disabled={entrySaving}
                  style={[s.saveBtn, { marginTop: 6 }, entrySaving && { opacity: 0.6 }]}>
                  {entrySaving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnTxt}>Add Entry</Text>}
                </Pressable>
              </View>
            )}
          </View>
        )}
      />
    </View>
  );
}

const rs = (t) => StyleSheet.create({
  addRow:       { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  addText:      { color: t.primary, fontWeight: '700', fontSize: 14 },
  form:         { backgroundColor: t.card, margin: 12, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: t.border },
  formTitle:    { color: t.text, fontWeight: '800', fontSize: 14, marginBottom: 10 },
  input:        { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, borderWidth: 1, borderColor: t.border, marginBottom: 8 },
  chip:         { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive:   { backgroundColor: t.primary, borderColor: t.primary },
  chipText:     { color: t.textMuted, fontSize: 11, fontWeight: '700' },
  saveBtn:      { backgroundColor: t.primary, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  saveBtnTxt:   { color: '#fff', fontWeight: '800', fontSize: 14 },
  card:         { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, borderWidth: 1, borderColor: t.border, overflow: 'hidden' },
  cardHeader:   { flexDirection: 'row', alignItems: 'center', padding: 14 },
  schedName:    { color: t.text, fontWeight: '800', fontSize: 14 },
  schedMeta:    { color: t.textMuted, fontSize: 12, marginTop: 2 },
  detail:       { borderTopWidth: 1, borderTopColor: t.border, padding: 14 },
  entryRow:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderTopWidth: 1, borderTopColor: t.border, gap: 8 },
  entryPos:     { color: t.textMuted, fontSize: 11, minWidth: 24 },
  entryName:    { color: t.text, fontWeight: '600', fontSize: 12, flex: 1 },
  entryDate:    { color: t.textMuted, fontSize: 11, marginRight: 4 },
  addEntryTitle:{ color: t.text, fontWeight: '700', fontSize: 13, marginTop: 10, marginBottom: 6 },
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
  const s = ws(theme);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/withdrawals/').then(r => r.data));
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const review = (id, action) => {
    Alert.alert(
      action === 'approve' ? 'Approve Withdrawal' : 'Reject Withdrawal',
      'Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', style: action === 'reject' ? 'destructive' : 'default', onPress: async () => {
          setBusyId(id);
          const res = await safe(() => api.post(`/withdrawals/${id}/review/`, { action }).then(r => r.data));
          setBusyId(null);
          if (res) load(); else Alert.alert('Action failed.');
        }},
      ]
    );
  };

  const statuses = ['pending', 'approved', 'rejected', 'all'];
  const displayed = filter === 'all' ? items : items.filter(w => w.status === filter);
  const pendingCount = items.filter(w => w.status === 'pending').length;

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      {pendingCount > 0 && (
        <View style={s.banner}>
          <Ionicons name="time-outline" size={15} color={theme.warning} />
          <Text style={s.bannerTxt}>{pendingCount} request{pendingCount > 1 ? 's' : ''} awaiting your review</Text>
        </View>
      )}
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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text style={s.name} numberOfLines={1}>{w.user_full_name || w.user_name}</Text>
                <Text style={s.meta}>{w.equb_name}  ·  {new Date(w.created_at).toLocaleDateString()}</Text>
                {w.reason ? <Text style={s.reason} numberOfLines={3}>{w.reason}</Text> : null}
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
            {w.review_note ? <Text style={s.reviewNote}>Note: {w.review_note}</Text> : null}
          </View>
        )}
      />
    </View>
  );
}

const ws = (t) => StyleSheet.create({
  banner:    { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.warning + '22', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.warning + '44' },
  bannerTxt: { color: t.warning, fontWeight: '700', fontSize: 13 },
  chip:      { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive:{ backgroundColor: t.primary, borderColor: t.primary },
  chipText:  { color: t.textMuted, fontSize: 12, fontWeight: '700' },
  card:      { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  name:      { color: t.text, fontWeight: '700', fontSize: 14 },
  meta:      { color: t.textMuted, fontSize: 12, marginTop: 2 },
  reason:    { color: t.textMuted, fontSize: 12, marginTop: 6, lineHeight: 18, fontStyle: 'italic' },
  reviewNote:{ color: t.textMuted, fontSize: 11, marginTop: 6, fontStyle: 'italic' },
  btn:       { borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  btnTxt:    { color: '#fff', fontWeight: '800', fontSize: 13 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function OrganizerRW() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState('rotations');

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Rotations & Withdrawals" />
      <SubTabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />
      {activeTab === 'rotations'   && <Rotations theme={theme} />}
      {activeTab === 'withdrawals' && <Withdrawals theme={theme} />}
    </View>
  );
}
