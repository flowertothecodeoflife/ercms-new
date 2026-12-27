/**
 * Same strong-password rules as backend and web client.
 */
export const PASSWORD_RULES = [
  { id: 'length',    label: 'At least 8 characters',               test: (p) => (p || '').length >= 8 },
  { id: 'uppercase', label: 'One uppercase letter (A-Z)',          test: (p) => /[A-Z]/.test(p || '') },
  { id: 'lowercase', label: 'One lowercase letter (a-z)',          test: (p) => /[a-z]/.test(p || '') },
  { id: 'digit',     label: 'One number (0-9)',                    test: (p) => /[0-9]/.test(p || '') },
  { id: 'special',   label: 'One special character (!@#$…)',        test: (p) => /[^A-Za-z0-9]/.test(p || '') },
];

export function getPasswordErrors(password) {
  return PASSWORD_RULES.filter((r) => !r.test(password)).map((r) => r.label);
}

export function isStrongPassword(password) {
  return getPasswordErrors(password).length === 0;
}
