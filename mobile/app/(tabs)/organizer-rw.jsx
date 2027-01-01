/**
 * Rotations & Withdrawals tab — organizer role.
 * Sub-tabs: Rotations · Withdrawals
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
  { key: 'rotations',   label: 'Rotations',   path: '/rotations'   },
  { key: 'withdrawals', label: 'Withdrawals',  path: '/withdrawals' },
];

function pathToKey(path) {
  return TABS.find(t => t.path === path)?.key ?? 'rotations';
}

export default function OrganizerRW() {
  const theme = useTheme();
  const { initialPath } = useLocalSearchParams();
  const [active, setActive] = useState(() => initialPath ? pathToKey(initialPath) : 'rotations');

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/rotations';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Rotations & Withdrawals" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="organizer-rw" />
    </View>
  );
}
