/**
 * Password strength utilities — same rules as the backend.
 * Minimum: 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special character.
 */

export const PASSWORD_RULES = [
  { id: 'length',    label: 'At least 8 characters',              test: (p) => p.length >= 8 },
  { id: 'uppercase', label: 'At least one uppercase letter (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'lowercase', label: 'At least one lowercase letter (a-z)', test: (p) => /[a-z]/.test(p) },
  { id: 'digit',     label: 'At least one number (0-9)',           test: (p) => /[0-9]/.test(p) },
  { id: 'special',   label: 'At least one special character (!@#$%…)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

/** Returns array of failing rule labels. Empty = strong. */
export function getPasswordErrors(password) {
  if (!password) return PASSWORD_RULES.map(r => r.label);
  return PASSWORD_RULES.filter(r => !r.test(password)).map(r => r.label);
}

/** Returns 0–4 score (number of passing extra rules beyond length). */
export function getPasswordScore(password) {
  if (!password) return 0;
  return PASSWORD_RULES.filter(r => r.test(password)).length;
}
