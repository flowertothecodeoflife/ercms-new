/**
 * Administration tab — admin only.
 * Sub-tabs: User Management · Settings · Site Content
 * Each sub-tab loads the corresponding web page inside a WebView.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';

const TABS = [
  { key: 'users',    label: 'User Management',  path: '/admin/users'    },
  { key: 'settings', label: 'Settings',          path: '/admin/settings' },
  { key: 'site',     label: 'Site Content',      path: '/admin/site'     },
];

export default function AdminAdministration() {
  const theme = useTheme();
  const [active, setActive] = useState('users');
  const currentPath = TABS.find(t => t.key === active)?.path ?? '/admin/users';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Administration" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} />
    </View>
  );
}
