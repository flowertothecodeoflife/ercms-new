/**
 * Equbs tab — Phase 2.
 *
 * Views (state-machine):
 *   list    — grid of equbs (all roles), pull-to-refresh, search
 *   detail  — equb info + join button (member) OR status changer + membership
 *             review list (organizer/admin)
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, FlatList,
  RefreshControl, StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import StatusBadge from '../../src/components/StatusBadge';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';

// ── helpers ───────────────────────────────────────────────────────────────────
const safe = async (fn) => { try { return await fn(); } catch { return null; } };

const FREQ_LABEL = { weekly: 'Weekly', biweekly: 'Bi-weekly', monthly: 'Monthly' };

const STATUS_NEXT = {
  draft:     ['active', 'cancelled'],
  active:    ['suspended', 'completed', 'cancelled'],
  suspended: ['active', 'cancelled'],
  completed: ['active'],      // admin only
  cancelled: ['active'],      // admin only
};

// ── Equb Card ─────────────────────────────────────────────────────────────────
function EqubCard({ equb, onPress, theme }) {
  const s = cardStyles(theme);
  return (
    <Pressable style={s.card} onPress={onPress} android_ripple={{ color: theme.border }}>
      <View style={s.top}>
        <Text style={s.name} numberOfLines={2}>{equb.name}</Text>
        <StatusBadge status={equb.status} />
      </View>
      <Text style={s.meta}>{FREQ_LABEL[equb.frequency] || equb.frequency}</Text>
      <View style={s.row}>
        <Text style={s.amount}>ETB {Number(equb.contribution_amount || 0).toLocaleString()}</Text>
        <Text style={s.members}>
          <Ionicons name="people-outline" size={12} /> {equb.approved_member_count ?? equb.member_count ?? 0} members
        </Text>
      </View>
      {equb.organizer_name && <Text style={s.organizer} numberOfLines={1}>by {equb.organizer_name}</Text>}
    </Pressable>
  );
}
const cardStyles = (theme) => StyleSheet.create({
  card:      { backgroundColor: theme.card, borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: theme.border },
  top:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  name:      { color: theme.text, fontWeight: '800', fontSize: 15, flex: 1 },
  meta:      { color: theme.textMuted, fontSize: 12, marginTop: 4 },
  row:       { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  amount:    { color: theme.primary, fontWeight: '700', fontSize: 14 },
  members:   { color: theme.textMuted, fontSize: 12 },
  organizer: { color: theme.textMuted, fontSize: 11, marginTop: 6 },
});

// ── Detail view ────────────────────────────────────────────────────────────────
function EqubDetail({ equbId, onBack, theme, user }) {
  const s = detailStyles(theme);
  const [equb, setEqub]       = useState(null);
  const [memberships, setMem] = useState([]);
  const [myMs, setMyMs]       = useState(null); // my membership in this equb
  const [busy, setBusy]       = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg]         = useState(null);

  const isOrgAdmin = user?.role === 'admin' || user?.role === 'organizer';
  const isMember   = user?.role === 'member';

  const load = useCallback(async () => {
    setLoading(true);
    const [eq, myMemberships] = await Promise.all([
      safe(() => api.get(`/equbs/${equbId}/`).then(r => r.data)),
      safe(() => api.get('/memberships/my/').then(r => r.data)),
    ]);
    setEqub(eq);
    if (myMemberships) {
      const found = myMemberships.find(m => m.equb === equbId || m.equb === String(equbId));
      setMyMs(found || null);
    }
    if (isOrgAdmin && eq) {
      const ms = await safe(() => api.get('/memberships/', { params: { equb: equbId } }).then(r => r.data));
      setMem(ms || []);
    }
    setLoading(false);
  }, [equbId, isOrgAdmin]);

  useEffect(() => { load(); }, [load]);

  const joinEqub = async () => {
    setBusy(true); setMsg(null);
    try {
      await api.post('/memberships/', { equb: equbId });
      setMsg('Membership request submitted! Waiting for organizer approval.');
      load();
    } catch (err) {
      setMsg(err?.response?.data?.detail || 'Failed to request membership.');
    } finally { setBusy(false); }
  };

  const changeStatus = async (newStatus) => {
    Alert.alert('Change Status', `Set "${equb?.name}" to ${newStatus}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: async () => {
        setBusy(true); setMsg(null);
        try {
          await api.patch(`/equbs/${equbId}/status/`, { status: newStatus });
          setMsg(`Status changed to ${newStatus}.`);
          load();
        } catch (err) {
          setMsg(err?.response?.data?.detail || 'Status change failed.');
        } finally { setBusy(false); }
      }},
    ]);
  };

  const reviewMembership = async (memId, decision) => {
    setBusy(true); setMsg(null);
    try {
      await api.post(`/memberships/${memId}/review/`, { action: decision });
      load();
    } catch (err) {
      setMsg(err?.response?.data?.detail || 'Review failed.');
    } finally { setBusy(false); }
  };

  if (loading) return <LoadingScreen />;
  if (!equb)   return <EmptyState icon="❌" title="Equb not found" />;

  const nextStatuses = STATUS_NEXT[equb.status] || [];
  const canChangeStatus =
    user?.role === 'admin' ||
    (user?.role === 'organizer' && !['completed', 'cancelled'].includes(equb.status));

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 32 }}>
      {/* Header */}
      <Pressable onPress={onBack} style={s.backBtn}>
        <Ionicons name="arrow-back" size={20} color={theme.text} />
        <Text style={s.backText}>All Equbs</Text>
      </Pressable>

      <View style={s.card}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Text style={s.title} numberOfLines={2}>{equb.name}</Text>
          <StatusBadge status={equb.status} />
        </View>
        {equb.description ? <Text style={s.desc}>{equb.description}</Text> : null}

        <View style={s.grid}>
          {[
            ['Frequency',    FREQ_LABEL[equb.frequency] || equb.frequency],
            ['Contribution', `ETB ${Number(equb.contribution_amount || 0).toLocaleString()}`],
            ['Members',      `${equb.approved_member_count ?? 0} / ${equb.max_members || '∞'}`],
            ['Start date',   equb.start_date || '—'],
            ['Expected end', equb.expected_end_date || '—'],
            ['Organizer',    equb.organizer_name || '—'],
          ].map(([k, v]) => (
            <View key={k} style={s.gridItem}>
              <Text style={s.gridLabel}>{k}</Text>
              <Text style={s.gridValue}>{v}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Status change — organizer/admin */}
      {isOrgAdmin && canChangeStatus && nextStatuses.length > 0 && (
        <View style={s.card}>
          <Text style={s.sectionTitle}>Change Status</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {nextStatuses.map(st => (
              <Pressable
                key={st}
                onPress={() => changeStatus(st)}
                disabled={busy}
                style={{ backgroundColor: st === 'cancelled' ? theme.danger : st === 'active' ? theme.success : theme.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 }}
              >
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13, textTransform: 'capitalize' }}>
                  Set {st}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Join button — member */}
      {isMember && equb.status === 'active' && (
        <View style={s.card}>
          {!myMs ? (
            <>
              <Text style={s.sectionTitle}>Join this Equb</Text>
              <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 4 }}>
                Contribute ETB {Number(equb.contribution_amount || 0).toLocaleString()} / {equb.frequency}
              </Text>
              <Pressable
                style={[s.joinBtn, busy && { opacity: 0.6 }]}
                onPress={joinEqub}
                disabled={busy}
              >
                {busy
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Request Membership</Text>}
              </Pressable>
            </>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <StatusBadge status={myMs.status} />
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>Your membership status</Text>
            </View>
          )}
        </View>
      )}

      {msg ? (
        <View style={[s.card, { backgroundColor: theme.cardAlt }]}>
          <Text style={{ color: theme.text, fontSize: 13 }}>{msg}</Text>
        </View>
      ) : null}

      {/* Membership review — organizer/admin */}
      {isOrgAdmin && memberships.length > 0 && (
        <View style={s.card}>
          <Text style={s.sectionTitle}>Memberships ({memberships.length})</Text>
          {memberships.map(m => (
            <View key={m.id} style={s.memRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: '600', fontSize: 13 }}>
                  {m.user_full_name || m.user_name || `User #${m.user}`}
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 11 }}>{m.user_email}</Text>
              </View>
              <StatusBadge status={m.status} style={{ marginRight: 8 }} />
              {m.status === 'pending' && (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable
                    onPress={() => reviewMembership(m.id, 'approve')}
                    style={{ backgroundColor: theme.success, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>✓</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => reviewMembership(m.id, 'reject')}
                    style={{ backgroundColor: theme.danger, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>✕</Text>
                  </Pressable>
                </View>
              )}
              {m.status === 'approved' && (
                <Pressable
                  onPress={() => reviewMembership(m.id, 'suspend')}
                  style={{ backgroundColor: theme.warning, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}
                >
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Suspend</Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      )}
      {isOrgAdmin && memberships.length === 0 && (
        <View style={s.card}>
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>No memberships yet.</Text>
        </View>
      )}
    </ScrollView>
  );
}
const detailStyles = (theme) => StyleSheet.create({
  screen:       { flex: 1, backgroundColor: theme.bg, padding: 16 },
  backBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14, paddingTop: 8 },
  backText:     { color: theme.text, fontSize: 14, fontWeight: '600' },
  card:         { backgroundColor: theme.card, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: theme.border },
  title:        { color: theme.text, fontWeight: '900', fontSize: 20, flex: 1, lineHeight: 26 },
  desc:         { color: theme.textMuted, fontSize: 13, marginTop: 8, lineHeight: 20 },
  grid:         { flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, gap: 2 },
  gridItem:     { width: '50%', paddingVertical: 6, paddingRight: 8 },
  gridLabel:    { color: theme.textMuted, fontSize: 11 },
  gridValue:    { color: theme.text, fontWeight: '700', fontSize: 13, marginTop: 1 },
  sectionTitle: { color: theme.text, fontWeight: '800', fontSize: 14 },
  joinBtn:      { backgroundColor: theme.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
  memRow:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: theme.border },
});

// ── Main list tab ─────────────────────────────────────────────────────────────
export default function EqubsTab() {
  const theme = useTheme();
  const { user } = useAuth();
  const { t } = useTranslation();
  const s = listStyles(theme);

  const [equbs, setEqubs]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]     = useState('');
  const [filter, setFilter]     = useState('all');
  const [view, setView]         = useState('list'); // 'list' | 'detail'
  const [selectedId, setSelected] = useState(null);

  const load = useCallback(async () => {
    const data = await safe(() => api.get('/equbs/').then(r => r.data));
    setEqubs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const STATUS_FILTERS = ['all', 'active', 'draft', 'suspended', 'completed', 'cancelled'];

  const displayed = equbs.filter(e => {
    if (filter !== 'all' && e.status !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (e.name || '').toLowerCase().includes(q) || (e.organizer_name || '').toLowerCase().includes(q);
    }
    return true;
  });

  if (view === 'detail' && selectedId) {
    return (
      <EqubDetail
        equbId={selectedId}
        onBack={() => { setView('list'); load(); }}
        theme={theme}
        user={user}
      />
    );
  }

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <AppHeader />
      {/* Search bar */}
      <View style={s.searchRow}>
        <Ionicons name="search-outline" size={16} color={theme.textMuted} style={{ marginRight: 6 }} />
        <TextInput
          style={s.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search equbs…"
          placeholderTextColor={theme.textMuted}
          autoCorrect={false}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={16} color={theme.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {/* Status filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipScroll} contentContainerStyle={{ paddingRight: 12 }}>
        {STATUS_FILTERS.map(f => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            style={[s.chip, filter === f && s.chipActive]}
          >
            <Text style={[s.chipText, filter === f && s.chipTextActive]}>
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={displayed}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <EqubCard
            equb={item}
            theme={theme}
            onPress={() => { setSelected(item.id); setView('detail'); }}
          />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="🏦"
            title={search ? 'No results' : 'No Equbs yet'}
            subtitle={search ? `No equbs match "${search}"` : 'Active equbs will appear here.'}
          />
        }
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
const listStyles = (theme) => StyleSheet.create({
  screen:       { flex: 1, backgroundColor: theme.bg, padding: 14, paddingTop: 8 },
  searchRow:    { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: theme.border, marginBottom: 10 },
  searchInput:  { flex: 1, color: theme.text, fontSize: 14 },
  chipScroll:   { marginBottom: 12, flexGrow: 0 },
  chip:         { backgroundColor: theme.cardAlt, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, marginRight: 8, borderWidth: 1, borderColor: theme.border },
  chipActive:   { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText:     { color: theme.textMuted, fontSize: 12, fontWeight: '600' },
  chipTextActive:{ color: '#fff' },
});
