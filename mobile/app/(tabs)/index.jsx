import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, RefreshControl, StyleSheet,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import * as ercms from '../../src/lib/ercms';
import AppHeader from '../../src/components/AppHeader';

/**
 * Role-aware Home feed (Phase 1).
 *  member    — my contributions + payouts + unread badge summary
 *  organizer — my equbs + memberships overview
 *  treasurer — pending verification + payouts counts
 *  admin     — system overview counts
 *  auditor   — reports placeholder linkout stats
 * All fetches are guarded; a failing role-specific endpoint never crashes feed.
 */
export default function HomeTab() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user } = useAuth();
  const s = makeStyles(theme);

  const [refreshing, setRefreshing] = useState(false);
  const [cards, setCards]           = useState([]);
  const [recent, setRecent]         = useState([]);

  const load = useCallback(async () => {
    const role = user?.role || 'member';
    const nextCards = [];
    const nextRecent = [];
    const safe = async (fn) => { try { return await fn(); } catch { return null; } };

    if (role === 'admin') {
      const ov = await safe(ercms.getSystemOverview);
      if (ov) {
        nextCards.push(
          { label: 'Total Users',     value: ov.users?.total,       icon: '👥' },
          { label: 'Active Equbs',    value: ov.equbs?.active,      icon: '🏦' },
          { label: 'Contributions',    value: ov.contributions?.total, icon: '💵' },
          { label: 'Payouts',         value: ov.payouts?.total,     icon: '📤' },
        );
      }
    } else if (role === 'organizer') {
      const [equbs, memberships] = await Promise.all([
        safe(ercms.getMyEqubs),
        safe(() => ercms.listMemberships({})),
      ]);
      if (Array.isArray(equbs)) {
        nextCards.push(
          { label: 'My Equbs', value: equbs.length, icon: '🏦' },
          { label: 'Active', value: equbs.filter(e => e.status === 'active').length, icon: '✅' },
        );
      }
      if (Array.isArray(memberships)) {
        nextCards.push(
          { label: 'Memberships', value: memberships.length, icon: '👥' },
          { label: 'Pending Review', value: memberships.filter(m => m.status === 'pending').length, icon: '⏳' },
        );
      }
    } else if (role === 'treasurer') {
      const [contribs, payouts] = await Promise.all([
        safe(() => ercms.listContributions({})),
        safe(() => ercms.listPayouts({})),
      ]);
      if (Array.isArray(contribs)) {
        nextCards.push(
          { label: 'Contributions', value: contribs.length, icon: '💵' },
          { label: 'Pending Verification', value: contribs.filter(c => c.status === 'submitted').length, icon: '⏳' },
        );
        setRecentFrom(contribs.slice(0, 5), nextRecent);
      }
      if (Array.isArray(payouts)) {
        nextCards.push({ label: 'Payouts', value: payouts.length, icon: '📤' });
      }
    } else if (role === 'auditor') {
      const equbs = await safe(ercms.listEqubs);
      if (Array.isArray(equbs)) {
        nextCards.push(
          { label: 'Equb Groups', value: equbs.length, icon: '🏦' },
          { label: 'Completed', value: equbs.filter(e => e.status === 'completed').length, icon: '🏁' },
        );
      }
    } else {
      const [contribs, payouts, rotation] = await Promise.all([
        safe(() => ercms.listContributions({})),
        safe(ercms.getMyPayouts),
        safe(ercms.getMyRotationEntries),
      ]);
      if (Array.isArray(contribs)) {
        nextCards.push(
          { label: 'My Contributions', value: contribs.length, icon: '💵' },
          { label: 'Verified', value: contribs.filter(c => c.status === 'verified').length, icon: '✅' },
        );
        setRecentFrom(contribs.slice(0, 5), nextRecent);
      }
      if (Array.isArray(payouts)) {
        nextCards.push(
          { label: 'Payouts Received', value: payouts.length, icon: '📤' },
          { label: 'Total ETB', value: payouts.reduce((sum, p) => sum + Number(p.amount || 0), 0), icon: '💰', money: true },
        );
      }
      if (Array.isArray(rotation)) {
        nextCards.push({ label: 'Rotation Slots', value: rotation.length, icon: '🔄' });
      }
    }

    const unread = await safe(ercms.getUnreadCount);
    nextCards.push({ label: 'Unread Alerts', value: unread ?? 0, icon: '🔔' });

    setCards(nextCards);
    setRecent(nextRecent);
  }, [user?.role]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader />
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ paddingBottom: 28 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
    >
      <Text style={s.welcome}>{t('dashboard.welcome', { name: user?.first_name || user?.username })}</Text>
      <Text style={s.role}>{t(`roles.${user?.role}`, user?.role ?? '')}</Text>

      <View style={s.cardGrid}>
        {cards.map((c, i) => (
          <View key={`${c.label}-${i}`} style={s.statCard}>
            <Text style={s.statIcon}>{c.icon}</Text>
            <Text style={s.statValue}>
              {c.money ? `ETB ${Number(c.value || 0).toLocaleString()}` : String(c.value ?? '—')}
            </Text>
            <Text style={s.statLabel}>{c.label}</Text>
          </View>
        ))}
      </View>

      {recent.length > 0 && (
        <View style={s.recentWrap}>
          <Text style={s.sectionTitle}>Recent Contributions</Text>
          {recent.map(item => (
            <View key={item.id} style={s.recentRow}>
              <Text style={s.recentName} numberOfLines={1}>{item.equb_name || 'Equb'}</Text>
              <Text style={s.recentPeriod}>{item.period_label}</Text>
              <Text style={item.status === 'verified' ? s.statusOk : s.statusPending}>{item.status}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
    </View>
  );
}

function setRecentFrom(list, target) {
  list.forEach(c => target.push({
    id: c.id,
    equb_name: c.equb_name,
    period_label: c.period_label,
    status: c.status,
  }));
}

function makeStyles(theme) {
  return StyleSheet.create({
    screen:      { flex: 1, backgroundColor: theme.bg, paddingHorizontal: 14, paddingTop: 16 },
    welcome:     { color: theme.text, fontSize: 22, fontWeight: '800' },
    role:        { color: theme.primary, fontSize: 12, fontWeight: '700', marginTop: 2, marginBottom: 16, textTransform: 'uppercase', letterSpacing: 1 },
    cardGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    statCard:    { width: '47.5%', backgroundColor: theme.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: theme.border },
    statIcon:    { fontSize: 20, marginBottom: 6 },
    statValue:   { color: theme.text, fontSize: 22, fontWeight: '800' },
    statLabel:   { color: theme.textMuted, fontSize: 11, marginTop: 2 },
    recentWrap:  { marginTop: 18 },
    sectionTitle:{ color: theme.text, fontWeight: '700', fontSize: 14, marginBottom: 8 },
    recentRow:   { backgroundColor: theme.card, borderRadius: 10, padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: theme.border },
    recentName:  { color: theme.text, fontWeight: '600', fontSize: 12, flex: 1.2 },
    recentPeriod:{ color: theme.textMuted, fontSize: 11, flex: 0.8 },
    statusOk:    { color: theme.success, fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
    statusPending:{ color: theme.warning, fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  });
}
