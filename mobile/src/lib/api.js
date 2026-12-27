/**
 * Axios client for the ERCMS Express API.
 * Token auth identical to the web client:
 *   login returns { token, ...profile }
 *   every request sends "Authorization: Token <key>"
 *   401 clears the stored token and signals the auth gate.
 */
import axios from 'axios';
import { DeviceEventEmitter } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const TOKEN_KEY = 'ercms_auth_token';
const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'https://ercms-new.vercel.app/api';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

export const AUTH_EVENT = 'ercms:unauthorized';

export async function getStoredToken() {
  try {
    return (await SecureStore.getItemAsync(TOKEN_KEY)) || '';
  } catch {
    return '';
  }
}

export async function setStoredToken(token) {
  try {
    if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // secure store unavailable — session simply won't persist
  }
}

api.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) config.headers['Authorization'] = `Token ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error?.response?.status === 401) {
      await setStoredToken('');
      DeviceEventEmitter.emit(AUTH_EVENT);
    }
    return Promise.reject(error);
  }
);

export default api;
