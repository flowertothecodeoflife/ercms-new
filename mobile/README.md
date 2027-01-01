# ERCMS Mobile

React Native / Expo client for the **Equb Rotation & Contribution Management System**.

The app uses a **hybrid architecture**:
- Native shell (auth, navigation, AppHeader, tab bar, device features)
- WebView content (every functional screen loads the live web app at `https://ercms-best.vercel.app`)

This means every screen has **identical functionality to the web** — same UI, same data, same event handlers — automatically, with no separate mobile implementation needed. When the web app is updated, the mobile app reflects those changes instantly.

---

## Quick start

```powershell
cd mobile
npm install
npx expo start --clear   # press `a` for Android, or scan QR with Expo Go
```

## Configuration

Create `mobile/.env` (gitignored) from `.env.example`:

```
EXPO_PUBLIC_API_BASE_URL=https://ercms-new.vercel.app/api
EXPO_PUBLIC_WEB_BASE_URL=https://ercms-best.vercel.app
```

---

## Architecture

### Hybrid native + WebView design

```
┌─────────────────────────────────────────────┐
│  Native AppHeader                           │
│  ERCMS (Tab Name)  [🔔] [☀/🌙] [EN/አማ]    │
├─────────────────────────────────────────────┤
│  Native SubTabBar (where applicable)        │
│  [ Equb Groups ]  [ Memberships ]  [ ... ]  │
├─────────────────────────────────────────────┤
│                                             │
│  WebView                                    │
│  → loads https://ercms-best.vercel.app/...  │
│  → auth token injected via JS               │
│  → web navbar + sidebar hidden via CSS      │
│  → full web functionality available         │
│                                             │
├─────────────────────────────────────────────┤
│  Native Bottom Tab Bar                      │
│  [Dashboard][Tab2][Tab3][Tab4][Account]     │
└─────────────────────────────────────────────┘
```

### What is native (stays in React Native)

| Component | Why native |
|-----------|-----------|
| Login / Register / Forgot password | Auth before web session exists |
| AppHeader | Marquee title, notification bell, theme toggle, language toggle |
| SubTabBar | Tab navigation above WebView |
| Bottom tab bar | expo-router navigation |
| Account tab | Theme, language, edit profile, change password, logout |
| Payment flows (Chapa/M-Pesa) | expo-web-browser + device integration |
| Push notifications | Device-level |
| Auth gate (`index.jsx`) | Decides tabs vs login |

### What is a WebView (loads live web app)

Every other screen — Dashboard, all admin pages, equb management, contributions, payouts, reports, notifications, etc. — loads the corresponding URL from `https://ercms-best.vercel.app` inside a WebView.

### How auth works across the bridge

1. Mobile stores token in `expo-secure-store` on login
2. When a WebView opens, JavaScript is injected **before the page loads**:
   ```js
   localStorage.setItem('ercms_token', '<token>');
   localStorage.setItem('ercms_user', '<user_json>');
   ```
3. The web app reads `localStorage` on mount, finds the token, skips the login screen
4. On logout, `localStorage` is cleared in all open WebViews

### How the web UI is adapted for mobile

The web app's top navbar and left sidebar are hidden via injected CSS:
```css
.ercms-sidebar { display: none !important; }
.ercms-topbar  { display: none !important; }
.ercms-main    { margin-left: 0 !important; padding-top: 0 !important; }
```
The native AppHeader and tab bar replace them. The page content fills the full screen.

---

## Navigation structure

### Primary navigation — 5 bottom tabs (role-aware)

Each role gets exactly 5 bottom tabs. Irrelevant tabs are hidden via `href: null`.

### Secondary navigation — horizontal sub-tab bar (native)

Tabs that map to multiple web pages show a native scrollable sub-tab bar below the AppHeader. Each sub-tab switches the WebView URL.

### AppHeader title behaviour

| Screen | Header shows |
|--------|-------------|
| Dashboard | `ERCMS` — static |
| Any other tab | `ERCMS  (Tab Name)` — marquee-scrolls if text overflows |

---

## Role-by-role tab and WebView URL map

