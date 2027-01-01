/**
 * Rotation & Request tab — member role.
 * Sub-tabs: Schedule · Withdrawal Request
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
  { key: 'schedule',   label: 'Schedule',            path: '/my-rotation'        },
  { key: 'withdrawal', label: 'Withdrawal Request',   path: '/withdrawal-request' },
];

function pathToKey(path) {
  return TABS.find(t => t.path === path)?.key ?? 'schedule';
}

export default function MemberRotation() {
  const theme = useTheme();
  const { initialPath } = useLocalSearchParams();
  const [active, setActive] = useState(() => initialPath ? pathToKey(initialPath) : 'schedule');

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/my-rotation';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Rotation & Request" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="member-rotation" />
    </View>
  );
}
