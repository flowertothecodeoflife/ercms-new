/**
 * webNavigation.js
 *
 * Maps a web app URL path to the native tab screen name and sub-tab key.
 * Used by WebScreen to detect when an in-WebView navigation crosses into
 * a different tab, so the native tab bar can switch.
 *
 * resolveNavigation(path, role)
 *   → { screen, subTabPath } | null
 *
 *   screen     — expo-router screen name inside (tabs)/
 *   subTabPath — the exact path string the target screen should load
 *                (the target screen reads this from the event and sets
 *                 its active sub-tab accordingly)
 */

const WEB_BASE = process.env.EXPO_PUBLIC_WEB_BASE_URL || 'https://ercms-best.vercel.app';

// ── Route table ───────────────────────────────────────────────────────────────
// Each entry: { match, screen(role), subTabPath }
// match is tested with path.startsWith()
// screen is a function of role so admin and organizer can share /equbs

const ROUTE_TABLE = [
  // Admin — Administration
  { match: '/admin/users',    screen: () => 'admin-administration', subTabPath: '/admin/users'    },
  { match: '/admin/settings', screen: () => 'admin-administration', subTabPath: '/admin/settings' },
  { match: '/admin/site',     screen: () => 'admin-administration', subTabPath: '/admin/site'     },

  // Admin — Equb Management / Organizer — Equb Management (shared URLs)
  { match: '/equbs',       screen: r => r === 'admin' ? 'admin-equb-mgmt' : 'organizer-equb-mgmt', subTabPath: '/equbs'       },
  { match: '/memberships', screen: r => r === 'admin' ? 'admin-equb-mgmt' : 'organizer-equb-mgmt', subTabPath: '/memberships'  },
  { match: '/meetings',    screen: r => r === 'admin' ? 'admin-equb-mgmt' : 'organizer-equb-mgmt', subTabPath: '/meetings'     },

  // Admin — Equb Management only
  { match: '/rotations',   screen: r => r === 'admin' ? 'admin-equb-mgmt'  : 'organizer-rw', subTabPath: '/rotations'   },
  { match: '/withdrawals', screen: r => r === 'admin' ? 'admin-equb-mgmt'  : 'organizer-rw', subTabPath: '/withdrawals' },

  // Admin — Finance & Reports
  { match: '/contributions', screen: r => r === 'admin' ? 'admin-finance-reports' : 'contributions', subTabPath: '/contributions' },
  { match: '/payouts',       screen: r => r === 'admin' ? 'admin-finance-reports' : 'payouts',       subTabPath: '/payouts'       },
  { match: '/reports',       screen: r => r === 'admin' ? 'admin-finance-reports' : 'reports',       subTabPath: '/reports'       },
  { match: '/audit-log',     screen: r => r === 'admin' ? 'admin-finance-reports' : 'audit-log',     subTabPath: '/audit-log'     },

  // Member — My Equb
  { match: '/my-equbs',         screen: () => 'member-my-equb',  subTabPath: '/my-equbs'         },
  { match: '/my-contributions', screen: () => 'member-my-equb',  subTabPath: '/my-contributions' },
  { match: '/my-payouts',       screen: () => 'member-my-equb',  subTabPath: '/my-payouts'       },

  // Member — Rotation & Request
  { match: '/my-rotation',        screen: () => 'member-rotation', subTabPath: '/my-rotation'        },
  { match: '/withdrawal-request', screen: () => 'member-rotation', subTabPath: '/withdrawal-request' },

  // All roles — Notifications
  { match: '/notifications', screen: () => 'notifications', subTabPath: '/notifications' },

  // Dashboard — already on index, no switch needed (handled separately)
  { match: '/dashboard', screen: () => 'index', subTabPath: '/dashboard' },
];

/**
 * Given a URL (full or path-only) and the current user role,
 * returns { screen, subTabPath } if navigation should switch tabs,
 * or null if no switch is needed (same tab or unrecognised route).
 *
 * @param {string} url      full URL or path, e.g. 'https://...vercel.app/equbs' or '/equbs'
 * @param {string} role     user role: 'admin' | 'organizer' | 'treasurer' | 'member' | 'auditor'
 * @param {string} currentScreen  name of the screen currently displayed
 * @returns {{ screen: string, subTabPath: string } | null}
 */
export function resolveNavigation(url, role, currentScreen) {
  // Strip the web base URL if present to get just the path
  let path = url;
  if (path.startsWith(WEB_BASE)) {
    path = path.slice(WEB_BASE.length);
  }
  // Normalise: strip query string and hash
  path = path.split('?')[0].split('#')[0];
  if (!path.startsWith('/')) path = '/' + path;

  // Find the matching route
  for (const route of ROUTE_TABLE) {
    if (path === route.match || path.startsWith(route.match + '/') || path.startsWith(route.match + '?')) {
      const targetScreen = route.screen(role);
      // Only trigger if we're switching to a DIFFERENT screen
      if (targetScreen === currentScreen) return null;
      return { screen: targetScreen, subTabPath: route.subTabPath };
    }
  }

  return null; // path not in table — stay in current tab
}

/** DeviceEventEmitter event name used for cross-component tab switching */
export const WEB_NAV_EVENT = 'ercms_web_navigate';
