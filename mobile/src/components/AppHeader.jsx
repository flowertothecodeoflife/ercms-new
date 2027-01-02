/**
 * AppHeader — persistent top bar on every screen.
 *
 * Layout:  [ERCMS (Tab Name) ←marquee→]  —spacer—  [🔔]  [☀/🌙]  [EN/አማ]
 *
 * Props:
 *   title  {string|undefined}  — When omitted: static "ERCMS".
 *                                When provided: "ERCMS  (title)" — marquee-
 *                                scrolls infinitely if the string is wider
 *                                than the available space; static otherwise.
 *
 * How the marquee works
 * ─────────────────────
 * React Native's <Text numberOfLines={1}> reports a clipped layout width,
 * so we cannot measure the full text width inside the visible container.
 * Instead we render a hidden off-screen copy (opacity 0, absolute, unconstrained)
 * to get the true pixel width, then drive a looping Animated.timing that
 * translates both the visible text and its seamless ghost copy leftward.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, Pressable, StyleSheet, Animated, Easing, DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { useTheme } from '../lib/theme';
import { useAuth } from '../context/AuthContext';
import { getUnreadCount } from '../lib/ercms';
import { setAppLanguage } from '../lib/i18n';
import { BRIDGE_THEME_EVENT, BRIDGE_LANG_EVENT } from '../lib/webBridge';

const SPEED = 45;    // px / second
const GAP   = 56;    // px between end of text and start of ghost copy

// ─────────────────────────────────────────────────────────────────────────────
// MarqueeText
// ─────────────────────────────────────────────────────────────────────────────
function MarqueeText({ text, textStyle, containerWidth }) {
  const anim         = useRef(new Animated.Value(0)).current;
  const animRef      = useRef(null);
  const [fullWidth, setFullWidth] = useState(0); // measured off-screen

  const needsScroll = fullWidth > 0 && containerWidth > 0 && fullWidth > containerWidth;
  const travel      = fullWidth + GAP; // total px to travel per loop iteration

  // Start / restart loop whenever key params change
  useEffect(() => {
    if (animRef.current) { animRef.current.stop(); animRef.current = null; }
    if (!needsScroll) { anim.setValue(0); return; }

    anim.setValue(0);
    const duration = (travel / SPEED) * 1000;
    animRef.current = Animated.loop(
      Animated.timing(anim, {
        toValue: -travel,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      })
    );
    animRef.current.start();

    return () => {
      if (animRef.current) { animRef.current.stop(); animRef.current = null; }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsScroll, travel]);

  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      {/*
        Off-screen probe: render the text with no width constraint so
        onLayout reports the full natural pixel width.
        position:absolute + opacity:0 keeps it invisible and out of flow.
      */}
      <Text
        style={[textStyle, { position: 'absolute', opacity: 0, left: -9999 }]}
        numberOfLines={1}
        onLayout={e => setFullWidth(e.nativeEvent.layout.width)}
      >
        {text}
      </Text>

      {/* Visible scrolling row */}
      <Animated.View
        style={{
          flexDirection: 'row',
          transform: [{ translateX: anim }],
          // Make the row wide enough to hold text + gap + ghost without wrapping
          width: needsScroll ? fullWidth * 2 + GAP : containerWidth,
        }}
      >
        <Text style={textStyle} numberOfLines={1}>
          {text}
        </Text>
        {needsScroll && (
          <Text style={[textStyle, { marginLeft: GAP }]} numberOfLines={1}>
            {text}
          </Text>
        )}
      </Animated.View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AppHeader
// ─────────────────────────────────────────────────────────────────────────────
export default function AppHeader({ title }) {
  const { top }  = useSafeAreaInsets();
  const theme    = useTheme();
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const s        = makeStyles(theme, top);

  const [unread, setUnread]       = useState(0);
  const [containerW, setContainerW] = useState(0);

  // Poll unread notification count every 60 s
  useEffect(() => {
    if (!user) return;
    const fetch = () => getUnreadCount().then(c => setUnread(c)).catch(() => {});
    fetch();
    const id = setInterval(fetch, 60000);
    return () => clearInterval(id);
  }, [user]);

  const toggleTheme = () => {
    const next = theme.mode === 'dark' ? 'light' : 'dark';
    theme.setMode(next);
    // Sync to all open WebViews
    DeviceEventEmitter.emit(BRIDGE_THEME_EVENT, next);
  };

  const toggleLang = () => {
    const next = i18n.language === 'am' ? 'en' : 'am';
    setAppLanguage(next);
    // Sync to all open WebViews
    DeviceEventEmitter.emit(BRIDGE_LANG_EVENT, next);
  };
  const goNotifs    = () => router.push('/(tabs)/notifications');

  const displayText = title ? `ERCMS  (${title})` : 'ERCMS';

  return (
    <View style={s.bar}>
      {/* Title area — flex:1 gives the marquee all leftover space */}
      <View
        style={s.titleWrap}
        onLayout={e => setContainerW(e.nativeEvent.layout.width)}
      >
        {/* Don't render until we know the container width */}
        {containerW > 0 && (
          <MarqueeText
            text={displayText}
            containerWidth={containerW}
            textStyle={s.brand}
          />
        )}
      </View>

      {/* Right-hand icons — flexShrink:0 so they never get squeezed */}
      <View style={s.actions}>
        {/* Notification bell with live badge */}
        <Pressable onPress={goNotifs} style={s.iconBtn} hitSlop={8}>
          <Ionicons
            name={unread > 0 ? 'notifications' : 'notifications-outline'}
            size={22}
            color={unread > 0 ? theme.primary : theme.text}
          />
          {unread > 0 && (
            <View style={s.badge}>
              <Text style={s.badgeText}>{unread > 99 ? '99+' : unread}</Text>
            </View>
          )}
        </Pressable>

        {/* Theme toggle */}
        <Pressable onPress={toggleTheme} style={s.iconBtn} hitSlop={8}>
          <Ionicons
            name={theme.mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
            size={22}
            color={theme.text}
          />
        </Pressable>

        {/* Language toggle */}
        <Pressable onPress={toggleLang} style={[s.iconBtn, s.langBtn]} hitSlop={8}>
          <Text style={s.langText}>{i18n.language === 'am' ? 'EN' : 'አማ'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────
function makeStyles(theme, top) {
  return StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingTop: top + 10,
      paddingBottom: 10,
      paddingHorizontal: 16,
      backgroundColor: theme.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    titleWrap: {
      flex: 1,
      overflow: 'hidden',
      marginRight: 10,
    },
    brand: {
      color: theme.primary,
      fontSize: 18,
      fontWeight: '900',
      letterSpacing: 1.5,
      // No width constraint here — the Animated.View above controls width
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      flexShrink: 0,
    },
    iconBtn: { padding: 7, borderRadius: 10 },
    badge: {
      position: 'absolute',
      top: 2,
      right: 2,
      backgroundColor: theme.danger,
      borderRadius: 8,
      minWidth: 16,
      height: 16,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 3,
    },
    badgeText: { color: '#fff', fontSize: 9, fontWeight: '900' },
    langBtn:   { backgroundColor: theme.cardAlt, borderWidth: 1, borderColor: theme.border },
    langText:  { color: theme.text, fontWeight: '800', fontSize: 12 },
  });
}
