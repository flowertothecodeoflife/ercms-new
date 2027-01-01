/**
 * Reports tab — auditor role.
 *
 * Phase 8: charts added.
 *
 * Layout:
 *   System Overview section
 *     - Stat cards grid (unchanged)
 *     - PieChart: equb status distribution
 *     - BarChart: users by role
 *
 *   Equb Financials section
 *     Each equb card expands to show:
 *       - StatRow metrics (unchanged)
 *       - BarChart: collected vs paid-out vs balance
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
import { ChartCard, BarChart, PieChart, StatRow } from '../../src/components/Charts';

const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const fmtETB = (n) => `ETB ${Number(n || 0).toLocaleString()}`;

// Role badge colours matching the rest of the app
const ROLE_COLORS = {
  admin:     '#6c63ff',
  organizer: '#2fbf71',
  treasurer: '#f4a81d',
  member:    '#5b8dee',
  auditor:   '#e5484d',
};

// Equb status colours
const STATUS_COLORS = {
  active:    '#2fbf71',
  draft:     '#9aa0c3',
  suspended: '#f4a81d',
  completed: '#5b8dee',
  cancelled: '#e5484d',
};

// ─────────────────────────────────────────────────────────────────────────────
// Expandable equb card with financial charts
// ─────────────────────────────────────────────────────────────────────────────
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

  // Bar chart: collected / paid-out / balance
  const financeBar = summary ? [
    { label: 'Collected', value: Number(summary.total_contributed || 0),  color: theme.success },
    { label: 'Paid Out',  value: Number(summary.total_paid_out    || 0),  color: theme.primary },
    { label: 'Balance',   value: Number(summary.balance           || 0),  color: theme.warning },
  ] : [];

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
        <Text style={{ color: theme.textMuted, marginLeft: 8, fontSize: 16 }}>
          {expanded ? '▲' : '▼'}
        </Text>
      </Pressable>

      {expanded && (
        <View style={s.detail}>
          {loading ? (
            <Text style={{ color: theme.textMuted, fontSize: 12, paddingVertical: 8 }}>Loading…</Text>
          ) : summary ? (
            <>
              {/* Metric rows */}
              <StatRow label="Total Collected"  value={fmtETB(summary.total_contributed)}  accent={theme.success} theme={theme} />
              <StatRow label="Total Paid Out"   value={fmtETB(summary.total_paid_out)}     accent={theme.primary} theme={theme} />
              <StatRow label="Balance"          value={fmtETB(summary.balance)}            accent={theme.warning} theme={theme} />
              <StatRow label="Contributions"    value={summary.contribution_count ?? '—'}  theme={theme} />
              <StatRow label="Pending Verify"   value={summary.pending_verification ?? '—'} accent={theme.warning} theme={theme} />
              <StatRow label="Completed Rounds" value={summary.completed_rounds ?? '—'}    theme={theme} />

              {/* Finance bar chart */}
              {financeBar.some(b => b.value > 0) && (
                <View style={{ marginTop: 14 }}>
                  <Text style={s.chartTitle}>Financial Summary (ETB)</Text>
                  <BarChart
                    data={financeBar}
                    height={140}
                    theme={theme}
                  />
                </View>
              )}
            </>
          ) : (
            <Text style={{ color: theme.textMuted, fontSize: 12, paddingVertical: 8 }}>
              No financial data available.
            </Text>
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
  detail:     { paddingHorizontal: 14, paddingBottom: 16, borderTopWidth: 1, borderTopColor: t.border },
  chartTitle: { color: t.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
});

