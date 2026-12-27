/**
 * Reports tab — admin + auditor roles.
 * Shows: system-overview summary, per-equb financial summary cards,
 * and a breakdown of contribution statuses.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, Pressable, RefreshControl, StyleSheet,
} from 'react-native';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import api from '../../src/lib/api';
import AppHeader from '../../src/components/AppHeader';
import EmptyState from '../../src/components/EmptyState';
import LoadingScreen from '../../src/components/LoadingScreen';
import StatusBadge from '../../src/components/StatusBadge';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

function MetricRow({ label, value, accent, theme }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border }}>
      <Text style={{ color: theme.textMuted, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: accent || theme.text, fontWeight: '800', fontSize: 14 }}>{value}</Text>
    </View>
  );
}

function EqubSummaryCard({ equb, theme }) {
  const s = cardStyles(theme);
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary]   = useState(null);
  const [loading, setLoading]   = useState(false);

  const toggle = async () => {
    if (!expanded && !summary) {
      setLoading(true);
      const data = await safe(() =>
        api.get('/reports/financial-summary/', { params: { equb: equb.id } }).then(r => r.data)
      );
      setSummary(data);
      setLoading(false);
    }
    setExpanded(e => !e);
  };

  return (
    <View style={s.card}>
      <Pressable onPress={toggle} style={s.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={s.equbName} numberOfLines={1}>{equb.name}</Text>
          <Text style={s.equbMeta}>
            {equb.frequency}  ·  {equb.approved_member_count ?? 0} members
          </Text>
        </View>
        <StatusBadge status={equb.status} />
        <Text style={{ color: theme.textMuted, marginLeft: 8 }}>{expanded ? '▲' : '▼'}</Text>
      </Pressable>

      {expanded && (
        <View style={s.detail}>
          {loading ? (
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>Loading…</Text>
          ) : summary ? (
            <>
              <MetricRow label="Total Collected"    value={fmtETB(summary.total_contributed)}  accent={theme.success} theme={theme} />
              <MetricRow label="Total Paid Out"     value={fmtETB(summary.total_paid_out)}     accent={theme.primary} theme={theme} />
              <MetricRow label="Balance"            value={fmtETB(summary.balance)}            accent={theme.warning} theme={theme} />
              <MetricRow label="Contributions"      value={summary.contribution_count ?? '—'}  theme={theme} />
              <MetricRow label="Pending Verify"     value={summary.pending_verification ?? '—'} accent={theme.warning} theme={theme} />
              <MetricRow label="Completed Rounds"   value={summary.completed_rounds ?? '—'}    theme={theme} />
            </>
          ) : (
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>No financial data available.</Text>
          )}
        </View>
      )}
    </View>
  );
}
const cardStyles = (t) => StyleSheet.create({
  card:       { backgroundColor: t.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 10, borderWidth: 1, borderColor: t.border, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  equbName:   { color: t.text, fontWeight: '800', fontSize: 14 },
  equbMeta:   { color: t.textMuted, fontSize: 11, marginTop: 2 },
  detail:     { paddingHorizontal: 14, paddingBottom: 12, borderTopWidth: 1, borderTopColor: t.border },
});

export default function ReportsTab() {
  const theme = useTheme();
  const { user } = useAuth();
  const s = styles(theme);

  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [overview, setOverview]     = useState(null);
  const [equbs, setEqubs]           = useState([]);

  const load = useCallback(async () => {
    const [ov, eq] = await Promise.all([
      safe(() => api.get('/reports/system-overview/').then(r => r.data)),
      safe(() => api.get('/equbs/').then(r => r.data)),
    ]);
    setOverview(ov);
    setEqubs(Array.isArray(eq) ? eq : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  if (loading) return <LoadingScreen />;

  return (
    <View style={s.screen}>
      <AppHeader title="Reports" />
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {/* System overview */}
        {overview && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>System Overview</Text>
            <View style={s.overviewGrid}>
              {[
                { label: 'Total Users',         value: overview.users?.total ?? '—',               icon: '👥' },
                { label: 'Total Equbs',          value: overview.equbs?.total ?? equbs.length,       icon: '🏦' },
                { label: 'Active Equbs',         value: overview.equbs?.active ?? '—',              icon: '✅' },
                { label: 'Total Contributions',  value: overview.contributions?.total ?? '—',       icon: '💵' },
                { label: 'Total Payouts',        value: overview.payouts?.total ?? '—',             icon: '📤' },
                { label: 'Pending Members',      value: overview.memberships?.pending ?? '—',       icon: '⏳' },
              ].map(c => (
                <View key={c.label} style={s.overviewCard}>
                  <Text style={s.cardIcon}>{c.icon}</Text>
                  <Text style={s.cardValue}>{c.value}</Text>
                  <Text style={s.cardLabel}>{c.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Equb financial summaries */}
        <Text style={[s.sectionTitle, { marginHorizontal: 12, marginBottom: 8 }]}>
          Equb Financials ({equbs.length})
        </Text>
        {equbs.length === 0
          ? <EmptyState icon="🏦" title="No equbs found" />
          : equbs.map(eq => <EqubSummaryCard key={eq.id} equb={eq} theme={theme} />)
        }
      </ScrollView>
    </View>
  );
}

const styles = (theme) => StyleSheet.create({
  screen:       { flex: 1, backgroundColor: theme.bg },
  section:      { padding: 12 },
  sectionTitle: { color: theme.text, fontWeight: '900', fontSize: 16, marginBottom: 10 },
  overviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  overviewCard: { width: '30.5%', backgroundColor: theme.card, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: theme.border },
  cardIcon:     { fontSize: 20 },
  cardValue:    { color: theme.text, fontWeight: '900', fontSize: 20, marginTop: 4 },
  cardLabel:    { color: theme.textMuted, fontSize: 10, marginTop: 2, textAlign: 'center' },
});
