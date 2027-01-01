import React, { useState, useEffect } from 'react';
import { View, DeviceEventEmitter } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';
import { WEB_SUBTAB_EVENT } from './_layout';

const TABS = [
  { key: 'users',    label: 'User Management', path: '/admin/users'    },
  { key: 'settings', label: 'Settings',         path: '/admin/settings' },
  { key: 'site',     label: 'Site Content',     path: '/admin/site'     },
];

function pathToKey(path) {
  return TABS.find(t => t.path === path)?.key ?? 'users';
}

export default function AdminAdministration() {
  const theme = useTheme();
  const [active, setActive] = useState('users');

  // Listen for cross-tab navigation targeting this screen
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(WEB_SUBTAB_EVENT, ({ screen, subTabPath }) => {
      if (screen === 'admin-administration') {
        setActive(pathToKey(subTabPath));
      }
    });
    return () => sub.remove();
  }, []);

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/admin/users';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Administration" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="admin-administration" />
    </View>
  );
}
