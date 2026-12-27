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

## Architecture

```
mobile/
├── app/
│   ├── _layout.jsx               Root stack — ThemeProvider, AuthContext, i18n
│   ├── index.jsx                 Auth gate (tabs ↔ login)
│   ├── (auth)/
│   │   ├── login.jsx             Token login, eye-toggle
│   │   ├── register.jsx          Registration + role picker + password strength
│   │   └── forgot.jsx            3-step OTP reset
│   └── (tabs)/
│       ├── _layout.jsx           Role-aware 5-tab layout
│       ├── index.jsx             Role-aware dashboard (home feed)
│       ├── account.jsx           Profile, theme, language, sign-out (all roles)
│       │
│       ├── administration.jsx    admin — user list, role management
│       ├── finance.jsx           admin — contributions + payouts ledger
│       ├── reports.jsx           admin + auditor — system overview + per-equb
│       │
│       ├── equbs.jsx             organizer + member — equb grid, detail, join, review
│       ├── withdrawals.jsx       organizer — approve/reject withdrawal requests
│       │
│       ├── contributions.jsx     treasurer — verify/flag submissions
│       ├── payouts.jsx           treasurer — mark-paid payout schedule
│       │
│       ├── pay.jsx               member — contribution schedule + payment sheet
│       │
│       ├── audit-log.jsx         auditor — immutable action log
│       └── notifications.jsx     organizer + treasurer + member + auditor
│
└── src/
    ├── components/
    │   ├── AppHeader.jsx         Top bar: ERCMS brand, bell, theme, language
    │   ├── StatusBadge.jsx       Status pills
    │   ├── EmptyState.jsx        Empty state with optional CTA
    │   ├── LoadingScreen.jsx     Full-screen spinner
    │   └── PasswordStrength.jsx  Live strength bar + checklist
    ├── context/
    │   └── AuthContext.jsx       Session state, login/logout/restore
    └── lib/
        ├── api.js                Axios + Token header + 401 auto-logout
        ├── auth.js               register/login/logout/me/OTP reset
        ├── ercms.js              Resource wrappers (equbs, contributions, etc.)
        ├── theme.js              Dark/light palettes, persisted preference
        ├── i18n.js               en/am — reuses web locale JSONs
        └── passwordStrength.js   5-rule validator (mirrors backend)
```

### Tab sets per role

| Slot | admin | organizer | treasurer | member | auditor |
|------|-------|-----------|-----------|--------|---------|
| 1 | Dashboard | Dashboard | Dashboard | Dashboard | Dashboard |
| 2 | Administration | Equb Mgmt | Contributions | My Equbs | Reports |
| 3 | Finance | Withdrawals | Payouts | Pay | Audit Log |
| 4 | Reports | Notifications | Notifications | Notifications | Notifications |
| 5 | Account | Account | Account | Account | Account |

---

## Completed phases

### Phase 0 — Scaffold ✅
Expo SDK 58, expo-router, token auth, ThemeProvider (dark/light/system), i18n (en/am), 5-tab shell, SecureStore session persistence.

### Phase 1 — Auth screens ✅
Register (role picker, password strength), 3-step OTP forgot-password, role-aware home feed with live stats per role, KeyboardAvoidingView + eye-toggle on all password fields.

### Phase 2 — Equbs + Notifications ✅
Equbs grid with search + status filter chips, equb detail view, member join request, organizer membership approve/suspend/reject, notifications list with unread filter + mark-read + mark-all-read. Shared components: `StatusBadge`, `EmptyState`, `LoadingScreen`.

### Phase 3 — Role-aware architecture + AppHeader ✅
Persistent `AppHeader` (ERCMS brand, notification bell with live unread count, theme toggle, language toggle). Dynamic 5-tab layout driven by user role. Full set of role-specific screens for all five roles (see Architecture above). `pay.jsx` rewritten with contribution schedule and payment-method bottom sheet stub.

---

## Upcoming phases

> Each phase is independently buildable. Phases 4–6 can proceed in parallel across roles.

---

### Phase 4 — Payments (Chapa + M-Pesa) 🔜

**Goal:** members can pay contributions directly from the app; treasurers can trigger payouts.

**Backend endpoints already live:**
- `POST /api/payments/chapa/initiate/` — returns a `checkout_url`
- `POST /api/payments/mpesa/stk-push/` — triggers STK push to phone
- `POST /api/payments/mpesa/callback/` — Daraja callback (auto-verifies)
- `POST /api/payments/chapa/webhook/` — Chapa webhook (auto-verifies)
- `POST /api/payments/chapa/payout/` — treasurer initiates bank transfer
- `GET  /api/payments/chapa/banks/` — list of supported banks

**Work needed in `mobile/`:**
1. `pay.jsx` — replace stub with real flow:
   - **Chapa**: call `/chapa/initiate/`, open `checkout_url` in `expo-web-browser`, poll `GET /contributions/<id>/` every 3 s until `status === 'verified'` or timeout
   - **M-Pesa**: call `/mpesa/stk-push/`, show "Check your phone" UI, poll same endpoint
   - Display success/failure screen with receipt summary
