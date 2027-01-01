# ERCMS Mobile

React Native / Expo client for the **Equb Rotation & Contribution Management System**.  
Consumes the same Express REST API as the web frontend, using token auth (`Authorization: Token <key>`).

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
```

---

## Navigation architecture

### Primary navigation — 5 bottom tabs (all roles)

Each role gets exactly 5 bottom tabs. Tabs not belonging to the current role are hidden via `href: null`.

### Secondary navigation — horizontal sub-tab bar

Tabs that map to multiple web pages render a scrollable horizontal sub-tab bar at the top of the content area, directly below `AppHeader`. Each sub-tab renders the full equivalent of its web page.

### AppHeader behaviour

| Screen | Header title |
|--------|-------------|
| Dashboard | `ERCMS` — static |
| Any other tab | `ERCMS  (Tab Name)` — marquee-scrolls infinitely if the string overflows the available width |

The title suffix updates when the user switches bottom tabs. It reflects the **tab**, not the sub-tab.

### Safe area

`useSafeAreaInsets` applied to both `AppHeader` (top inset) and the tab bar (bottom inset), ensuring content never overlaps Android gesture bar, 2-button nav, or 3-button nav.

---

## Role-by-role tab structure

### Admin

| Tab | Icon | Sub-tabs | Web routes |
|-----|------|----------|------------|
| Dashboard | speedometer | — | `/dashboard` |
| Administration | settings | User Management · Settings · Site Content | `/admin/users` · `/admin/settings` · `/admin/site` |
| Equb Management | albums | Equb Groups · Memberships · Meetings · Rotations · Withdrawals | `/equbs` · `/memberships` · `/meetings` · `/rotations` · `/withdrawals` |
| Finance & Reports | bar-chart | Contributions · Payouts · Reports · Audit Log | `/contributions` · `/payouts` · `/reports` · `/audit-log` |
| Account | person-circle | — | `/profile` + logout |

### Organizer

| Tab | Icon | Sub-tabs | Web routes |
|-----|------|----------|------------|
| Dashboard | speedometer | — | `/dashboard` |
| Equb Management | albums | Equb Groups · Memberships · Meetings | `/equbs` · `/memberships` · `/meetings` |
| Rotations & Withdrawals | git-compare | Rotations · Withdrawals | `/rotations` · `/withdrawals` |
| Notifications | notifications | — | `/notifications` |
| Account | person-circle | — | `/profile` + logout |

### Treasurer

| Tab | Icon | Sub-tabs | Web routes |
|-----|------|----------|------------|
| Dashboard | speedometer | — | `/dashboard` |
| Contributions | arrow-up-circle | — | `/contributions` |
| Payouts | arrow-down-circle | — | `/payouts` |
| Notifications | notifications | — | `/notifications` |
| Account | person-circle | — | `/profile` + logout |

### Member

| Tab | Icon | Sub-tabs | Web routes |
|-----|------|----------|------------|
| Dashboard | speedometer | — | `/dashboard` |
| My Equb | wallet | My Equbs · My Contributions · My Payouts | `/my-equbs` · `/my-contributions` · `/my-payouts` |
| Rotation & Request | repeat | Schedule · Withdrawal Request | `/my-rotation` · `/withdrawal-request` |
| Notifications | notifications | — | `/notifications` |
| Account | person-circle | — | `/profile` + logout |

### Auditor

| Tab | Icon | Sub-tabs | Web routes |
|-----|------|----------|------------|
| Dashboard | speedometer | — | `/dashboard` |
| Reports | bar-chart | — | `/reports` |
| Audit Log | shield-checkmark | — | `/audit-log` |
| Notifications | notifications | — | `/notifications` |
| Account | person-circle | — | `/profile` + logout |

---

## File structure

```
mobile/
├── app/
│   ├── _layout.jsx                    Root stack — ThemeProvider, AuthContext, i18n, Chapa deep-link handler
│   ├── index.jsx                      Auth gate (tabs ↔ login)
│   ├── (auth)/
│   │   ├── login.jsx
│   │   ├── register.jsx
│   │   └── forgot.jsx
│   └── (tabs)/
│       ├── _layout.jsx                Role-aware 5-tab layout (safe-area bottom inset)
│       ├── index.jsx                  Dashboard — all roles
│       ├── account.jsx                Account — all roles
│       ├── notifications.jsx          Notifications — organizer/treasurer/member/auditor
│       │
│       ├── admin-administration.jsx   Admin tab 2: User Mgmt / Settings / Site Content
│       ├── admin-equb-mgmt.jsx        Admin tab 3: Equbs / Members / Meetings / Rotations / Withdrawals
│       ├── admin-finance-reports.jsx  Admin tab 4: Contributions / Payouts / Reports / Audit Log
│       │
│       ├── organizer-equb-mgmt.jsx    Organizer tab 2: Equbs / Members / Meetings
│       ├── organizer-rw.jsx           Organizer tab 3: Rotations / Withdrawals
│       │
│       ├── contributions.jsx          Treasurer tab 2 (no sub-tabs)
│       ├── payouts.jsx                Treasurer tab 3 (no sub-tabs)
│       │
│       ├── member-my-equb.jsx         Member tab 2: My Equbs / My Contributions / My Payouts
│       ├── member-rotation.jsx        Member tab 3: Schedule / Withdrawal Request
│       │
│       ├── reports.jsx                Auditor tab 2 (no sub-tabs)
│       └── audit-log.jsx              Auditor tab 3 (no sub-tabs)
│
└── src/
    ├── components/
    │   ├── AppHeader.jsx              Top bar: ERCMS brand (marquee title), bell, theme, lang
    │   ├── SubTabBar.jsx              Horizontal scrollable sub-tab strip (used in section screens)
    │   ├── PaymentStatus.jsx          Animated 4-step payment stepper modal (Phase 5)
    │   ├── Charts.jsx                 BarChart, PieChart, LineChart via react-native-svg (Phase 8)
    │   ├── StatusBadge.jsx
    │   ├── EmptyState.jsx
    │   ├── LoadingScreen.jsx
    │   └── PasswordStrength.jsx
    ├── context/
    │   └── AuthContext.jsx
    └── lib/
        ├── api.js
        ├── auth.js
        ├── ercms.js
        ├── payments.js                Chapa + M-Pesa wrappers + startPolling helper
        ├── pushNotifications.js       Push token registration + notification handler (Phase 6)
        ├── theme.js
        ├── i18n.js
        └── passwordStrength.js
