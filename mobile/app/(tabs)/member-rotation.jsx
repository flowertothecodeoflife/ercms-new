/**
 * Rotation & Request tab — member role.
 * Sub-tabs: Schedule · Withdrawal Request
 * Each sub-tab loads the corresponding web page inside a WebView.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';

const TABS = [
  { key: 'schedule',   label: 'Schedule',            path: '/my-rotation'        },
  { key: 'withdrawal', label: 'Withdrawal Request',   path: '/withdrawal-request' },
];

export default function MemberRotation() {
  const theme = useTheme();
  const [active, setActive] = useState('schedule');
  const currentPath = TABS.find(t => t.key === active)?.path ?? '/my-rotation';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Rotation & Request" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} />
    </View>
  );
}
