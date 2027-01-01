/**
 * Auth API wrappers — mirrors frontend/src/api/authApi.js exactly,
 * including the strong-password and OTP reset endpoints.
 */
import api, { setStoredToken, getStoredToken } from './api';

export async function login(username, password) {
  const res = await api.post('/auth/login/', { username, password });
  const data = res.data || {};
  if (data.token) await setStoredToken(data.token);
  const { token: _t, ...profile } = data;
  return profile;
}

export async function logout() {
  try {
    await api.post('/auth/logout/');
  } catch {
    // clearing locally regardless
  } finally {
    await setStoredToken('');
  }
}

export async function getMe() {
  try {
    const res = await api.get('/auth/me/');
    return res.data;
  } catch (err) {
    if ([401, 403].includes(err?.response?.status)) return null;
    throw err;
  }
}

export async function register(payload) {
  const res = await api.post('/auth/register/', payload);
  return res.data;
}

export async function changePassword(payload) {
  const res = await api.post('/auth/change-password/', payload);
  return res.data;
}

/**
 * Update the current user's profile fields.
 * Accepted fields: first_name, last_name, phone
 * Returns the updated profile object.
 */
export async function updateProfile(payload) {
  const res = await api.patch('/auth/me/', payload);
  return res.data;
}

// ── OTP forgot-password flow ──────────────────────────────────────────────
export async function forgotPassword(username) {
  const res = await api.post('/auth/forgot-password/', { username });
  return res.data; // { masked_email, detail }
}

export async function verifyOtp(username, otp) {
  const res = await api.post('/auth/verify-otp/', { username, otp });
  return res.data; // { session_token }
}

export async function resetPassword(payload) {
  const res = await api.post('/auth/reset-password/', payload);
  return res.data;
}

/** Restore session at boot: returns profile or null. */
export async function restoreSession() {
  const token = await getStoredToken();
  if (!token) return null;
  return getMe();
}