```

---

## Completed phases

### Phase 0 — Scaffold ✅
Expo SDK 58, expo-router, token auth, ThemeProvider (dark/light/system), i18n (en/am), 5-tab shell, SecureStore session persistence.

### Phase 1 — Auth screens ✅
Register (role picker, password strength), 3-step OTP forgot-password, role-aware home feed.

### Phase 2 — Equbs + Notifications ✅
Equbs grid/detail/join/membership-review, Notifications with unread filter and mark-read.

### Phase 3 — Role-aware architecture + AppHeader ✅
AppHeader component (bell, theme toggle, language toggle). Dynamic 5-tab layout. Role-specific screens for all five roles.

### Phase 4 — Full architecture redesign ✅
- Marquee title in AppHeader (`title` prop — static on Dashboard, scrolling on other tabs)
- Safe-area insets on tab bar and header
- `SubTabBar` reusable component
- Admin: 3-sub-tab Administration, 5-sub-tab Equb Management, 4-sub-tab Finance & Reports
- Organizer: 3-sub-tab Equb Management, 2-sub-tab Rotations & Withdrawals
- Member: 3-sub-tab My Equb, 2-sub-tab Rotation & Request
- Each sub-tab is a full port of the corresponding web page

### Phase 5 — Payments (Chapa + M-Pesa) ✅

**Member — contribution payment:**
- `src/lib/payments.js` — typed wrappers: `initiateChapa`, `initiateMpesa`, `verifyPayment`, `listBanks`, `initiateChapaPayout`, `startPolling`
- `PaymentStatus` component — animated 4-step modal: Initiating → Gateway → Verifying → Done / Failed
- My Contributions tab (member-my-equb.jsx):
  - **Chapa**: calls `/payments/chapa/initiate/`, opens checkout URL in `expo-web-browser` (in-app sheet), then polls `/payments/verify/ { tx_ref }` every 5 s until verified or 90 s timeout
  - **M-Pesa**: `PhonePrompt` modal collects Safaricom number, calls `/payments/mpesa/stk-push/`, then polls `/payments/verify/ { payment_id }` every 5 s
  - Both flows drive `PaymentStatus` step prop; retry button on failure
- Deep-link return: `app/_layout.jsx` `useChapaReturn` hook listens for `ercms://payment-return?chapa_status=success&tx_ref=...` on both cold-start and foreground, fires `verifyPayment` immediately when Chapa redirects back

