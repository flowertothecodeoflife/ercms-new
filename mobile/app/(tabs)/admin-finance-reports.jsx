/**
 * Finance & Reports tab — admin only.
 * Sub-tabs: Contributions · Payouts · Reports · Audit Log
 * Each sub-tab loads the corresponding web page inside a WebView.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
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

export default function AdminFinanceReports() {
  const theme = useTheme();
  const [active, setActive] = useState('contributions');
  const currentPath = TABS.find(t => t.key === active)?.path ?? '/contributions';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Finance & Reports" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} />
    </View>
  );
}
