# ERCMS Mobile (Expo / React Native)

Instagram-style Android client for the ERCMS Equb platform, consuming the
deployed Express API with the same token-auth contract as the web frontend.

## Quick start

```powershell
cd mobile
npm install
npm start          # then press `a` for Android, or scan the QR with Expo Go
```

## Configuration

`mobile/.env` (gitignored) — copy from `.env.example`:

```
EXPO_PUBLIC_API_BASE_URL=https://ercms-new.vercel.app/api
```

## Structure

```
app/                    expo-router file routes
  _layout.jsx           providers (theme, i18n, auth) + root stack
  index.jsx             auth gate — tabs vs login
  (auth)/login.jsx      working token login (register + OTP reset arrive in Phase 1)
  (tabs)/               Home | Equbs | Pay | Notifications | Profile
src/
  lib/api.js            axios + Token header + 401 auto-logout
  lib/auth.js           register/login/logout/me/change-password/OTP reset
  lib/theme.js          dark/light palettes, persisted preference
  lib/i18n.js           en/am — reuses the web locale JSONs verbatim
  lib/passwordStrength.js  same strong-password rules as backend
  context/AuthContext.jsx  session state + login/logout/restore
  locales/              en.json / am.json copied from frontend/src/locales
```

## Phases

- Phase 0 (this): scaffold, token auth, theme/i18n, tab shell ✅
- Phase 1: register + OTP reset screens, role-aware Home feed
- Phase 2: Equbs grid/detail/join, organizer membership review
- Phase 3: Pay tab — Chapa checkout (expo-web-browser + /payments/verify/) and M-Pesa STK push with verification polling
- Phase 4: notifications feed + badge, profile editing, admin/auditor stacks
- Phase 5: push notifications + polish
- Phase 6: EAS preview APK for demo installs