**Treasurer — payout disbursement:**
- `payouts.jsx` — `BankPickerModal`: fetches `/payments/chapa/banks/`, searchable list, account number input, calls `initiateChapaPayout` → confirms Chapa bank transfer
- Each pending payout card has two buttons: **Chapa Transfer** (gateway) and **Manual** (direct mark-paid)
- Success banner auto-dismisses after 8 s

---

## Upcoming phases

### Phase 6 — Push Notifications ✅

**Mobile-only.** No backend changes — the existing `/auth/me/` endpoint accepts any extra fields.

- `src/lib/pushNotifications.js` — `registerForPushNotifications`: checks physical device, requests OS permission, gets `ExponentPushToken[...]`, sends it to `PATCH /auth/me/ { push_token }`, caches in AsyncStorage to skip redundant calls. `clearPushToken` on logout. `configureNotificationHandler` sets foreground banner/sound/badge behaviour.
- `src/context/AuthContext.jsx` — calls `registerForPushNotifications()` after login and session restore (fire-and-forget); `clearPushToken()` on logout.
- `app/_layout.jsx` — `useNotificationNavigation` hook: foreground listener emits `DeviceEventEmitter 'ercms_notification'`; tap listener reads `data.screen` from notification payload and navigates to the correct tab.
- `app/(tabs)/notifications.jsx` — subscribes to `'ercms_notification'`; silently reloads list and scrolls to top when a push arrives while the tab is open. Unread count shown in filter chip.
- `app.json` — `expo-notifications` plugin added with brand colour and default channel.

**End-to-end flow:** backend calls Expo Push API → Expo routes to FCM/APNs → device shows notification → user taps → app navigates to relevant screen.

### Phase 7 — Profile Editing ✅

**Mobile-only.** Uses existing `PATCH /auth/me/` and `POST /auth/change-password/` endpoints.

- `src/lib/auth.js` — added `updateProfile(payload)` wrapper (`PATCH /auth/me/`)
- `app/(tabs)/account.jsx` — fully rewritten:
  - **Edit Profile** row expands inline to a form: First Name, Last Name, Phone (editable) + Username, Email, Role (read-only). Calls `updateProfile()` then `refreshUser()` so the profile card initials update immediately. Success/error feedback shown inline.
  - **Change Password** row expands inline to a form: Current Password, New Password, Confirm New Password — all with eye-toggle visibility. Live `StrengthBar` shows password strength as you type. Match indicator confirms both new password fields agree. Calls `changePassword({ old_password, new_password })`. Clears fields on success.
  - Both forms collapse on Cancel or after successful save. Only one form is open at a time.
  - Logout confirmation alert unchanged.

### Phase 8 — Charts in Finance & Reports ✅

**Mobile-only.** Uses `react-native-svg` (no Skia / Reanimated / New Architecture required — works in Expo Go).

- `src/components/Charts.jsx` — three reusable chart components:
  - **`BarChart`** — vertical bars with value labels, coloured per-bar, baseline, `fmtK` axis labels (1K / 1M)
  - **`PieChart`** — donut chart with SVG arc math, legend with % labels, total in centre
  - **`LineChart`** — polyline with area fill, dots, value labels, baseline
  - **`ChartCard`** — titled wrapper card
  - **`StatRow`** — labelled metric row used alongside charts