### Admin — 5 tabs

| Tab | Icon | Sub-tabs | WebView URL |
|-----|------|----------|-------------|
| Dashboard | speedometer | — | `/dashboard` |
| Administration | settings | User Management · Settings · Site Content | `/admin/users` · `/admin/settings` · `/admin/site` |
| Equb Management | albums | Equb Groups · Memberships · Meetings · Rotations · Withdrawals | `/equbs` · `/memberships` · `/meetings` · `/rotations` · `/withdrawals` |
| Finance & Reports | bar-chart | Contributions · Payouts · Reports · Audit Log | `/contributions` · `/payouts` · `/reports` · `/audit-log` |
| Account | person-circle | — | Native only |

### Organizer — 5 tabs

| Tab | Icon | Sub-tabs | WebView URL |
|-----|------|----------|-------------|
| Dashboard | speedometer | — | `/dashboard` |
| Equb Management | albums | Equb Groups · Memberships · Meetings | `/equbs` · `/memberships` · `/meetings` |
| Rotations & Withdrawals | git-compare | Rotations · Withdrawals | `/rotations` · `/withdrawals` |
| Notifications | notifications | — | `/notifications` |
| Account | person-circle | — | Native only |

### Treasurer — 5 tabs

| Tab | Icon | Sub-tabs | WebView URL |
|-----|------|----------|-------------|
| Dashboard | speedometer | — | `/dashboard` |
| Contributions | arrow-up-circle | — | `/contributions` |
| Payouts | arrow-down-circle | — | `/payouts` |
| Notifications | notifications | — | `/notifications` |
| Account | person-circle | — | Native only |

### Member — 5 tabs

| Tab | Icon | Sub-tabs | WebView URL |
|-----|------|----------|-------------|
| Dashboard | speedometer | — | `/dashboard` |
| My Equb | wallet | My Equbs · My Contributions · My Payouts | `/my-equbs` · `/my-contributions` · `/my-payouts` |
| Rotation & Request | repeat | Schedule · Withdrawal Request | `/my-rotation` · `/withdrawal-request` |
| Notifications | notifications | — | `/notifications` |
| Account | person-circle | — | Native only |

### Auditor — 5 tabs

| Tab | Icon | Sub-tabs | WebView URL |
|-----|------|----------|-------------|
| Dashboard | speedometer | — | `/dashboard` |
| Reports | bar-chart | — | `/reports` |
| Audit Log | shield-checkmark | — | `/audit-log` |
| Notifications | notifications | — | `/notifications` |
| Account | person-circle | — | Native only |

---

## File structure