2. `payouts.jsx` — treasurer "Mark as Paid" button calls `/chapa/payout/`; show bank picker from `/chapa/banks/`
3. New component `src/components/PaymentStatus.jsx` — animated progress stepper (Initiating → Gateway → Verifying → Done)
4. Add `expo-web-browser` deep-link return handling (already in `package.json`)
5. Add `src/lib/payments.js` with typed wrappers for all payment endpoints

**Success criteria:** member can initiate, pay, and see contribution flip to `verified` without leaving the app.

---

### Phase 5 — Meetings 🔜

**Goal:** organizers can create/manage meetings; members can RSVP and view attendance history.

**Backend endpoints already live:**
- `GET/POST /api/meetings/` — list + create
- `GET/PATCH/DELETE /api/meetings/<id>/`
- `POST /api/meetings/<id>/attendance/` — mark attendance
- `GET /api/meetings/<id>/attendance/` — attendance records

**Work needed in `mobile/`:**
1. New screen `(tabs)/meetings.jsx` — visible to organizer + member + treasurer
   - Organizer view: create meeting form (title, date, equb, agenda), attendance marking per member
   - Member view: upcoming meetings list, RSVP button (attending / not-attending)
2. Update `_layout.jsx` to show Meetings tab for organizer, member, treasurer
3. Home feed (`index.jsx`) — add "Next Meeting" card for applicable roles
4. New component `src/components/MeetingCard.jsx`
5. Add `listMeetings`, `createMeeting`, `markAttendance` to `src/lib/ercms.js`

---

### Phase 6 — Rotation & Payout Schedule 🔜

**Goal:** members can see when they receive their payout; organizers can manage rotation order.

**Backend endpoints already live:**
- `GET /api/rotations/` — full rotation schedule for an equb
- `GET /api/rotations/my/` — current user's rotation entries
- `GET/PATCH /api/rotations/<id>/` — single entry (organizer can reorder)
- `GET /api/payouts/` — full payout list (treasurer/admin)
- `GET /api/payouts/my/` — member's own payouts

**Work needed in `mobile/`:**
1. New screen `(tabs)/rotation.jsx` — visible to member + organizer
   - Member view: timeline of rotation slots, highlight "Your turn: Round N (est. date)"
   - Organizer view: drag-reorder list (use `react-native-draggable-flatlist`) + swap-slot action
2. Update `_layout.jsx` — add Rotation tab for member (replaces one slot) and organizer
3. `payouts.jsx` — add rotation context column (round, estimated date) already in API response
4. Home feed — add "Rotation position" card for member
5. Add `listRotations`, `getMyRotation`, `reorderRotation` to `src/lib/ercms.js`

---

### Phase 7 — Equb Creation & Full Organizer Flow 🔜

**Goal:** organizers can create equbs and manage the full lifecycle from the app.

**Backend endpoints already live:**
- `POST /api/equbs/` — create equb
- `PATCH /api/equbs/<id>/` — edit equb details
- `PATCH /api/equbs/<id>/status/` — change status
- `POST /api/memberships/` — add member
- `POST /api/memberships/<id>/review/` — approve/reject/suspend

**Work needed in `mobile/`:**
1. `equbs.jsx` — add "Create Equb" FAB for organizer role
2. New screen `(tabs)/equb-form.jsx` (or modal) — multi-step form:
   - Step 1: Name, description, frequency
   - Step 2: Contribution amount, max members, start date
   - Step 3: Review + submit
3. Equb detail — organizer: add "Invite Member" action (send by username or phone)
4. New component `src/components/StepForm.jsx` — reusable multi-step form shell
5. Add `createEqub`, `updateEqub`, `inviteMember` to `src/lib/ercms.js`

---

### Phase 8 — Profile Editing & Account Management 🔜

**Goal:** users can edit their profile details and change their password from the app.

**Backend endpoints already live:**
- `GET /api/auth/me/` — current user
- `PATCH /api/auth/me/` — update profile (first_name, last_name, phone_number)
- `POST /api/auth/change-password/` — change password with old + new

**Work needed in `mobile/`:**
1. `account.jsx` — wire "Edit Profile" to a real form screen
2. New screen `(auth)/edit-profile.jsx` — inline editing for name + phone
3. New screen `(auth)/change-password.jsx` — old password + new + confirm
4. Add `updateProfile`, `changePassword` to `src/lib/auth.js`

---

### Phase 9 — Push Notifications 🔜

**Goal:** users receive real-time push alerts for contributions, payouts, meeting reminders, and membership decisions.

**Work needed:**
1. Install `expo-notifications` and `expo-device`
2. Register push token on login; store in backend via new endpoint `PATCH /api/auth/me/` with `push_token` field (requires backend migration)
3. Backend: extend `sendNotification()` util to also fire FCM/APNs when `push_token` is set
4. `AppHeader.jsx` bell — navigate to `/(tabs)/notifications` on press (already does this, verify deep-link works from notification tap)
5. Handle notification tap → navigate to relevant screen (contribution detail, meeting, etc.)