- `app/(tabs)/reports.jsx` (auditor tab) — charts added to System Overview:
  - PieChart: equb status distribution (active / draft / suspended / completed / cancelled)
  - BarChart: users by role
  - BarChart: contribution status (verified / pending / failed)
  - Each expandable equb card now shows a BarChart: Collected vs Paid Out vs Balance

- `app/(tabs)/admin-finance-reports.jsx` — Reports sub-tab updated:
  - System overview mini-stat cards + PieChart (equb status) + BarChart (users by role) always visible above the equb picker
  - Per-equb Summary tab: metric rows + BarChart (financial) + BarChart (contribution status)

### Phase 9 — Offline Support & Caching 🔜
Install `@tanstack/react-query` with `AsyncStorage` persister. Serve stale data while re-fetching. Queue failed mutations (contribution submit, attendance mark) in a local queue; replay on reconnect using `@react-native-community/netinfo`. Show "Offline" banner in `AppHeader` when disconnected.

### Phase 10 — EAS Build & Distribution 🔜
Configure `eas.json` with `preview` profile (APK) and `production` profile (AAB). Set proper app icon (`assets/icon.png` 1024×1024), splash screen (`assets/splash.png`), and version/build numbers. Run `eas build --platform android --profile preview` for a distributable APK. For Play Store: signed AAB to internal track.

---

## Backend API reference (deployed)

**Base URL:** `https://ercms-new.vercel.app/api`

| Resource | Key endpoints |
|----------|--------------|
| Auth | `/auth/register/` `/auth/login/` `/auth/me/` `/auth/forgot-password/` `/auth/verify-otp/` `/auth/reset-password/` |
| Equbs | `/equbs/` `/equbs/<id>/` `/equbs/my/` `/equbs/<id>/status/` |
| Memberships | `/memberships/` `/memberships/<id>/review/` `/memberships/my/` |
| Contributions | `/contributions/` `/contributions/<id>/verify/` `/contributions/<id>/flag/` |
| Payments | `/payments/chapa/initiate/` `/payments/mpesa/stk-push/` `/payments/chapa/payout/` `/payments/chapa/banks/` `/payments/verify/` |
| Payouts | `/payouts/` `/payouts/my/` `/payouts/<id>/mark-paid/` |
| Rotations | `/rotations/` `/rotations/my/` |
| Meetings | `/meetings/` `/meetings/<id>/attendance/` |
| Withdrawals | `/withdrawals/` `/withdrawals/<id>/review/` |
| Notifications | `/notifications/` `/notifications/read-all/` `/notifications/unread-count/` |
| Reports | `/reports/system-overview/` `/reports/financial-summary/` |
| Audit Log | `/audit-log/` |
| Admin | `/admin/users/` `/admin/users/<id>/` |

---

## Tech stack

| Layer | Library | Version |
|-------|---------|---------|
| Framework | Expo | ~58.1.5 |
| Router | expo-router | ~58.1.2 |
| UI | React Native | 0.88.2 |
| Icons | @expo/vector-icons | ^15.0.2 |
| Auth storage | expo-secure-store | ~58.0.4 |
| Browser | expo-web-browser | ~58.1.0 |
| HTTP | axios | (via src/lib/api.js) |
| i18n | i18next | ^23.15.1 |
| Role picker | @react-native-picker/picker | 2.11.4 |

---

## Development notes

- Always run `npx expo start --clear` after adding new screens
- **Payment testing**: Chapa and M-Pesa webhooks need a public callback URL. Use `ngrok http 4000` and set `BACKEND_BASE_URL=https://<ngrok-id>.ngrok.io` in `expbackend/.env` before testing real gateway flows
- **Chapa test keys**: use `CHASECK_TEST-...` prefix. Test card: 4000 0000 0000 0000, any future expiry, any CVV
- **M-Pesa sandbox**: use Safaricom sandbox credentials; STK push only works to numbers registered in the sandbox
- **Deep-link testing on emulator**: `adb shell am start -W -a android.intent.action.VIEW -d "ercms://payment-return?chapa_status=success&tx_ref=ERCMS-C-TEST" com.ercms.mobile`
- `profile.jsx` still exists but is hidden in the tab layout (replaced by `account.jsx`)
- Keep `am.json` in sync with `frontend/src/locales/am.json`
