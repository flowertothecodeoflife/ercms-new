/**
 * My Equb tab — member role.
 * Sub-tabs: My Equbs · My Contributions · My Payouts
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
  { key: 'equbs',         label: 'My Equbs',        path: '/my-equbs'         },
  { key: 'contributions', label: 'My Contributions', path: '/my-contributions' },
  { key: 'payouts',       label: 'My Payouts',       path: '/my-payouts'       },
];

function pathToKey(path) {
  return TABS.find(t => t.path === path)?.key ?? 'equbs';
}

export default function MemberMyEqub() {
  const theme = useTheme();
  const { initialPath } = useLocalSearchParams();
  const [active, setActive] = useState(() => initialPath ? pathToKey(initialPath) : 'equbs');

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/my-equbs';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="My Equb" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="member-my-equb" />
    </View>
  );
}