---

### Phase 10 — Admin Panel Completion 🔜

**Goal:** admin can fully manage the system from the app — no need to open the web dashboard.

**Backend endpoints already live:**
- `GET/PATCH /api/admin/users/` — user list + role changes
- `GET /api/reports/system-overview/` — system stats
- `GET /api/reports/financial-summary/?equb=<id>` — per-equb financials
- `GET /api/audit-log/` — full audit trail
- `GET /api/notifications/` — all system notifications

**Work needed in `mobile/`:**
1. `administration.jsx` — add "Create User" action + user deactivation toggle
2. `finance.jsx` — add date-range filter and CSV export (share via `expo-sharing`)
3. `reports.jsx` — add charts using `victory-native` or `react-native-chart-kit`:
   - Bar chart: contributions per month
   - Pie chart: equb status distribution
   - Line chart: payout trend
4. New screen `(tabs)/site-settings.jsx` (admin only) — read/write `SiteSettings` singleton: site name, logo, about text
5. Add `getSiteSettings`, `updateSiteSettings` to `src/lib/ercms.js`

---

### Phase 11 — Bilingual Completion (Amharic) 🔜

**Goal:** every screen is fully translated — no English strings left visible in Amharic mode.

**Work needed:**
1. Audit all screens for hard-coded English strings
2. Move every string into `src/locales/en.json` and `src/locales/am.json`
3. Keep `en.json` / `am.json` in sync with `frontend/src/locales/` (single source of truth)
4. Test RTL-like layout considerations for Amharic text (longer strings, different character widths)
5. Add language switcher to the onboarding/login screen (before auth, so users pick language first)

---

### Phase 12 — Offline Support & Caching 🔜

**Goal:** the app is usable on poor connections — cached data shown while re-fetching.

**Work needed:**
1. Install `@tanstack/react-query` (or implement lightweight cache in `src/lib/cache.js`)
2. Wrap all API calls to serve stale data from AsyncStorage while fetching fresh
3. Queue failed mutation actions (contribution submit, attendance mark) in a local queue; replay on reconnect using `NetInfo` from `@react-native-community/netinfo`
4. Show "Offline" banner in `AppHeader` when `NetInfo.isConnected === false`
5. Cache notification unread count so the bell badge appears instantly on launch

---

### Phase 13 — EAS Build & Distribution 🔜

**Goal:** produce an installable `.apk` / `.aab` for demo and final submission.

**Work needed:**
1. Configure `eas.json` with `preview` profile (APK) and `production` profile (AAB)
2. Set app version, bundle ID (`com.ercms.app`), and icon/splash assets in `app.json`
3. Add app icon (`assets/icon.png` 1024×1024) and splash screen (`assets/splash.png`)
4. Run `eas build --platform android --profile preview`
5. Test APK on physical device and Android emulator
6. For Play Store submission: generate signed AAB, upload to internal track

---

## Backend API reference (deployed)

**Base URL:** `https://ercms-new.vercel.app/api`

| Resource | Endpoints |
|----------|-----------|
| Auth | `/auth/register/` `/auth/login/` `/auth/logout/` `/auth/me/` `/auth/forgot-password/` `/auth/verify-otp/` `/auth/reset-password/` `/auth/change-password/` |
| Equbs | `/equbs/` `/equbs/<id>/` `/equbs/my/` `/equbs/<id>/status/` |
| Memberships | `/memberships/` `/memberships/<id>/` `/memberships/my/` `/memberships/<id>/review/` |
| Contributions | `/contributions/` `/contributions/<id>/` `/contributions/<id>/verify/` `/contributions/<id>/flag/` |
| Payments | `/payments/chapa/initiate/` `/payments/chapa/webhook/` `/payments/chapa/payout/` `/payments/chapa/banks/` `/payments/mpesa/stk-push/` `/payments/mpesa/callback/` |
| Payouts | `/payouts/` `/payouts/<id>/` `/payouts/my/` `/payouts/<id>/mark-paid/` |
| Rotations | `/rotations/` `/rotations/<id>/` `/rotations/my/` |
| Meetings | `/meetings/` `/meetings/<id>/` `/meetings/<id>/attendance/` |
| Withdrawals | `/withdrawals/` `/withdrawals/<id>/` `/withdrawals/<id>/review/` |
| Notifications | `/notifications/` `/notifications/<id>/read/` `/notifications/read-all/` `/notifications/unread-count/` |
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

- Run with `--clear` flag after adding new screens: `npx expo start --clear`
- Backend is Express on Vercel (serverless) — cold starts may add ~1 s to first request
- `profile.jsx` still exists but is hidden in the tab layout (replaced by `account.jsx`)
- Payment webhooks require a public URL — use `ngrok` for local testing of Chapa/M-Pesa callbacks
- Amharic locale (`am.json`) is a copy of the web frontend's file; keep them in sync manually until a shared locale package is set up
