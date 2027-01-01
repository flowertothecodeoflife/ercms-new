/**
 * Equb Management tab — admin only.
 * Sub-tabs: Equb Groups · Memberships · Meetings · Rotations · Withdrawals
 * Each sub-tab loads the corresponding web page inside a WebView.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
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

export default function AdminEqubMgmt() {
  const theme = useTheme();
  const [active, setActive] = useState('equbs');
  const currentPath = TABS.find(t => t.key === active)?.path ?? '/equbs';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Equb Management" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} />
    </View>
  );
}
