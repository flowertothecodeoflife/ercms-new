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
│   ├── _layout.jsx                    Root stack — ThemeProvider, AuthContext, i18n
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

---

## Upcoming phases

### Phase 5 — Payments (Chapa + M-Pesa)
Wire up `/payments/chapa/initiate/` and `/payments/mpesa/stk-push/` in `member-my-equb.jsx` My Contributions tab. Add `PaymentStatus` stepper component and Chapa deep-link return handling via `expo-web-browser`.

### Phase 6 — Push Notifications
Install `expo-notifications`, register push token on login, extend backend `sendNotification()` to fire FCM/APNs.

### Phase 7 — Profile Editing
Wire Account tab Edit Profile and Change Password to `PATCH /api/auth/me/` and `POST /api/auth/change-password/`.

### Phase 8 — Charts in Finance & Reports
Add `victory-native` bar/pie/line charts to the Reports sub-tab.

### Phase 9 — Offline Support
`@tanstack/react-query` with AsyncStorage persistence, mutation queue, NetInfo offline banner.

### Phase 10 — EAS Build
`eas.json` preview (APK) and production (AAB) profiles, app icon, splash screen.

---

## Backend API reference (deployed)

**Base URL:** `https://ercms-new.vercel.app/api`

| Resource | Key endpoints |
|----------|--------------|
| Auth | `/auth/register/` `/auth/login/` `/auth/me/` `/auth/forgot-password/` `/auth/verify-otp/` `/auth/reset-password/` |
| Equbs | `/equbs/` `/equbs/<id>/` `/equbs/my/` `/equbs/<id>/status/` |
| Memberships | `/memberships/` `/memberships/<id>/review/` `/memberships/my/` |
| Contributions | `/contributions/` `/contributions/<id>/verify/` `/contributions/<id>/flag/` |
| Payments | `/payments/chapa/initiate/` `/payments/mpesa/stk-push/` `/payments/chapa/payout/` |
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
- Payment webhooks need a public URL — use `ngrok` for Chapa/M-Pesa local testing
- `profile.jsx` still exists but is hidden in the tab layout (replaced by `account.jsx`)
- Keep `am.json` in sync with `frontend/src/locales/am.json`