```
mobile/
├── app/
│   ├── _layout.jsx                    Root stack — ThemeProvider, AuthContext, i18n,
│   │                                  Chapa deep-link handler, push notification listeners
│   ├── index.jsx                      Auth gate (tabs ↔ login)
│   ├── (auth)/
│   │   ├── login.jsx                  Native login — token auth
│   │   ├── register.jsx               Native register — role picker, password strength
│   │   └── forgot.jsx                 Native OTP reset — 3-step flow
│   └── (tabs)/
│       ├── _layout.jsx                Role-aware 5-tab layout (safe-area bottom inset)
│       ├── index.jsx                  Dashboard — WebView /dashboard
│       ├── account.jsx                Account — fully native (profile, theme, lang, logout)
│       ├── notifications.jsx          Notifications — WebView /notifications (+ push refresh)
│       │
│       ├── admin-administration.jsx   Admin tab 2: SubTabBar + WebView per sub-tab
│       ├── admin-equb-mgmt.jsx        Admin tab 3: SubTabBar + WebView per sub-tab
│       ├── admin-finance-reports.jsx  Admin tab 4: SubTabBar + WebView per sub-tab
│       │
│       ├── organizer-equb-mgmt.jsx    Organizer tab 2: SubTabBar + WebView per sub-tab
│       ├── organizer-rw.jsx           Organizer tab 3: SubTabBar + WebView per sub-tab
│       │
│       ├── contributions.jsx          Treasurer tab 2: WebView /contributions
│       ├── payouts.jsx                Treasurer tab 3: WebView /payouts
│       │
│       ├── member-my-equb.jsx         Member tab 2: SubTabBar + WebView per sub-tab
│       ├── member-rotation.jsx        Member tab 3: SubTabBar + WebView per sub-tab
│       │
│       ├── reports.jsx                Auditor tab 2: WebView /reports
│       └── audit-log.jsx              Auditor tab 3: WebView /audit-log
│
└── src/
    ├── components/
    │   ├── AppHeader.jsx              Native top bar: marquee title, bell, theme, lang
    │   ├── SubTabBar.jsx              Native horizontal sub-tab strip
    │   ├── WebScreen.jsx              WebView wrapper: token injection, CSS injection,
    │   │                              loading spinner, Android back handler
    │   ├── PaymentStatus.jsx          Animated 4-step payment stepper (Chapa/M-Pesa)
    │   ├── StatusBadge.jsx
    │   ├── EmptyState.jsx
    │   ├── LoadingScreen.jsx
    │   └── PasswordStrength.jsx
    ├── context/
    │   └── AuthContext.jsx            Session state — login/logout/restore/refreshUser
    └── lib/
        ├── api.js                     Axios + Token header + 401 auto-logout
        ├── auth.js                    login/logout/register/me/updateProfile/changePassword/OTP
        ├── ercms.js                   Resource wrappers (equbs, contributions, etc.)
        ├── payments.js                Chapa + M-Pesa wrappers + startPolling helper
        ├── pushNotifications.js       Push token registration + notification handler
        ├── theme.js                   Dark/light palettes, persisted preference
        ├── i18n.js                    en/am — reuses web locale JSONs
        └── passwordStrength.js        5-rule validator (matches backend)
```

---

## Completed phases

### Phase 0 — Scaffold ✅
Expo SDK 58, expo-router, token auth, ThemeProvider (dark/light/system), i18n (en/am), 5-tab shell, SecureStore session persistence.

### Phase 1 — Auth screens ✅
Native login, register (role picker, password strength), 3-step OTP forgot-password.

### Phase 2 — Role-aware home + Notifications ✅
Role-specific stat cards on Dashboard, Notifications list with unread filter and mark-read.

### Phase 3 — Role-aware architecture + AppHeader ✅
AppHeader (marquee title, bell, theme, language). Dynamic 5-tab layout. Role-specific screen files.

### Phase 4 — Full architecture redesign ✅
Safe-area insets, SubTabBar component, 5-tab + sub-tab layout for all roles.

### Phase 5 — Payments (Chapa + M-Pesa) ✅
Native payment flows: Chapa in-app browser + polling, M-Pesa STK push + polling, PaymentStatus stepper, Chapa payout BankPicker (treasurer), deep-link return handler.

### Phase 6 — Push Notifications ✅
Expo push token registration, foreground/tap handlers, auto-refresh notifications tab.

### Phase 7 — Profile Editing ✅
Native Account tab: Edit Profile (PATCH /auth/me/), Change Password (POST /auth/change-password/), live strength bar, match indicator.

### Phase 8 — Charts in Reports ✅
react-native-svg charts (BarChart, PieChart, LineChart) in Reports screens. No Skia/Reanimated required.

### Phase 9 — WebView content screens ✅

**Mobile-only.** The native React Native screen content is replaced with WebView screens loading the live web app at `https://ercms-best.vercel.app`. Every screen now has **identical functionality to the web** automatically.

**What was built:**

- `react-native-webview` installed (SDK 58 compatible)
- `src/components/WebScreen.jsx` — the core bridge component:
  - Reads the auth token from `expo-secure-store`
  - Injects it into `localStorage` as `ercms_auth_token` **before** the page renders (`injectedJavaScriptBeforeContentLoaded`) so the web app's React context finds it on mount
  - Injects CSS to hide `.ercms-sidebar` and `.ercms-topbar` — replaced by native `AppHeader` and tab bar
  - Shows a native `ActivityIndicator` loading spinner while the page loads
  - Handles Android hardware back button (goes back inside WebView or passes to expo-router)
  - Listens for `DeviceEventEmitter 'ercms_webview_clear_auth'` — clears `localStorage` on logout
  - `forwardRef` exposes `clearAuth()` and `reload()` for parent screens
  - Blocks external URLs (Chapa checkout etc.) from opening inside the WebView

