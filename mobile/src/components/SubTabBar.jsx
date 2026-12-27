/**
 * SubTabBar — horizontal scrollable sub-navigation strip.
 *
 * Sits directly below AppHeader inside section screens that map to
 * multiple web pages (e.g. Administration, Equb Management).
 *
 * Props:
 *   tabs    {Array<{key: string, label: string, badge?: number}>}
 *   active  {string}   key of the currently visible tab
 *   onChange {(key: string) => void}
 */
import React, { useRef, useEffect } from 'react';
import {
  View, Text, Pressable, ScrollView, StyleSheet,
} from 'react-native';
import { useTheme } from '../lib/theme';

export default function SubTabBar({ tabs = [], active, onChange }) {
  const theme    = useTheme();
  const s        = makeStyles(theme);
  const scrollRef = useRef(null);

  // Auto-scroll so the active tab is always visible
  useEffect(() => {
    const idx = tabs.findIndex(t => t.key === active);
    if (idx < 0 || !scrollRef.current) return;
    // Approximate scroll offset: each tab ~100px wide + 16px gap
    scrollRef.current.scrollTo({ x: Math.max(0, (idx - 1) * 116), animated: true });
  }, [active, tabs]);

  return (
    <View style={s.wrapper}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.strip}
      >
        {tabs.map(tab => {
          const isActive = tab.key === active;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onChange(tab.key)}
              style={[s.tab, isActive && s.tabActive]}
              android_ripple={{ color: theme.border }}
            >
              <View style={s.labelRow}>
                <Text style={[s.label, isActive && s.labelActive]} numberOfLines={1}>
                  {tab.label}
                </Text>
                {tab.badge > 0 && (
                  <View style={s.badge}>
                    <Text style={s.badgeText}>
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </Text>
                  </View>
                )}
              </View>
              {/* Active underline */}
              {isActive && <View style={s.underline} />}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const makeStyles = (theme) => StyleSheet.create({
  wrapper: {
    backgroundColor: theme.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  strip: {
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  tab: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 0,
    marginRight: 2,
    alignItems: 'center',
    position: 'relative',
    minWidth: 80,
  },
  tabActive: {},
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingBottom: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.textMuted,
  },
  labelActive: {
    color: theme.primary,
    fontWeight: '800',
  },
  badge: {
    backgroundColor: theme.danger,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '900',
  },
  underline: {
    position: 'absolute',
    bottom: 0,
    left: 10,
    right: 10,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: theme.primary,
  },
});
