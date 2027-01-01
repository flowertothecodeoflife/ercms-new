import React, { useState, useEffect } from 'react';
import { View, DeviceEventEmitter } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';
import { WEB_SUBTAB_EVENT } from './_layout';

const TABS = [
  { key: 'schedule',   label: 'Schedule',          path: '/my-rotation'        },
  { key: 'withdrawal', label: 'Withdrawal Request', path: '/withdrawal-request' },
];

function pathToKey(path) {
  return TABS.find(t => t.path === path)?.key ?? 'schedule';
}

export default function MemberRotation() {
  const theme = useTheme();
  const [active, setActive] = useState('schedule');

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(WEB_SUBTAB_EVENT, ({ screen, subTabPath }) => {
      if (screen === 'member-rotation') {
        setActive(pathToKey(subTabPath));
      }
    });
    return () => sub.remove();
  }, []);

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/my-rotation';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Rotation & Request" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="member-rotation" />
    </View>
  );
}
