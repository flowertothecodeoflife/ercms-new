/**
 * Finance & Reports tab — admin only.
 * Sub-tabs: Contributions · Payouts · Reports · Audit Log
 * Mirrors: /contributions · /payouts · /reports · /audit-log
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
import { ChartCard, BarChart, PieChart, LineChart, StatRow } from '../../src/components/Charts';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

const TABS = [
  { key: 'contributions', label: 'Contributions' },
  { key: 'payouts',       label: 'Payouts' },
  { key: 'reports',       label: 'Reports' },
  { key: 'auditlog',      label: 'Audit Log' },
];

// ─────────────────────────────────────────────────────────────────────────────
// CONTRIBUTIONS
// ─────────────────────────────────────────────────────────────────────────────
function Contributions({ theme }) {
  const [items, setItems]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]         = useState('all');
  const [search, setSearch]         = useState('');
  const [busyId, setBusyId]         = useState(null);
  const [innerTab, setInnerTab]     = useState('list'); // 'list' | 'record'
  const [equbs, setEqubs]           = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [recForm, setRecForm]       = useState({ equb: '', membership: '', amount: '', period_label: '', notes: '' });
  const [recSaving, setRecSaving]   = useState(false);
  const [recMsg, setRecMsg]         = useState(null);
  const s = contribStyles(theme);

  const load = useCallback(async () => {
    const [data, eq] = await Promise.all([
      safe(() => api.get('/contributions/').then(r => r.data)),
      safe(() => api.get('/equbs/').then(r => r.data)),
    ]);
    setItems(Array.isArray(data) ? data : []);
    setEqubs(Array.isArray(eq) ? eq.filter(e => e.status === 'active') : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const verify = async (id) => {
    Alert.alert('Verify Contribution', 'Mark as verified?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Verify', onPress: async () => {
        setBusyId(id);
        const res = await safe(() => api.patch(`/contributions/${id}/verify/`).then(r => r.data));
        setBusyId(null);
        if (res) setItems(prev => prev.map(c => c.id === id ? { ...c, status: 'verified' } : c));
        else Alert.alert('Verification failed.');
      }},
    ]);
  };

  const reject = async (id) => {
    Alert.alert('Reject Contribution', 'Mark as rejected?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reject', style: 'destructive', onPress: async () => {
        setBusyId(id);
        const res = await safe(() => api.patch(`/contributions/${id}/flag/`).then(r => r.data));
        setBusyId(null);
        if (res) setItems(prev => prev.map(c => c.id === id ? { ...c, status: 'rejected' } : c));
        else Alert.alert('Action failed.');
      }},
    ]);
  };

  const loadMembers = async (equbId) => {
    const data = await safe(() => api.get('/memberships/', { params: { equb: equbId } }).then(r => r.data));
    setMemberships(Array.isArray(data) ? data.filter(m => m.status === 'approved') : []);
  };

  const record = async () => {
    if (!recForm.membership || !recForm.amount || !recForm.period_label) {
      setRecMsg({ type: 'err', text: 'Member, amount, and period are required.' }); return;
    }
    setRecSaving(true); setRecMsg(null);
    const res = await safe(() => api.post('/contributions/', {
      membership: Number(recForm.membership),
      amount: recForm.amount,
      period_label: recForm.period_label,
      notes: recForm.notes,
    }).then(r => r.data));
    setRecSaving(false);
    if (res) {
      setRecMsg({ type: 'ok', text: `Recorded — ref: ${res.transaction_reference || res.id}` });
      setRecForm({ equb: '', membership: '', amount: '', period_label: '', notes: '' });
      load();
    } else {
      setRecMsg({ type: 'err', text: 'Failed to record contribution.' });
    }
  };

  const statuses = ['all', 'submitted', 'verified', 'rejected', 'outstanding'];
  const displayed = items.filter(c => {
    if (filter !== 'all' && c.status !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (c.member_name || c.user_name || '').toLowerCase().includes(q)
          || (c.equb_name || '').toLowerCase().includes(q)
          || (c.transaction_reference || '').toLowerCase().includes(q);
    }
    return true;
  });
  const pendingCount = items.filter(c => c.status === 'submitted').length;

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      {/* Inner nav: List / Record New */}
      <View style={s.innerNav}>
        {[{ key: 'list', label: 'All' }, { key: 'pending', label: `Pending${pendingCount > 0 ? ` (${pendingCount})` : ''}` }, { key: 'record', label: 'Record New' }].map(t => (
          <Pressable key={t.key} onPress={() => setInnerTab(t.key)} style={[s.innerBtn, innerTab === t.key && s.innerBtnActive]}>
            <Text style={[s.innerBtnText, innerTab === t.key && { color: theme.primary }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {(innerTab === 'list' || innerTab === 'pending') && (
        <>
          <View style={s.searchRow}>
            <Ionicons name="search-outline" size={14} color={theme.textMuted} style={{ marginRight: 5 }} />
            <TextInput style={s.searchInput} value={search} onChangeText={setSearch}
              placeholder="Search member, equb, ref…" placeholderTextColor={theme.textMuted} autoCorrect={false} />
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
          <FlatList
            data={innerTab === 'pending' ? items.filter(c => c.status === 'submitted') : displayed}
            keyExtractor={item => String(item.id)}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
            ListEmptyComponent={<EmptyState icon="💵" title="No contributions" />}
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item: c }) => (
              <View style={s.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.name} numberOfLines={1}>{c.member_name || c.user_name || `User #${c.user}`}</Text>
                    <Text style={s.meta}>{c.equb_name}  ·  {c.period_label}</Text>
                    <Text style={s.ref} numberOfLines={1}>{c.transaction_reference}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={s.amount}>{fmtETB(c.amount)}</Text>
                    <StatusBadge status={c.status} />
                  </View>
                </View>
                {c.status === 'submitted' && (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <Pressable onPress={() => verify(c.id)} disabled={busyId === c.id}
                      style={[s.btn, { backgroundColor: theme.success, flex: 1 }]}>
                      {busyId === c.id ? <ActivityIndicator size="small" color="#fff" /> : <Text style={s.btnTxt}>✓ Verify</Text>}
                    </Pressable>
                    <Pressable onPress={() => reject(c.id)} disabled={busyId === c.id}
                      style={[s.btn, { backgroundColor: theme.danger, flex: 1 }]}>
                      <Text style={s.btnTxt}>✕ Reject</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            )}
          />
        </>
      )}

      {innerTab === 'record' && (
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
          <Text style={s.formTitle}>Record Contribution on Behalf of Member</Text>
          {recMsg && (
            <View style={[s.msgBox, recMsg.type === 'ok' ? { backgroundColor: theme.success + '22' } : { backgroundColor: theme.danger + '22' }]}>
              <Text style={{ color: recMsg.type === 'ok' ? theme.success : theme.danger, fontWeight: '700' }}>{recMsg.text}</Text>
            </View>
          )}
          <Text style={s.fieldLabel}>Equb Group *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}
            contentContainerStyle={{ gap: 6, flexDirection: 'row' }}>
            {equbs.map(eq => (
              <Pressable key={eq.id} onPress={() => { setRecForm(p => ({ ...p, equb: String(eq.id), membership: '', amount: String(eq.contribution_amount || '') })); loadMembers(eq.id); }}
                style={[s.chip, String(recForm.equb) === String(eq.id) && s.chipActive]}>
                <Text style={[s.chipText, String(recForm.equb) === String(eq.id) && { color: '#fff' }]}>{eq.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {memberships.length > 0 && (
            <>
              <Text style={s.fieldLabel}>Member *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}
                contentContainerStyle={{ gap: 6, flexDirection: 'row' }}>
                {memberships.map(m => (
                  <Pressable key={m.id} onPress={() => setRecForm(p => ({ ...p, membership: String(m.id) }))}
                    style={[s.chip, String(recForm.membership) === String(m.id) && s.chipActive]}>
                    <Text style={[s.chipText, String(recForm.membership) === String(m.id) && { color: '#fff' }]}>{m.user_full_name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          )}
          {[
            { label: 'Period (e.g. 2026-10) *', key: 'period_label' },
            { label: 'Amount (ETB) *', key: 'amount', numeric: true },
            { label: 'Notes (optional)', key: 'notes' },
          ].map(f => (
            <View key={f.key} style={{ marginBottom: 12 }}>
              <Text style={s.fieldLabel}>{f.label}</Text>
              <TextInput style={s.input} value={recForm[f.key]} onChangeText={v => setRecForm(p => ({ ...p, [f.key]: v }))}
                placeholderTextColor={theme.textMuted} keyboardType={f.numeric ? 'numeric' : 'default'} />
            </View>
          ))}
          <Pressable onPress={record} disabled={recSaving} style={[s.saveBtn, recSaving && { opacity: 0.6 }]}>
            {recSaving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnTxt}>Record Contribution</Text>}
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}

const contribStyles = (t) => StyleSheet.create({
  innerNav:      { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: t.border },
  innerBtn:      { flex: 1, paddingVertical: 10, alignItems: 'center' },
  innerBtnActive:{ borderBottomWidth: 2, borderBottomColor: t.primary },
  innerBtnText:  { color: t.textMuted, fontWeight: '700', fontSize: 13 },
  searchRow:     { flexDirection: 'row', alignItems: 'center', backgroundColor: t.card, borderRadius: 10, margin: 10, marginBottom: 0, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: t.border },
  searchInput:   { flex: 1, color: t.text, fontSize: 13 },
  chip:          { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive:    { backgroundColor: t.primary, borderColor: t.primary },
  chipText:      { color: t.textMuted, fontSize: 11, fontWeight: '700' },
  card:          { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  name:          { color: t.text, fontWeight: '700', fontSize: 14 },
  meta:          { color: t.textMuted, fontSize: 12, marginTop: 2 },
  ref:           { color: t.textMuted, fontSize: 11, fontFamily: 'monospace', marginTop: 2 },
  amount:        { color: t.primary, fontWeight: '900', fontSize: 15 },
  btn:           { borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  btnTxt:        { color: '#fff', fontWeight: '800', fontSize: 13 },
  formTitle:     { color: t.text, fontWeight: '800', fontSize: 15, marginBottom: 12 },
  fieldLabel:    { color: t.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  input:         { backgroundColor: t.cardAlt, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, borderWidth: 1, borderColor: t.border },
  msgBox:        { borderRadius: 10, padding: 10, marginBottom: 12 },
  saveBtn:       { backgroundColor: t.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 8 },
  saveBtnTxt:    { color: '#fff', fontWeight: '900', fontSize: 14 },
});

// ─────────────────────────────────────────────────────────────────────────────
// PAYOUTS
// ─────────────────────────────────────────────────────────────────────────────
function Payouts({ theme }) {
  const [items, setItems]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]         = useState('all');
  const [busyId, setBusyId]         = useState(null);
  const s = payoutsStyles(theme);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/payouts/').then(r => r.data));
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const markPaid = (id) => {
    Alert.alert('Confirm Payout', 'Mark this payout as paid?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: async () => {
        setBusyId(id);
        const res = await safe(() => api.patch(`/payouts/${id}/mark-paid/`).then(r => r.data));
        setBusyId(null);
        if (res) setItems(prev => prev.map(p => p.id === id ? { ...p, status: 'paid' } : p));
        else Alert.alert('Action failed.');
      }},
    ]);
  };

  const statuses = ['all', 'pending', 'paid', 'cancelled'];
  const displayed = filter === 'all' ? items : items.filter(p => p.status === filter);
  const pendingCount = items.filter(p => p.status === 'pending').length;

  const totalPaid = items.filter(p => p.status === 'paid').reduce((s, p) => s + Number(p.amount || 0), 0);

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      {/* Summary */}
      <View style={s.summaryRow}>
        <View style={s.sumCard}><Text style={s.sumVal}>{pendingCount}</Text><Text style={s.sumLbl}>Pending</Text></View>
        <View style={s.sumCard}><Text style={s.sumVal}>{items.filter(p => p.status === 'paid').length}</Text><Text style={s.sumLbl}>Paid</Text></View>
        <View style={[s.sumCard, { flex: 2 }]}><Text style={[s.sumVal, { color: theme.success }]}>{fmtETB(totalPaid)}</Text><Text style={s.sumLbl}>Total Disbursed</Text></View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 6, flexDirection: 'row' }}>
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
        ListEmptyComponent={<EmptyState icon="📤" title="No payouts" />}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item: p }) => (
          <View style={s.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={s.name} numberOfLines={1}>{p.recipient_name || p.user_name || `User #${p.user}`}</Text>
                <Text style={s.meta}>{p.equb_name}  ·  Round {p.round ?? '—'}</Text>
                <Text style={s.meta}>{p.scheduled_date || p.payout_date || '—'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text style={s.amount}>{fmtETB(p.amount)}</Text>
                <StatusBadge status={p.status} />
              </View>
            </View>
            {p.status === 'pending' && (
              <Pressable onPress={() => markPaid(p.id)} disabled={busyId === p.id}
                style={[s.payBtn, busyId === p.id && { opacity: 0.6 }]}>
                {busyId === p.id ? <ActivityIndicator size="small" color="#fff" /> : <Text style={s.payBtnTxt}>Mark as Paid</Text>}
              </Pressable>
            )}
          </View>
        )}
      />
    </View>
  );
}

const payoutsStyles = (t) => StyleSheet.create({
  summaryRow: { flexDirection: 'row', gap: 8, padding: 12 },
  sumCard:    { flex: 1, backgroundColor: t.card, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: t.border },
  sumVal:     { color: t.text, fontWeight: '900', fontSize: 20 },
  sumLbl:     { color: t.textMuted, fontSize: 10, marginTop: 2 },
  chip:       { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive: { backgroundColor: t.primary, borderColor: t.primary },
  chipText:   { color: t.textMuted, fontSize: 12, fontWeight: '700' },
  card:       { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, padding: 14, borderWidth: 1, borderColor: t.border },
  name:       { color: t.text, fontWeight: '700', fontSize: 14 },
  meta:       { color: t.textMuted, fontSize: 12, marginTop: 2 },
  amount:     { color: t.primary, fontWeight: '900', fontSize: 16 },
  payBtn:     { backgroundColor: t.success, borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 10 },
  payBtnTxt:  { color: '#fff', fontWeight: '800', fontSize: 13 },
});

// ─────────────────────────────────────────────────────────────────────────────
// REPORTS  (Phase 8: charts added)
// ─────────────────────────────────────────────────────────────────────────────
const ROLE_COLORS = {
  admin: '#6c63ff', organizer: '#2fbf71',
  treasurer: '#f4a81d', member: '#5b8dee', auditor: '#e5484d',
};
const STATUS_COLORS = {
  active: '#2fbf71', draft: '#9aa0c3', suspended: '#f4a81d',
  completed: '#5b8dee', cancelled: '#e5484d',
};

function Reports({ theme }) {
  const [equbs, setEqubs]           = useState([]);
  const [selected, setSelected]     = useState('');
  const [innerTab, setInnerTab]     = useState('summary');
  const [data, setData]             = useState({});
  const [loading, setLoading]       = useState(false);
  const [equbsLoading, setEqubsLoading] = useState(true);
  const [overview, setOverview]     = useState(null);
  const s = reportsStyles(theme);

  useEffect(() => {
    Promise.all([
      safe(() => api.get('/equbs/').then(r => r.data)),
      safe(() => api.get('/reports/system-overview/').then(r => r.data)),
    ]).then(([eq, ov]) => {
      setEqubs(Array.isArray(eq) ? eq : []);
      setOverview(ov);
      setEqubsLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    const endpoints = {
      summary:       `/reports/financial-summary/?equb=${selected}`,
      contributions: `/contributions/?equb=${selected}`,
      payouts:       `/payouts/?equb=${selected}`,
      memberships:   `/memberships/?equb=${selected}`,
    };
    safe(() => api.get(endpoints[innerTab]).then(r => r.data)).then(d => {
      setData(prev => ({ ...prev, [innerTab]: d }));
      setLoading(false);
    });
  }, [selected, innerTab]);

  if (equbsLoading) return <LoadingScreen />;

  // ── System overview charts ─────────────────────────────────────────────────
  const equbStatusPie = overview?.equbs ? [
    { label: 'Active',    value: overview.equbs.active    || 0, color: STATUS_COLORS.active },
    { label: 'Draft',     value: overview.equbs.draft     || 0, color: STATUS_COLORS.draft },
    { label: 'Suspended', value: overview.equbs.suspended || 0, color: STATUS_COLORS.suspended },
    { label: 'Completed', value: overview.equbs.completed || 0, color: STATUS_COLORS.completed },
    { label: 'Cancelled', value: overview.equbs.cancelled || 0, color: STATUS_COLORS.cancelled },
  ].filter(d => d.value > 0) : [];

  const usersByRoleBar = overview?.users?.by_role
    ? Object.entries(overview.users.by_role).map(([role, count]) => ({
        label: role.charAt(0).toUpperCase() + role.slice(1),
        value: count,
        color: ROLE_COLORS[role] || theme.primary,
      }))
    : [];

  const contribStatusBar = overview?.contributions ? [
    { label: 'Verified', value: overview.contributions.verified || 0, color: theme.success },
    { label: 'Pending',  value: overview.contributions.pending  || 0, color: theme.warning },
    { label: 'Failed',   value: overview.contributions.failed   || 0, color: theme.danger  },
  ].filter(d => d.value > 0) : [];

  // ── Per-equb summary chart ─────────────────────────────────────────────────
  const summaryBar = data.summary ? [
    { label: 'Collected', value: Number(data.summary.total_contributed || 0), color: theme.success },
    { label: 'Paid Out',  value: Number(data.summary.total_paid_out    || 0), color: theme.primary },
    { label: 'Balance',   value: Number(data.summary.balance           || 0), color: theme.warning },
  ] : [];

  const INNER = [
    { key: 'summary',       label: 'Summary' },
    { key: 'contributions', label: 'Contributions' },
    { key: 'payouts',       label: 'Payouts' },
    { key: 'memberships',   label: 'Members' },
  ];

  return (
    <View style={{ flex: 1 }}>

      {/* ── System overview charts (always visible) ──────────────── */}
      {overview && (
        <ScrollView
          style={{ flexGrow: 0, maxHeight: 340 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 12 }}
          nestedScrollEnabled
        >
          <Text style={s.overviewTitle}>System Overview</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            {[
              { label: 'Users',   value: overview.users?.total          ?? '—', icon: '👥' },
              { label: 'Equbs',   value: overview.equbs?.total          ?? '—', icon: '🏦' },
              { label: 'Contribs',value: overview.contributions?.total  ?? '—', icon: '💵' },
              { label: 'Payouts', value: overview.payouts?.total        ?? '—', icon: '📤' },
            ].map(c => (
              <View key={c.label} style={s.miniCard}>
                <Text style={s.miniIcon}>{c.icon}</Text>
                <Text style={s.miniVal}>{c.value}</Text>
                <Text style={s.miniLbl}>{c.label}</Text>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {equbStatusPie.length > 0 && (
              <ChartCard title="Equb Status" theme={theme} style={{ flex: 1 }}>
                <PieChart data={equbStatusPie} size={100} theme={theme} />
              </ChartCard>
            )}
            {usersByRoleBar.length > 0 && (
              <ChartCard title="Users by Role" theme={theme} style={{ flex: 1 }}>
                <BarChart data={usersByRoleBar} height={120} theme={theme} />
              </ChartCard>
            )}
          </View>
        </ScrollView>
      )}

      {/* ── Equb picker ──────────────────────────────────────────── */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 6, flexDirection: 'row' }}>
        {equbs.map(eq => (
          <Pressable key={eq.id} onPress={() => setSelected(String(eq.id))}
            style={[s.chip, String(selected) === String(eq.id) && s.chipActive]}>
            <Text style={[s.chipText, String(selected) === String(eq.id) && { color: '#fff' }]} numberOfLines={1}>
              {eq.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {!selected ? (
        <EmptyState icon="📊" title="Select an Equb" subtitle="Choose an equb above to view its report." />
      ) : (
        <>
          <SubTabBar tabs={INNER} active={innerTab} onChange={setInnerTab} />
          {loading ? <LoadingScreen /> : (
            <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>

              {/* Summary tab — metrics + bar chart */}
              {innerTab === 'summary' && data.summary && (
                <>
                  <StatRow label="Total Collected"  value={fmtETB(data.summary.total_contributed)} accent={theme.success} theme={theme} />
                  <StatRow label="Total Paid Out"   value={fmtETB(data.summary.total_paid_out)}    accent={theme.primary} theme={theme} />
                  <StatRow label="Balance"          value={fmtETB(data.summary.balance)}           accent={theme.warning} theme={theme} />
                  <StatRow label="Contributions"    value={data.summary.contribution_count ?? '—'} theme={theme} />
                  <StatRow label="Pending Verify"   value={data.summary.pending_verification ?? '—'} accent={theme.warning} theme={theme} />
                  <StatRow label="Completed Rounds" value={data.summary.completed_rounds ?? '—'}   theme={theme} />

                  {summaryBar.some(b => b.value > 0) && (
                    <ChartCard title="Financial Summary (ETB)" theme={theme} style={{ marginTop: 16 }}>
                      <BarChart data={summaryBar} height={150} theme={theme} />
                    </ChartCard>
                  )}

                  {contribStatusBar.length > 0 && (
                    <ChartCard title="Contribution Status" theme={theme}>
                      <BarChart data={contribStatusBar} height={130} theme={theme} />
                    </ChartCard>
                  )}
                </>
              )}

              {/* Contributions / Payouts / Members tabs — list */}
              {(innerTab === 'contributions' || innerTab === 'payouts' || innerTab === 'memberships') && (
                (!data[innerTab] || data[innerTab].length === 0)
                  ? <EmptyState icon="📋" title={`No ${innerTab}`} />
                  : data[innerTab].map(item => (
                      <View key={item.id} style={s.listRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={s.rowName} numberOfLines={1}>
                            {item.member_name || item.user_full_name || item.user_name || item.recipient_name || `#${item.id}`}
                          </Text>
                          <Text style={s.rowMeta}>
                            {item.period_label || item.payout_date || item.equb_name || '—'}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 3 }}>
                          {item.amount && <Text style={s.rowAmount}>{fmtETB(item.amount)}</Text>}
                          <StatusBadge status={item.status} />
                        </View>
                      </View>
                    ))
              )}
            </ScrollView>
          )}
        </>
      )}
    </View>
  );
}

const reportsStyles = (t) => StyleSheet.create({
  overviewTitle: { color: t.text, fontWeight: '800', fontSize: 14, marginBottom: 8 },
  miniCard:  { flex: 1, minWidth: '22%', backgroundColor: t.card, borderRadius: 10, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: t.border },
  miniIcon:  { fontSize: 16 },
  miniVal:   { color: t.text, fontWeight: '900', fontSize: 16, marginTop: 2 },
  miniLbl:   { color: t.textMuted, fontSize: 9, marginTop: 1 },
  chip:      { backgroundColor: t.cardAlt, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: t.border },
  chipActive:{ backgroundColor: t.primary, borderColor: t.primary },
  chipText:  { color: t.textMuted, fontSize: 12, fontWeight: '700' },
  listRow:   { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.border },
  rowName:   { color: t.text, fontWeight: '700', fontSize: 13 },
  rowMeta:   { color: t.textMuted, fontSize: 11, marginTop: 2 },
  rowAmount: { color: t.primary, fontWeight: '800', fontSize: 14 },
});

// ─────────────────────────────────────────────────────────────────────────────
// AUDIT LOG
// ─────────────────────────────────────────────────────────────────────────────
function AuditLog({ theme }) {
  const [logs, setLogs]             = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState('');
  const s = auditStyles(theme);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/audit-log/').then(r => r.data));
    setLogs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const ACTION_COLORS = { create: '#2fbf71', update: '#5b8dee', delete: '#e5484d', approve: '#2fbf71', reject: '#e5484d', suspend: '#f4a81d', login: '#6c63ff' };
  const getColor = (action) => {
    if (!action) return theme.textMuted;
    const key = Object.keys(ACTION_COLORS).find(k => action.toLowerCase().includes(k));
    return key ? ACTION_COLORS[key] : theme.primary;
  };

  const displayed = logs.filter(l => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (l.action || '').toLowerCase().includes(q)
        || (l.actor_name || l.user_name || '').toLowerCase().includes(q)
        || (l.target_repr || '').toLowerCase().includes(q);
  });

  if (loading) return <LoadingScreen />;

  return (
    <View style={{ flex: 1 }}>
      <View style={s.searchRow}>
        <Ionicons name="search-outline" size={14} color={theme.textMuted} style={{ marginRight: 5 }} />
        <TextInput style={s.searchInput} value={search} onChangeText={setSearch}
          placeholder="Search action, actor…" placeholderTextColor={theme.textMuted} autoCorrect={false} />
      </View>
      <FlatList
        data={displayed}
        keyExtractor={(item, i) => `${item.id ?? i}`}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={<EmptyState icon="📋" title="Audit log empty" />}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item: l }) => {
          const color = getColor(l.action);
          const ts = l.timestamp || l.created_at;
          return (
            <View style={s.row}>
              <View style={[s.badge, { backgroundColor: color + '22' }]}>
                <Text style={[s.badgeText, { color }]} numberOfLines={1}>{l.action || '?'}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={s.actor} numberOfLines={1}>{l.actor_name || l.user_name || `User #${l.actor || l.user}`}</Text>
                {l.target_repr && <Text style={s.target} numberOfLines={1}>→ {l.target_repr}</Text>}
                {l.detail && <Text style={s.detail} numberOfLines={2}>{l.detail}</Text>}
              </View>
              <Text style={s.time} numberOfLines={2}>
                {ts ? new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
                {'\n'}
                {ts ? new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : ''}
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const auditStyles = (t) => StyleSheet.create({
  searchRow:  { flexDirection: 'row', alignItems: 'center', backgroundColor: t.card, borderRadius: 10, margin: 10, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: t.border },
  searchInput:{ flex: 1, color: t.text, fontSize: 13 },
  row:        { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  badge:      { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, minWidth: 70, alignItems: 'center', marginTop: 2 },
  badgeText:  { fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },
  actor:      { color: t.text, fontWeight: '700', fontSize: 13 },
  target:     { color: t.primary, fontSize: 12, marginTop: 1 },
  detail:     { color: t.textMuted, fontSize: 11, marginTop: 2, lineHeight: 16 },
  time:       { color: t.textMuted, fontSize: 10, textAlign: 'right', marginLeft: 8, lineHeight: 15 },
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function AdminFinanceReports() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState('contributions');

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Finance & Reports" />
      <SubTabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />
      {activeTab === 'contributions' && <Contributions theme={theme} />}
      {activeTab === 'payouts'       && <Payouts theme={theme} />}
      {activeTab === 'reports'       && <Reports theme={theme} />}
      {activeTab === 'auditlog'      && <AuditLog theme={theme} />}
    </View>
  );
}
