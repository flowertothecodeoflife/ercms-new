/**
 * Finance & Reports tab — admin only.
 * Sub-tabs: Contributions · Payouts · Reports · Audit Log
 *
 * Reads ?initialPath= so cross-tab navigation opens the correct sub-tab.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';

const TABS = [
  { key: 'contributions', label: 'Contributions', path: '/contributions' },
  { key: 'payouts',       label: 'Payouts',       path: '/payouts'       },
  { key: 'reports',       label: 'Reports',       path: '/reports'       },
  { key: 'auditlog',      label: 'Audit Log',     path: '/audit-log'     },
];

function pathToKey(path) {
  return TABS.find(t => t.path === path)?.key ?? 'contributions';
}

export default function AdminFinanceReports() {
  const theme = useTheme();
  const { initialPath } = useLocalSearchParams();
  const [active, setActive] = useState(() => initialPath ? pathToKey(initialPath) : 'contributions');

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/contributions';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Finance & Reports" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="admin-finance-reports" />
    </View>
  );
}
