/**
 * My Equb tab — member role.
 * Sub-tabs: My Equbs · My Contributions · My Payouts
 * Each sub-tab loads the corresponding web page inside a WebView.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';

const TABS = [
  { key: 'equbs',         label: 'My Equbs',        path: '/my-equbs'         },
  { key: 'contributions', label: 'My Contributions', path: '/my-contributions' },
  { key: 'payouts',       label: 'My Payouts',       path: '/my-payouts'       },
];

export default function MemberMyEqub() {
  const theme = useTheme();
  const [active, setActive] = useState('equbs');
  const currentPath = TABS.find(t => t.key === active)?.path ?? '/my-equbs';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="My Equb" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} />
    </View>
  );
}
