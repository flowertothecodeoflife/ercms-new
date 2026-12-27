/**
 * Theme tokens + provider. Follows system colour scheme by default and
 * persists manual overrides (dark / light / system) in AsyncStorage.
 */
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREF_KEY = 'ercms_theme_pref';

export const PALETTES = {
  dark: {
    mode: 'dark',
    bg: '#0d0e1a',
    card: '#151629',
    cardAlt: '#1c1e3a',
    text: '#f2f3ff',
    textMuted: '#9aa0c3',
    primary: '#6c63ff',
    primaryMuted: '#8f88ff',
    success: '#2fbf71',
    warning: '#f4a81d',
    danger: '#e5484d',
    border: '#26294d',
    tabInactive: '#7a7fa8',
  },
  light: {
    mode: 'light',
    bg: '#f5f6fb',
    card: '#ffffff',
    cardAlt: '#eef0fa',
    text: '#14142c',
    textMuted: '#5b5f7d',
    primary: '#5a52e8',
    primaryMuted: '#7c74ff',
    success: '#1c9e5a',
    warning: '#c98a00',
    danger: '#d33a3f',
    border: '#d9dbee',
    tabInactive: '#8b90b5',
  },
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [pref, setPref] = useState('system');

  useEffect(() => {
    AsyncStorage.getItem(PREF_KEY).then((v) => v && setPref(v)).catch(() => {});
  }, []);

  const setMode = (mode) => {
    setPref(mode);
    AsyncStorage.setItem(PREF_KEY, mode).catch(() => {});
  };

  const active = pref === 'system' ? (systemScheme === 'light' ? 'light' : 'dark') : pref;
  const theme = useMemo(() => ({ ...PALETTES[active], pref, setMode }), [active, pref]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
