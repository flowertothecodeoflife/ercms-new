/**
 * Administration tab — admin only.
 * Sub-tabs: User Management · Settings · Site Content
 *
 * Reads ?initialPath= from URL params so cross-tab navigation from the
 * Dashboard (or any other WebView) can land directly on the correct sub-tab.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTheme } from '../../src/lib/theme';
import AppHeader from '../../src/components/AppHeader';
import SubTabBar from '../../src/components/SubTabBar';
import WebScreen from '../../src/components/WebScreen';

const TABS = [
  { key: 'users',    label: 'User Management',  path: '/admin/users'    },
  { key: 'settings', label: 'Settings',          path: '/admin/settings' },
  { key: 'site',     label: 'Site Content',      path: '/admin/site'     },
];

function pathToKey(path) {
  return TABS.find(t => t.path === path)?.key ?? 'users';
}

export default function AdminAdministration() {
  const theme = useTheme();
  const { initialPath } = useLocalSearchParams();
  const [active, setActive] = useState(() => initialPath ? pathToKey(initialPath) : 'users');

  const currentPath = TABS.find(t => t.key === active)?.path ?? '/admin/users';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <AppHeader title="Administration" />
      <SubTabBar tabs={TABS} active={active} onChange={setActive} />
      <WebScreen path={currentPath} screenName="admin-administration" />
    </View>
  );
}
