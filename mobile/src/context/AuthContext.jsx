/**
 * AuthContext — session state for the mobile app.
 *
 * Phase 6 addition:
 *   - registerForPushNotifications() called after every successful
 *     login and session restore
 *   - clearPushToken() called on logout so the next login re-registers
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import * as authApi from '../lib/auth';
import { AUTH_EVENT } from '../lib/api';
import {
  registerForPushNotifications,
  clearPushToken,
} from '../lib/pushNotifications';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [booting, setBooting] = useState(true);

  // Boot: restore session from stored token
  useEffect(() => {
    let alive = true;
    authApi.restoreSession()
      .then(async (profile) => {
        if (!alive) return;
        setUser(profile);
        // Register push token in the background — don't block boot
        if (profile) {
          registerForPushNotifications().catch(() => {});
        }
      })
      .catch(() => {})
      .finally(() => { if (alive) setBooting(false); });

    // 401 auto-logout event from api.js interceptor
    const sub = DeviceEventEmitter.addListener(AUTH_EVENT, () => setUser(null));
    return () => { alive = false; sub.remove(); };
  }, []);

  const login = useCallback(async (username, password) => {
    const profile = await authApi.login(username, password);
    setUser(profile);
    // Register push token after successful login (fire-and-forget)
    registerForPushNotifications().catch(() => {});
    return profile;
  }, []);

  const logout = useCallback(async () => {
    // Clear cached push token so next login always re-registers
    await clearPushToken();
    await authApi.logout();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const profile = await authApi.getMe();
    if (profile) setUser(profile);
    return profile;
  }, []);

  return (
    <AuthContext.Provider value={{ user, booting, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
