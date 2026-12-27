/**
 * AuthContext — session state for the mobile app.
 * Mirrors frontend AuthContext: login stores token via lib/auth,
 * boot restores via /auth/me/, logout clears token.
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import * as authApi from '../lib/auth';
import { AUTH_EVENT } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let alive = true;
    authApi.restoreSession()
      .then((profile) => { if (alive) setUser(profile); })
      .catch(() => {})
      .finally(() => { if (alive) setBooting(false); });
    const sub = DeviceEventEmitter.addListener(AUTH_EVENT, () => setUser(null));
    return () => { alive = false; sub.remove(); };
  }, []);

  const login = useCallback(async (username, password) => {
    const profile = await authApi.login(username, password);
    setUser(profile);
    return profile;
  }, []);

  const logout = useCallback(async () => {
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
