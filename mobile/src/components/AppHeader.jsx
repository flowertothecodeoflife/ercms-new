/**
 * AppHeader — persistent top bar on every screen.
 *
 * Layout:  [ERCMS (Tab Name) ←marquee→]  —spacer—  [🔔]  [☀/🌙]  [EN/አማ]
 *
 * Props:
 *   title  {string|undefined}  — suffix shown after "ERCMS". When undefined or
 *                                 empty the header shows "ERCMS" only (no loop).
 *                                 When provided the full string "ERCMS  (title)"
 *                                 is measured; if it overflows the available
 *                                 width it marquee-scrolls in an infinite loop.
 */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, Pressable, StyleSheet, Animated, Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { useTheme } from '../lib/theme';
import { useAuth } from '../context/AuthContext';
import { getUnreadCount } from '../lib/ercms';
import { setAppLanguage } from '../lib/i18n';

// How many pixels per second the marquee scrolls
const MARQUEE_SPEED = 40;
// Gap (px) between end of text and start of repeated text
const MARQUEE_GAP   = 60;

function MarqueeText({ text, style, containerWidth }) {
  const anim        = useRef(new Animated.Value(0)).current;
  const [textWidth, setTextWidth] = useState(0);
  const loopRef     = useRef(null);

  const totalTravel = textWidth + MARQUEE_GAP;

  const startLoop = useCallback(() => {
    if (!totalTravel || totalTravel <= 0) return;
    anim.setValue(0);
    const duration = (totalTravel / MARQUEE_SPEED) * 1000;
    loopRef.current = Animated.loop(
      Animated.timing(anim, {
        toValue: -totalTravel,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loopRef.current.start();
  }, [totalTravel, anim]);

  useEffect(() => {
    if (loopRef.current) loopRef.current.stop();
    if (textWidth > 0 && containerWidth > 0 && textWidth > containerWidth) {
      startLoop();
    } else {
      anim.setValue(0);
    }
    return () => { if (loopRef.current) loopRef.current.stop(); };
  }, [textWidth, containerWidth, startLoop, anim]);

  const needsScroll = textWidth > containerWidth && containerWidth > 0;

  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Animated.View
        style={{
          flexDirection: 'row',
          transform: [{ translateX: needsScroll ? anim : 0 }],
        }}
      >
        {/* Primary text — always measured */}
        <Text
          style={style}
          numberOfLines={1}
          onLayout={e => setTextWidth(e.nativeEvent.layout.width)}
        >
          {text}
        </Text>
        {/* Ghost copy shown only when scrolling so it appears seamless */}
        {needsScroll && (
          <Text style={[style, { marginLeft: MARQUEE_GAP }]} numberOfLines={1}>
            {text}
          </Text>
        )}
      </Animated.View>
    </View>
  );
}

export default function AppHeader({ title }) {
  const { top }    = useSafeAreaInsets();
  const theme      = useTheme();
  const { user }   = useAuth();
  const { i18n }   = useTranslation();
  const s          = makeStyles(theme, top);

  const [unread, setUnread]           = useState(0);
  const [containerW, setContainerW]   = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetch = () => getUnreadCount().then(c => setUnread(c)).catch(() => {});
    fetch();
    const id = setInterval(fetch, 60000);
    return () => clearInterval(id);
  }, [user]);

  const toggleTheme = () => theme.setMode(theme.mode === 'dark' ? 'light' : 'dark');
  const toggleLang  = () => setAppLanguage(i18n.language === 'am' ? 'en' : 'am');
  const goNotifs    = () => router.push('/(tabs)/notifications');

  // Build the display string
  const displayText = title ? `ERCMS  (${title})` : 'ERCMS';

  return (
    <View style={s.bar}>
      {/* Title / marquee — takes all remaining horizontal space */}
      <View
        style={s.titleWrap}
        onLayout={e => setContainerW(e.nativeEvent.layout.width)}
      >
        {containerW > 0 && (
          <MarqueeText
            text={displayText}
            containerWidth={containerW}
            style={s.brand}
          />
        )}
      </View>

      {/* Action icons */}
      <View style={s.actions}>
        {/* Notification bell */}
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
      marginRight: 8,
      overflow: 'hidden',
    },
    brand: {
      color: theme.primary,
      fontSize: 18,
      fontWeight: '900',
      letterSpacing: 1.5,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      flexShrink: 0,
    },
    iconBtn:   { padding: 7, borderRadius: 10 },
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
