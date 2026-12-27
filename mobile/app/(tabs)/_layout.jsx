/**
 * Role-aware tab layout.
 *
 * Tab sets per role:
 *   admin:     index | administration | finance    | reports       | account
 *   organizer: index | equbs           | withdrawals| notifications | account
 *   treasurer: index | contributions   | payouts    | notifications | account
 *   member:    index | equbs           | pay        | notifications | account
 *   auditor:   index | reports         | audit-log  | notifications | account
 *
 * All five screen files must exist. Expo Router hides tabs via
 * `href: null` — the file still mounts but its tab icon is invisible.
 */
import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';

// ── small helper so we don't repeat the null-href pattern ─────────────────────
function hidden() {
  return { href: null, tabBarItemStyle: { display: 'none' } };
}

function tab(title, iconName, iconActive) {
  return ({ color, size, focused }) => (
    <Ionicons
      name={focused ? (iconActive || iconName) : iconName}
      size={size ?? 24}
      color={color}
    />
  );
}

export default function TabsLayout() {
  const theme = useTheme();
  const { user } = useAuth();
  const role = user?.role || 'member';

  // Visibility maps — true = show, false = hide
  const show = {
    // 2nd tab slot
    equbs:          ['member', 'organizer'].includes(role),
    administration: role === 'admin',
    reports:        ['admin', 'auditor'].includes(role),

    // 3rd tab slot
    pay:            role === 'member',
    withdrawals:    role === 'organizer',
    finance:        role === 'admin',
    contributions:  role === 'treasurer',
    auditLog:       role === 'auditor',

    // 4th tab slot
    notifications:  ['organizer', 'treasurer', 'member', 'auditor'].includes(role),
    payouts:        role === 'treasurer',
  };

  const screenOpts = {
    headerShown: false,
    tabBarActiveTintColor: theme.primary,
    tabBarInactiveTintColor: theme.tabInactive,
    tabBarStyle: {
      backgroundColor: theme.card,
      borderTopColor: theme.border,
      borderTopWidth: 1,
      height: 60,
      paddingBottom: 8,
    },
    tabBarShowLabel: true,
    tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
  };

  return (
    <Tabs screenOptions={screenOpts}>

      {/* ── SLOT 1 — Dashboard (all roles) ──────────────────────────── */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: tab('home-outline', 'home-outline', 'home'),
        }}
      />

      {/* ── SLOT 2 ─────────────────────────────────────────────────── */}
      <Tabs.Screen
        name="equbs"
        options={show.equbs ? {
          title: role === 'organizer' ? 'Equb Mgmt' : 'My Equbs',
          tabBarIcon: tab('grid-outline', 'grid-outline', 'grid'),
        } : hidden()}
      />
      <Tabs.Screen
        name="administration"
        options={show.administration ? {
          title: 'Admin',
          tabBarIcon: tab('settings-outline', 'settings-outline', 'settings'),
        } : hidden()}
      />
      <Tabs.Screen
        name="reports"
        options={show.reports ? {
          title: 'Reports',
          tabBarIcon: tab('bar-chart-outline', 'bar-chart-outline', 'bar-chart'),
        } : hidden()}
      />

      {/* ── SLOT 3 ─────────────────────────────────────────────────── */}
      <Tabs.Screen
        name="pay"
        options={show.pay ? {
          title: 'Pay',
          tabBarIcon: tab('card-outline', 'card-outline', 'card'),
        } : hidden()}
      />
      <Tabs.Screen
        name="withdrawals"
        options={show.withdrawals ? {
          title: 'Withdrawals',
          tabBarIcon: tab('cash-outline', 'cash-outline', 'cash'),
        } : hidden()}
      />
      <Tabs.Screen
        name="finance"
        options={show.finance ? {
          title: 'Finance',
          tabBarIcon: tab('wallet-outline', 'wallet-outline', 'wallet'),
        } : hidden()}
      />
      <Tabs.Screen
        name="contributions"
        options={show.contributions ? {
          title: 'Contribute',
          tabBarIcon: tab('arrow-up-circle-outline', 'arrow-up-circle-outline', 'arrow-up-circle'),
        } : hidden()}
      />
      <Tabs.Screen
        name="audit-log"
        options={show.auditLog ? {
          title: 'Audit Log',
          tabBarIcon: tab('document-text-outline', 'document-text-outline', 'document-text'),
        } : hidden()}
      />

      {/* ── SLOT 4 ─────────────────────────────────────────────────── */}
      <Tabs.Screen
        name="notifications"
        options={show.notifications ? {
          title: 'Alerts',
          tabBarIcon: tab('notifications-outline', 'notifications-outline', 'notifications'),
        } : hidden()}
      />
      <Tabs.Screen
        name="payouts"
        options={show.payouts ? {
          title: 'Payouts',
          tabBarIcon: tab('arrow-down-circle-outline', 'arrow-down-circle-outline', 'arrow-down-circle'),
        } : hidden()}
      />

      {/* ── SLOT 5 — Account (all roles) ────────────────────────────── */}
      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarIcon: tab('person-circle-outline', 'person-circle-outline', 'person-circle'),
        }}
      />

      {/* profile is the old name — keep the file but hide the tab */}
      <Tabs.Screen name="profile" options={hidden()} />

    </Tabs>
  );
}
