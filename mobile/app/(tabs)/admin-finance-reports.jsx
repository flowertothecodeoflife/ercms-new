import React, { useState, useEffect } from 'react';
import { View, DeviceEventEmitter } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';
import { WEB_SUBTAB_EVENT } from './_layout';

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
  const [active, setActive] = useState('contributions');

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(WEB_SUBTAB_EVENT, ({ screen, subTabPath }) => {
      if (screen === 'admin-finance-reports') {
        setActive(pathToKey(subTabPath));
      }
    });
    return () => sub.remove();
  }, []);

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/contributions';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Finance & Reports" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="admin-finance-reports" />
    </View>
  );
}
