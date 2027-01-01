import React, { useState, useEffect } from 'react';
import { View, DeviceEventEmitter } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';
import { WEB_SUBTAB_EVENT } from './_layout';

const TABS = [
  { key: 'equbs',       label: 'Equb Groups', path: '/equbs'       },
  { key: 'memberships', label: 'Memberships', path: '/memberships'  },
  { key: 'meetings',    label: 'Meetings',    path: '/meetings'     },
  { key: 'rotations',   label: 'Rotations',   path: '/rotations'    },
  { key: 'withdrawals', label: 'Withdrawals', path: '/withdrawals'  },
];

function pathToKey(path) {
  return TABS.find(t => t.path === path)?.key ?? 'equbs';
}

export default function AdminEqubMgmt() {
  const theme = useTheme();
  const [active, setActive] = useState('equbs');

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(WEB_SUBTAB_EVENT, ({ screen, subTabPath }) => {
      if (screen === 'admin-equb-mgmt') {
        setActive(pathToKey(subTabPath));
      }
    });
    return () => sub.remove();
  }, []);

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/equbs';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Equb Management" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="admin-equb-mgmt" />
    </View>
  );
}
