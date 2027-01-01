/**
 * Role-aware 5-tab layout with cross-tab navigation support.
 *
 * When a WebView URL changes to a path belonging to a different tab,
 * WebScreen emits WEB_NAV_EVENT. This layout:
 *   1. Emits WEB_SUBTAB_EVENT so the destination screen sets its sub-tab
 *   2. Calls router.push() to switch the native tab
 */
import React, { useEffect } from 'react';
import { Platform, DeviceEventEmitter } from 'react-native';
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/lib/theme';
import { useAuth } from '../../src/context/AuthContext';
import { WEB_NAV_EVENT } from '../../src/lib/webNavigation';

export const WEB_SUBTAB_EVENT = 'ercms_subtab_change';

const hidden = () => ({
  href: null,
  tabBarItemStyle: { display: 'none', width: 0 },
});

function iconOpts(label, iconName) {
  return {
    title: label,
    tabBarIcon: ({ color, size, focused }) => (
      <Ionicons
        name={focused ? iconName : `${iconName}-outline`}
        size={size ?? 24}
        color={color}
      />
    ),
  };
}

export default function TabsLayout() {
  const theme    = useTheme();
  const { user } = useAuth();
  const insets   = useSafeAreaInsets();
  const role     = user?.role ?? 'member';

  const is = {
    admin:     role === 'admin',
    organizer: role === 'organizer',
    treasurer: role === 'treasurer',
    member:    role === 'member',
    auditor:   role === 'auditor',
  };

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(WEB_NAV_EVENT, ({ screen, subTabPath }) => {
      // 1. Tell the destination screen which sub-tab to open
      if (subTabPath) {
        DeviceEventEmitter.emit(WEB_SUBTAB_EVENT, { screen, subTabPath });
      }
      // 2. Switch the native tab
      try {
        router.push(`/(tabs)/${screen}`);
      } catch (e) {
        // navigator not ready — ignore
      }
    });
    return () => sub.remove();
  }, []);

  const tabBarHeight = 56;
  const bottomPad    = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 0);

  const screenOpts = {
    headerShown: false,
    tabBarActiveTintColor:   theme.primary,
    tabBarInactiveTintColor: theme.tabInactive,
    tabBarShowLabel: true,
    tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginBottom: 2 },
    tabBarStyle: {
      backgroundColor: theme.card,
      borderTopColor:  theme.border,
      borderTopWidth:  1,
      height: tabBarHeight + bottomPad,
      paddingBottom: bottomPad,
      paddingTop: 4,
    },
  };

  return (
    <Tabs screenOptions={screenOpts}>
      <Tabs.Screen name="index"                 options={iconOpts('Dashboard', 'speedometer')} />
      <Tabs.Screen name="admin-administration"  options={is.admin     ? iconOpts('Administration', 'settings')       : hidden()} />
      <Tabs.Screen name="organizer-equb-mgmt"   options={is.organizer ? iconOpts('Equb Mgmt', 'albums')              : hidden()} />
      <Tabs.Screen name="contributions"         options={is.treasurer ? iconOpts('Contributions', 'arrow-up-circle') : hidden()} />
      <Tabs.Screen name="member-my-equb"        options={is.member    ? iconOpts('My Equb', 'wallet')                : hidden()} />
      <Tabs.Screen name="reports"               options={is.auditor   ? iconOpts('Reports', 'bar-chart')             : hidden()} />
      <Tabs.Screen name="admin-equb-mgmt"       options={is.admin     ? iconOpts('Equb Mgmt', 'albums')              : hidden()} />
      <Tabs.Screen name="organizer-rw"          options={is.organizer ? iconOpts('Rot & WD', 'git-compare')          : hidden()} />
      <Tabs.Screen name="payouts"               options={is.treasurer ? iconOpts('Payouts', 'arrow-down-circle')     : hidden()} />
      <Tabs.Screen name="member-rotation"       options={is.member    ? iconOpts('Rotation', 'repeat')               : hidden()} />
      <Tabs.Screen name="audit-log"             options={is.auditor   ? iconOpts('Audit Log', 'shield-checkmark')    : hidden()} />
      <Tabs.Screen name="admin-finance-reports" options={is.admin     ? iconOpts('Finance', 'bar-chart')             : hidden()} />
      <Tabs.Screen name="notifications"         options={!is.admin    ? iconOpts('Alerts', 'notifications')          : hidden()} />
      <Tabs.Screen name="account"               options={iconOpts('Account', 'person-circle')} />
      <Tabs.Screen name="profile"               options={hidden()} />
      <Tabs.Screen name="equbs"                 options={hidden()} />
      <Tabs.Screen name="pay"                   options={hidden()} />
      <Tabs.Screen name="administration"        options={hidden()} />
      <Tabs.Screen name="finance"               options={hidden()} />
      <Tabs.Screen name="withdrawals"           options={hidden()} />
    </Tabs>
  );
}
