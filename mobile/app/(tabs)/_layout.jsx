/**
 * Role-aware 5-tab layout.
 *
 * Bottom tab bar respects Android navigation bar via useSafeAreaInsets().
 * Tabs not belonging to the current role are hidden with href:null so the
 * screen file still exists (expo-router requires all named files) but the
 * tab icon is invisible and the route is inaccessible.
 *
 * Tab sets:
 *   admin:     index | admin-administration | admin-equb-mgmt | admin-finance-reports | account
 *   organizer: index | organizer-equb-mgmt  | organizer-rw    | notifications         | account
 *   treasurer: index | contributions        | payouts         | notifications         | account
 *   member:    index | member-my-equb       | member-rotation | notifications         | account
 *   auditor:   index | reports              | audit-log       | notifications         | account
 */
import React from 'react';
import { View, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';

// ── helpers ───────────────────────────────────────────────────────────────────

/** Hide a tab completely — it still exists for routing but has no icon */
const hidden = () => ({
  href: null,
  tabBarItemStyle: { display: 'none', width: 0 },
});

/**
 * Build tab icon options with matched active/inactive icon names.
 * iconName: Ionicons base name without "-outline" suffix.
 */
function iconOpts(label, iconName) {
  return {
    title: label,
    tabBarIcon: ({ color, size, focused }) => (
      <Ionicons
        name={focused ? iconName : `${iconName}-outline`}
        size={size ?? 24}
        color={color}
      />
    ),
  };
}

// ── Layout ────────────────────────────────────────────────────────────────────
export default function TabsLayout() {
  const theme   = useTheme();
  const { user } = useAuth();
  const insets  = useSafeAreaInsets();
  const role    = user?.role ?? 'member';

  const is = {
    admin:     role === 'admin',
    organizer: role === 'organizer',
    treasurer: role === 'treasurer',
    member:    role === 'member',
    auditor:   role === 'auditor',
  };

  // Extra bottom padding so tab bar never overlaps gesture bar / nav buttons
  const tabBarHeight = 56;
  const bottomPad    = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 0);

  const screenOpts = {
    headerShown: false,
    tabBarActiveTintColor:   theme.primary,
    tabBarInactiveTintColor: theme.tabInactive,
    tabBarShowLabel: true,
    tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginBottom: 2 },
    tabBarStyle: {
      backgroundColor: theme.card,
      borderTopColor:  theme.border,
      borderTopWidth:  1,
      height: tabBarHeight + bottomPad,
      paddingBottom: bottomPad,
      paddingTop: 4,
    },
  };

  return (
    <Tabs screenOptions={screenOpts}>

      {/* ── SLOT 1 — Dashboard (all roles) ──────────────────────────── */}
      <Tabs.Screen
        name="index"
        options={iconOpts('Dashboard', 'speedometer')}
      />

      {/* ── SLOT 2 ──────────────────────────────────────────────────── */}
      <Tabs.Screen
        name="admin-administration"
        options={is.admin
          ? iconOpts('Administration', 'settings')
          : hidden()}
      />
      <Tabs.Screen
        name="organizer-equb-mgmt"
        options={is.organizer
          ? iconOpts('Equb Mgmt', 'albums')
          : hidden()}
      />
      <Tabs.Screen
        name="contributions"
        options={is.treasurer
          ? iconOpts('Contributions', 'arrow-up-circle')
          : hidden()}
      />
      <Tabs.Screen
        name="member-my-equb"
        options={is.member
          ? iconOpts('My Equb', 'wallet')
          : hidden()}
      />
      <Tabs.Screen
        name="reports"
        options={is.auditor
          ? iconOpts('Reports', 'bar-chart')
          : hidden()}
      />

      {/* ── SLOT 3 ──────────────────────────────────────────────────── */}
      <Tabs.Screen
        name="admin-equb-mgmt"
        options={is.admin
          ? iconOpts('Equb Mgmt', 'albums')
          : hidden()}
      />
      <Tabs.Screen
        name="organizer-rw"
        options={is.organizer
          ? iconOpts('Rot & WD', 'git-compare')
          : hidden()}
      />
      <Tabs.Screen
        name="payouts"
        options={is.treasurer
          ? iconOpts('Payouts', 'arrow-down-circle')
          : hidden()}
      />
      <Tabs.Screen
        name="member-rotation"
        options={is.member
          ? iconOpts('Rotation', 'repeat')
          : hidden()}
      />
      <Tabs.Screen
        name="audit-log"
        options={is.auditor
          ? iconOpts('Audit Log', 'shield-checkmark')
          : hidden()}
      />

      {/* ── SLOT 4 ──────────────────────────────────────────────────── */}
      <Tabs.Screen
        name="admin-finance-reports"
        options={is.admin
          ? iconOpts('Finance', 'bar-chart')
          : hidden()}
      />
      <Tabs.Screen
        name="notifications"
        options={!is.admin
          ? iconOpts('Alerts', 'notifications')
          : hidden()}
      />

      {/* ── SLOT 5 — Account (all roles) ────────────────────────────── */}
      <Tabs.Screen
        name="account"
        options={iconOpts('Account', 'person-circle')}
      />

      {/* ── Legacy files kept but hidden ────────────────────────────── */}
      <Tabs.Screen name="profile"  options={hidden()} />
      <Tabs.Screen name="equbs"    options={hidden()} />
      <Tabs.Screen name="pay"      options={hidden()} />
      <Tabs.Screen name="administration"      options={hidden()} />
      <Tabs.Screen name="finance"             options={hidden()} />
      <Tabs.Screen name="withdrawals"         options={hidden()} />

    </Tabs>
  );
}
