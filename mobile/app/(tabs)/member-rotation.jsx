/**
 * Rotation & Request tab — member role.
 * Sub-tabs: Schedule · Withdrawal Request
 * Mirrors: /my-rotation · /withdrawal-request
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
  { key: 'schedule',   label: 'Schedule' },
  { key: 'withdrawal', label: 'Withdrawal Request' },
];

// ─────────────────────────────────────────────────────────────────────────────
// ROTATION SCHEDULE
// ─────────────────────────────────────────────────────────────────────────────
function RotationSchedule({ theme }) {
  const [entries, setEntries]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const s = rss(theme);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/rotations/my/').then(r => r.data));
    setEntries(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  if (loading) return <LoadingScreen />;

  return (
    <FlatList
      data={entries}
      keyExtractor={item => String(item.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
      ListEmptyComponent={
        <EmptyState icon="🔄" title="No rotation positions yet"
          subtitle="Contact your Equb organizer to be added to the rotation schedule." />
      }
      contentContainerStyle={{ padding: 12, paddingBottom: 32 }}
      renderItem={({ item: entry }) => {
        const isNext      = entry.status === 'scheduled';
        const isCompleted = entry.status === 'completed';
        const borderColor = isCompleted ? theme.success : isNext ? theme.primary : theme.border;

        return (
          <View style={[s.card, { borderLeftColor: borderColor, borderLeftWidth: 4 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[s.posBadge, { backgroundColor: borderColor + '33' }]}>
                    <Text style={[s.posText, { color: borderColor }]}>#{entry.position}</Text>
                  </View>
                  <StatusBadge status={entry.status} />
                  {entry.has_payout && (
                    <View style={s.paidBadge}>
                      <Ionicons name="checkmark-circle" size={12} color="#fff" />
                      <Text style={s.paidText}>Paid</Text>
                    </View>
                  )}
                </View>
                <Text style={s.meta}>Expected: {entry.expected_payout_date || '—'}</Text>
                {entry.notes ? <Text style={s.notes} numberOfLines={2}>{entry.notes}</Text> : null}
              </View>
            </View>
          </View>
        );
      }}
      ListHeaderComponent={
        entries.length > 0 ? (
          <View style={s.header}>
            <Ionicons name="repeat-outline" size={18} color={theme.primary} />
            <Text style={s.headerText}>
              {entries.length} rotation slot{entries.length !== 1 ? 's' : ''} assigned
            </Text>
          </View>
        ) : null
      }
    />
  );
}

const rss = (t) => StyleSheet.create({
  header:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  headerText:{ color: t.textMuted, fontSize: 13, fontWeight: '600' },
  card:      { backgroundColor: t.card, borderRadius: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  posBadge:  { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  posText:   { fontWeight: '900', fontSize: 14 },
  paidBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#2fbf71', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 },
  paidText:  { color: '#fff', fontSize: 10, fontWeight: '800' },
  meta:      { color: t.textMuted, fontSize: 13, marginTop: 8 },
  notes:     { color: t.textMuted, fontSize: 12, marginTop: 4, fontStyle: 'italic' },
});

// ─────────────────────────────────────────────────────────────────────────────
// WITHDRAWAL REQUEST
// ─────────────────────────────────────────────────────────────────────────────
function WithdrawalRequest({ theme }) {
  const [requests, setRequests]     = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [innerTab, setInnerTab]     = useState('history');
  const [form, setForm]             = useState({ membership: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg]   = useState(null);
  const s = wrs(theme);

  const load = useCallback(async () => {
    const [reqs, mem] = await Promise.all([
      safe(() => api.get('/withdrawals/').then(r => r.data)),
      safe(() => api.get('/memberships/my/').then(r => r.data)),
    ]);
    setRequests(Array.isArray(reqs) ? reqs : []);
    setMemberships(Array.isArray(mem) ? mem.filter(m => m.status === 'approved') : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const submitRequest = async () => {
    if (!form.membership || !form.reason.trim()) {
      setSubmitMsg({ type: 'err', text: 'Please select an equb and provide a reason.' }); return;
    }
    setSubmitting(true); setSubmitMsg(null);
    const res = await safe(() => api.post('/withdrawals/', {
      membership: Number(form.membership),
      reason: form.reason,
    }).then(r => r.data));
    setSubmitting(false);
    if (res) {
      setSubmitMsg({ type: 'ok', text: 'Withdrawal request submitted. The organizer will review it shortly.' });
      setForm({ membership: '', reason: '' });
      load();
    } else {
      setSubmitMsg({ type: 'err', text: 'Failed to submit request.' });
    }
  };

  const INNER = [
    { key: 'history', label: 'My Requests' },
    { key: 'submit',  label: 'New Request' },
  ];

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      <View style={s.innerNav}>
        {INNER.map(t => (
          <Pressable key={t.key} onPress={() => setInnerTab(t.key)} style={[s.innerBtn, innerTab === t.key && s.innerBtnActive]}>
            <Text style={[s.innerBtnText, innerTab === t.key && { color: theme.primary }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {innerTab === 'history' && (
        <FlatList
          data={requests}
          keyExtractor={item => String(item.id)}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
          ListEmptyComponent={
            <EmptyState icon="📤" title="No withdrawal requests"
              subtitle="Submit a request if you need to exit an Equb group." />
          }
          contentContainerStyle={{ padding: 12, paddingBottom: 32 }}
          renderItem={({ item: r }) => (
            <View style={s.card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.equbName} numberOfLines={1}>{r.equb_name}</Text>
                  <Text style={s.meta}>{new Date(r.created_at).toLocaleDateString()}</Text>
                  {r.reason ? <Text style={s.reason} numberOfLines={3}>{r.reason}</Text> : null}
                  {r.review_note ? <Text style={s.reviewNote}>Organizer note: {r.review_note}</Text> : null}
                </View>
                <StatusBadge status={r.status} />
              </View>
            </View>
          )}
        />
      )}

      {innerTab === 'submit' && (
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
          {submitMsg && (
            <View style={[s.msgBox, submitMsg.type === 'ok' ? { backgroundColor: theme.success + '22' } : { backgroundColor: theme.danger + '22' }]}>
              <Text style={{ color: submitMsg.type === 'ok' ? theme.success : theme.danger, fontWeight: '700' }}>
                {submitMsg.text}
              </Text>
            </View>
          )}

          {memberships.length === 0 ? (
            <Text style={{ color: theme.textMuted, textAlign: 'center', marginTop: 20 }}>
              You have no active memberships to withdraw from.
            </Text>
          ) : (
            <>
              <Text style={s.fieldLabel}>Equb Group *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}
                contentContainerStyle={{ gap: 6, flexDirection: 'row' }}>
                {memberships.map(m => (
                  <Pressable key={m.id} onPress={() => setForm(p => ({ ...p, membership: String(m.id) }))}
                    style={[s.chip, String(form.membership) === String(m.id) && s.chipActive]}>
                    <Text style={[s.chipText, String(form.membership) === String(m.id) && { color: '#fff' }]}>
                      {m.equb_name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={s.fieldLabel}>Reason *</Text>
              <TextInput style={s.reasonInput} value={form.reason} onChangeText={v => setForm(p => ({ ...p, reason: v }))}
                placeholder="Please explain why you are requesting to withdraw…"
                placeholderTextColor={theme.textMuted} multiline />

              <View style={s.warningBox}>
                <Ionicons name="warning-outline" size={16} color={theme.warning} />
                <Text style={s.warningText}>
                  Submitting a withdrawal request does not automatically remove you from the Equb. The Organizer must approve it.
                </Text>
              </View>

              <Pressable onPress={submitRequest} disabled={submitting || !form.membership || !form.reason.trim()}
                style={[s.submitBtn, (submitting || !form.membership || !form.reason.trim()) && { opacity: 0.5 }]}>
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={s.submitBtnTxt}>Submit Request</Text>}
              </Pressable>
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const wrs = (t) => StyleSheet.create({
  innerNav:      { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: t.border },
  innerBtn:      { flex: 1, paddingVertical: 10, alignItems: 'center' },
  innerBtnActive:{ borderBottomWidth: 2, borderBottomColor: t.primary },
  innerBtnText:  { color: t.textMuted, fontWeight: '700', fontSize: 13 },
  card:          { backgroundColor: t.card, borderRadius: 14, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  equbName:      { color: t.text, fontWeight: '700', fontSize: 14 },
  meta:          { color: t.textMuted, fontSize: 12, marginTop: 2 },
  reason:        { color: t.textMuted, fontSize: 12, marginTop: 6, lineHeight: 18, fontStyle: 'italic' },
  reviewNote:    { color: t.primary, fontSize: 12, marginTop: 6 },
  fieldLabel:    { color: t.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  chip:          { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive:    { backgroundColor: t.primary, borderColor: t.primary },
  chipText:      { color: t.textMuted, fontSize: 12, fontWeight: '700' },
  reasonInput:   { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, borderWidth: 1, borderColor: t.border, minHeight: 100, textAlignVertical: 'top', marginBottom: 14 },
  warningBox:    { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: t.warning + '22', borderRadius: 10, padding: 12, marginBottom: 16 },
  warningText:   { color: t.warning, fontSize: 12, flex: 1, lineHeight: 18 },
  submitBtn:     { backgroundColor: t.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  submitBtnTxt:  { color: '#fff', fontWeight: '900', fontSize: 14 },
  msgBox:        { borderRadius: 10, padding: 10, marginBottom: 14 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function MemberRotation() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState('schedule');

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Rotation & Request" />
      <SubTabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />
      {activeTab === 'schedule'   && <RotationSchedule theme={theme} />}
      {activeTab === 'withdrawal' && <WithdrawalRequest theme={theme} />}
    </View>
  );
}
