import React, { useState, useEffect } from 'react';
import { View, DeviceEventEmitter } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';
import { WEB_SUBTAB_EVENT } from './_layout';

const TABS = [
  { key: 'rotations',   label: 'Rotations',  path: '/rotations'   },
  { key: 'withdrawals', label: 'Withdrawals', path: '/withdrawals' },
];

function pathToKey(path) {
  return TABS.find(t => t.path === path)?.key ?? 'rotations';
}

export default function OrganizerRW() {
  const theme = useTheme();
  const [active, setActive] = useState('rotations');

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(WEB_SUBTAB_EVENT, ({ screen, subTabPath }) => {
      if (screen === 'organizer-rw') {
        setActive(pathToKey(subTabPath));
      }
    });
    return () => sub.remove();
  }, []);

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/rotations';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Rotations & Withdrawals" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="organizer-rw" />
    </View>
  );
}
