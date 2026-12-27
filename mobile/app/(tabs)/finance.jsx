/**
 * Finance tab — admin role only.
 * Shows: financial summary per equb, total contributions vs payouts,
 * pending verifications, and a simple ledger list.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, FlatList, Pressable,
  RefreshControl, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';
import StatusBadge from '../../src/components/StatusBadge';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

function SummaryCard({ label, value, icon, accent, theme }) {
  const s = cardStyles(theme);
  return (
    <View style={[s.card, { borderLeftColor: accent, borderLeftWidth: 3 }]}>
      <Text style={s.icon}>{icon}</Text>
      <Text style={[s.value, { color: accent }]}>{value}</Text>
      <Text style={s.label}>{label}</Text>
    </View>
  );
}
const cardStyles = (t) => StyleSheet.create({
  card:  { flex: 1, minWidth: '47%', backgroundColor: t.card, borderRadius: 14, padding: 14, margin: 4, borderWidth: 1, borderColor: t.border },
  icon:  { fontSize: 22, marginBottom: 4 },
  value: { fontWeight: '900', fontSize: 22 },
  label: { color: t.textMuted, fontSize: 11, marginTop: 2 },
});

function ContribRow({ item, theme }) {
  const s = rowStyles(theme);
  return (
    <View style={s.row}>
      <View style={{ flex: 1 }}>
        <Text style={s.name} numberOfLines={1}>{item.user_full_name || item.user_name || `User #${item.user}`}</Text>
        <Text style={s.meta}>{item.equb_name || `Equb #${item.equb}`}  ·  {item.period_label || '—'}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <Text style={s.amount}>{fmtETB(item.amount)}</Text>
        <StatusBadge status={item.status} />
      </View>
    </View>
  );
}
const rowStyles = (t) => StyleSheet.create({
  row:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: t.border },
  name:   { color: t.text, fontWeight: '700', fontSize: 13 },
  meta:   { color: t.textMuted, fontSize: 11, marginTop: 2 },
  amount: { color: t.primary, fontWeight: '800', fontSize: 14 },
});

export default function FinanceTab() {
  const theme = useTheme();
  const s = styles(theme);

  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [overview, setOverview]     = useState(null);
  const [contributions, setContribs]= useState([]);
  const [payouts, setPayouts]       = useState([]);
  const [activeTab, setActiveTab]   = useState('contributions'); // 'contributions' | 'payouts'

  const load = useCallback(async () => {
    const [ov, contribs, pays] = await Promise.all([
      safe(() => api.get('/reports/system-overview/').then(r => r.data)),
      safe(() => api.get('/contributions/', { params: { limit: 50 } }).then(r => r.data)),
      safe(() => api.get('/payouts/', { params: { limit: 50 } }).then(r => r.data)),
    ]);
    setOverview(ov);
    setContribs(Array.isArray(contribs) ? contribs : []);
    setPayouts(Array.isArray(pays) ? pays : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const totalContribs    = contributions.reduce((s, c) => s + Number(c.amount || 0), 0);
  const totalPayouts     = payouts.reduce((s, p) => s + Number(p.amount || 0), 0);
  const pendingVerify    = contributions.filter(c => c.status === 'submitted').length;
  const pendingPayouts   = payouts.filter(p => p.status === 'pending').length;

  if (loading) return <LoadingScreen />;

  const listData = activeTab === 'contributions' ? contributions : payouts;

  return (
    <View style={s.screen}>
      <AppHeader />

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        stickyHeaderIndices={[1]}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary cards */}
        <View style={s.cardsWrap}>
          <SummaryCard label="Total Contributions" value={fmtETB(totalContribs)} icon="💵" accent={theme.success} theme={theme} />
          <SummaryCard label="Total Payouts" value={fmtETB(totalPayouts)} icon="📤" accent={theme.primary} theme={theme} />
          <SummaryCard label="Pending Verify" value={pendingVerify} icon="⏳" accent={theme.warning} theme={theme} />
          <SummaryCard label="Pending Payouts" value={pendingPayouts} icon="🔄" accent={theme.danger} theme={theme} />
        </View>

        {/* Tab switcher — sticky */}
        <View style={s.tabRow}>
          {['contributions', 'payouts'].map(t => (
            <Pressable
              key={t}
              onPress={() => setActiveTab(t)}
              style={[s.tabBtn, activeTab === t && s.tabBtnActive]}
            >
              <Text style={[s.tabText, activeTab === t && s.tabTextActive]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
                {t === 'contributions' && pendingVerify > 0 ? `  (${pendingVerify} pending)` : ''}
                {t === 'payouts' && pendingPayouts > 0 ? `  (${pendingPayouts} pending)` : ''}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Ledger rows */}
        {listData.length === 0 ? (
          <EmptyState icon={activeTab === 'contributions' ? '💵' : '📤'} title={`No ${activeTab} yet`} />
        ) : (
          listData.map(item => (
            activeTab === 'contributions'
              ? <ContribRow key={item.id} item={item} theme={theme} />
              : (
                <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: theme.border }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }} numberOfLines={1}>
                      {item.recipient_name || item.user_name || `User #${item.user}`}
                    </Text>
                    <Text style={{ color: theme.textMuted, fontSize: 11, marginTop: 2 }}>
                      {item.equb_name || `Equb #${item.equb}`}  ·  Round {item.round || '—'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={{ color: theme.primary, fontWeight: '800', fontSize: 14 }}>{fmtETB(item.amount)}</Text>
                    <StatusBadge status={item.status} />
                  </View>
                </View>
              )
          ))
        )}
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = (theme) => StyleSheet.create({
  screen:       { flex: 1, backgroundColor: theme.bg },
  cardsWrap:    { flexDirection: 'row', flexWrap: 'wrap', padding: 8 },
  tabRow:       { flexDirection: 'row', backgroundColor: theme.bg, borderBottomWidth: 1, borderBottomColor: theme.border },
  tabBtn:       { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: theme.primary },
  tabText:      { color: theme.textMuted, fontSize: 13, fontWeight: '700' },
  tabTextActive:{ color: theme.primary },
});
