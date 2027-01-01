/**
 * Equb Management tab — admin only.
 * Sub-tabs: Equb Groups · Memberships · Meetings · Rotations · Withdrawals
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
  { key: 'equbs',       label: 'Equb Groups',  path: '/equbs'       },
  { key: 'memberships', label: 'Memberships',  path: '/memberships'  },
  { key: 'meetings',    label: 'Meetings',     path: '/meetings'     },
  { key: 'rotations',   label: 'Rotations',    path: '/rotations'    },
  { key: 'withdrawals', label: 'Withdrawals',  path: '/withdrawals'  },
];

function pathToKey(path) {
  return TABS.find(t => t.path === path)?.key ?? 'equbs';
}

export default function AdminEqubMgmt() {
  const theme = useTheme();
  const { initialPath } = useLocalSearchParams();
  const [active, setActive] = useState(() => initialPath ? pathToKey(initialPath) : 'equbs');

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/equbs';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Equb Management" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="admin-equb-mgmt" />
    </View>
  );
}