- All section screens rewritten to use `WebScreen`:

| Screen file | Tab | Sub-tabs → WebView URLs |
|---|---|---|
| `index.jsx` | Dashboard | `/dashboard` |
| `admin-administration.jsx` | Administration | `/admin/users` · `/admin/settings` · `/admin/site` |
| `admin-equb-mgmt.jsx` | Equb Management | `/equbs` · `/memberships` · `/meetings` · `/rotations` · `/withdrawals` |
| `admin-finance-reports.jsx` | Finance & Reports | `/contributions` · `/payouts` · `/reports` · `/audit-log` |
| `organizer-equb-mgmt.jsx` | Equb Management | `/equbs` · `/memberships` · `/meetings` |
| `organizer-rw.jsx` | Rotations & Withdrawals | `/rotations` · `/withdrawals` |
| `contributions.jsx` | Contributions | `/contributions` |
| `payouts.jsx` | Payouts | `/payouts` |
| `member-my-equb.jsx` | My Equb | `/my-equbs` · `/my-contributions` · `/my-payouts` |
| `member-rotation.jsx` | Rotation & Request | `/my-rotation` · `/withdrawal-request` |
| `reports.jsx` | Reports | `/reports` |
| `audit-log.jsx` | Audit Log | `/audit-log` |
| `notifications.jsx` | Notifications | `/notifications` (+ push reload on `ercms_notification` event) |

- `account.jsx` — logout emits `ercms_webview_clear_auth` before ending session
- `.env.example` — `EXPO_PUBLIC_WEB_BASE_URL=https://ercms-best.vercel.app` added

### Phase 10 — EAS Build & Distribution 🔜
`eas.json` preview (APK) and production (AAB) profiles, app icon, splash screen, version numbers. `eas build --platform android --profile preview`.

---

## Native components reference

### WebScreen props

| Prop | Type | Description |
|------|------|-------------|
| `path` | string | Web app path e.g. `'/equbs'` |
| `title` | string | Shown in AppHeader marquee |
| `style` | ViewStyle | Optional container style |

### AppHeader props

| Prop | Type | Description |
|------|------|-------------|
| `title` | string | Tab name shown after "ERCMS". Omit on Dashboard for static "ERCMS". |

---

## URLs

| Service | URL |
|---------|-----|
| Backend API | `https://ercms-new.vercel.app/api` |
| Web app | `https://ercms-best.vercel.app` |
| GitHub | `https://github.com/flowertothecodeoflife/ercms-new` |

---

## Tech stack

| Layer | Library | Version |
|-------|---------|---------|
| Framework | Expo | ~58.1.5 |
| Router | expo-router | ~58.1.2 |
| UI | React Native | 0.88.2 |
| WebView | react-native-webview | (Phase 9) |
| Icons | @expo/vector-icons | ^15.0.2 |
| Auth storage | expo-secure-store | ~58.0.4 |
| Browser | expo-web-browser | ~58.1.0 |
| Notifications | expo-notifications | ~58.0.0 |
| HTTP | axios | (via src/lib/api.js) |
| i18n | i18next | ^23.15.1 |
| SVG charts | react-native-svg | ~16.0.0 |

---

## Development notes

- Run `npx expo start --clear` after any structural change
- The web app at `https://ercms-best.vercel.app` must be deployed and accessible for WebView screens to work
- Auth token bridge: the WebView only works if the web app reads `localStorage.ercms_token` — this is the existing web auth flow
- **Payment testing**: Chapa/M-Pesa webhooks need public callback URL — use ngrok locally, or test against Vercel deployment
- `profile.jsx` is hidden in the tab layout (replaced by `account.jsx`)
- Keep `am.json` in sync with `frontend/src/locales/am.json`
