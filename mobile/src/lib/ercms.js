/**
 * ERCMS resource API wrappers — thin typed helpers over src/lib/api.
 * Field names are the snake_case contract the Express backend returns.
 */
import api from './api';

// ── Equbs ──────────────────────────────────────────────────────────────────
export const listEqubs     = (params) => api.get('/equbs/', { params }).then(r => r.data);
export const getEqub       = (id)     => api.get(`/equbs/${id}/`).then(r => r.data);
export const getMyEqubs    = ()       => api.get('/equbs/my/').then(r => r.data);

// ── Memberships ─────────────────────────────────────────────────────────────
export const listMemberships   = (params) => api.get('/memberships/', { params }).then(r => r.data);
export const getMyMemberships  = ()       => api.get('/memberships/my/').then(r => r.data);

// ── Contributions ───────────────────────────────────────────────────────────
export const listContributions = (params) => api.get('/contributions/', { params }).then(r => r.data);

// ── Payouts ────────────────────────────────────────────────────────────────
export const listPayouts  = (params) => api.get('/payouts/', { params }).then(r => r.data);
export const getMyPayouts = ()       => api.get('/payouts/my/').then(r => r.data);

// ── Rotations (member entries) ─────────────────────────────────────────────
export const getMyRotationEntries = () => api.get('/rotations/my/').then(r => r.data);

// ── Notifications ───────────────────────────────────────────────────────────
export const listNotifications = (params) => api.get('/notifications/', { params }).then(r => r.data);
export const getUnreadCount     = ()       => api.get('/notifications/unread-count/').then(r => r.data.unread_count ?? 0);

// ── Reports ────────────────────────────────────────────────────────────────
export const getSystemOverview  = () => api.get('/reports/system-overview/').then(r => r.data);
export const getFinancialSummary= (equbId) => api.get('/reports/financial-summary/', { params: { equb: equbId } }).then(r => r.data);

/** Role helper used by the Home feed to choose API calls safely. */
export function roleBucket(role) {
  switch (role) {
    case 'admin':     return 'admin';
    case 'organizer': return 'organizer';
    case 'treasurer': return 'treasurer';
    case 'auditor':   return 'auditor';
    default:          return 'member';
  }
}