// ─────────────────────────────────────────────────────────────────────────────
// Main screen
// ─────────────────────────────────────────────────────────────────────────────
export default function ReportsTab() {
  const theme = useTheme();
  const s     = styles(theme);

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

  // ── Chart data derived from overview ──────────────────────────────────────
  // Equb status distribution pie
  const equbStatusPie = overview?.equbs ? [
    { label: 'Active',    value: overview.equbs.active    || 0, color: STATUS_COLORS.active },
    { label: 'Draft',     value: overview.equbs.draft     || 0, color: STATUS_COLORS.draft },
    { label: 'Suspended', value: overview.equbs.suspended || 0, color: STATUS_COLORS.suspended },
    { label: 'Completed', value: overview.equbs.completed || 0, color: STATUS_COLORS.completed },
    { label: 'Cancelled', value: overview.equbs.cancelled || 0, color: STATUS_COLORS.cancelled },
  ].filter(d => d.value > 0) : [];

  // Users by role bar
  const usersByRoleBar = overview?.users?.by_role
    ? Object.entries(overview.users.by_role).map(([role, count]) => ({
        label: role.charAt(0).toUpperCase() + role.slice(1),
        value: count,
        color: ROLE_COLORS[role] || theme.primary,
      }))
    : [];

  // Contribution status bar
  const contribStatusBar = overview?.contributions ? [
    { label: 'Verified', value: overview.contributions.verified || 0, color: theme.success },
    { label: 'Pending',  value: overview.contributions.pending  || 0, color: theme.warning },
    { label: 'Failed',   value: overview.contributions.failed   || 0, color: theme.danger  },
  ].filter(d => d.value > 0) : [];

  return (
    <View style={s.screen}>
      <AppHeader title="Reports" />
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {/* ── System Overview ─────────────────────────────────────── */}
        {overview && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>System Overview</Text>

            {/* Stat cards grid */}
            <View style={s.overviewGrid}>
              {[
                { label: 'Total Users',        value: overview.users?.total          ?? '—', icon: '👥' },
                { label: 'Total Equbs',         value: overview.equbs?.total          ?? equbs.length, icon: '🏦' },
                { label: 'Active Equbs',        value: overview.equbs?.active         ?? '—', icon: '✅' },
                { label: 'Contributions',       value: overview.contributions?.total  ?? '—', icon: '💵' },
                { label: 'Payouts',             value: overview.payouts?.total        ?? '—', icon: '📤' },
                { label: 'Pending Members',     value: overview.memberships?.pending  ?? '—', icon: '⏳' },
              ].map(c => (
                <View key={c.label} style={s.overviewCard}>
                  <Text style={s.cardIcon}>{c.icon}</Text>
                  <Text style={s.cardValue}>{c.value}</Text>
                  <Text style={s.cardLabel}>{c.label}</Text>
                </View>
              ))}
            </View>

            {/* Equb status distribution */}
            {equbStatusPie.length > 0 && (
              <ChartCard title="Equb Status Distribution" theme={theme} style={{ marginTop: 12 }}>
                <PieChart data={equbStatusPie} size={130} theme={theme} />
              </ChartCard>
            )}

            {/* Users by role */}
            {usersByRoleBar.length > 0 && (
              <ChartCard title="Users by Role" theme={theme}>
                <BarChart data={usersByRoleBar} height={150} theme={theme} />
              </ChartCard>
            )}

            {/* Contribution status */}
            {contribStatusBar.length > 0 && (
              <ChartCard title="Contribution Status" theme={theme}>
                <BarChart data={contribStatusBar} height={140} theme={theme} />
              </ChartCard>
            )}
          </View>
        )}

        {/* ── Equb Financials ──────────────────────────────────────── */}
        <Text style={[s.sectionTitle, { marginHorizontal: 12, marginBottom: 8 }]}>
          Equb Financials ({equbs.length})
        </Text>
        {equbs.length === 0
          ? <EmptyState icon="🏦" title="No equbs found" />
          : equbs.map(eq => (
              <EqubSummaryCard key={eq.id} equb={eq} theme={theme} />
            ))
        }
      </ScrollView>
    </View>
  );
}

const styles = (t) => StyleSheet.create({
  screen:       { flex: 1, backgroundColor: t.bg },
  section:      { padding: 12 },
  sectionTitle: { color: t.text, fontWeight: '900', fontSize: 16, marginBottom: 10 },
  overviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  overviewCard: { width: '30.5%', backgroundColor: t.card, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: t.border },
  cardIcon:     { fontSize: 20 },
  cardValue:    { color: t.text, fontWeight: '900', fontSize: 20, marginTop: 4 },
  cardLabel:    { color: t.textMuted, fontSize: 10, marginTop: 2, textAlign: 'center' },
});
