import React, { useState, useEffect } from 'react';
import { View, DeviceEventEmitter } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';
import { WEB_SUBTAB_EVENT } from './_layout';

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
  const [active, setActive] = useState('equbs');

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(WEB_SUBTAB_EVENT, ({ screen, subTabPath }) => {
      if (screen === 'member-my-equb') {
        setActive(pathToKey(subTabPath));
      }
    });
    return () => sub.remove();
  }, []);

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/my-equbs';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="My Equb" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="member-my-equb" />
    </View>
  );
}
