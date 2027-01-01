/**
 * Rotations & Withdrawals tab — organizer role.
 * Sub-tabs: Rotations · Withdrawals
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';

const TABS = [
  { key: 'rotations',   label: 'Rotations',   path: '/rotations'   },
  { key: 'withdrawals', label: 'Withdrawals',  path: '/withdrawals' },
];

export default function OrganizerRW() {
  const theme = useTheme();
  const [active, setActive] = useState('rotations');
  const currentPath = TABS.find(t => t.key === active)?.path ?? '/rotations';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Rotations & Withdrawals" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} />
    </View>
  );
}
