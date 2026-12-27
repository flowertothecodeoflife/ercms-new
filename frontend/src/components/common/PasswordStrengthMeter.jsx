/**
 * PasswordStrengthMeter — shows a colour bar + checklist of requirements.
 * Drop it directly below any password input.
 *
 * Usage:
 *   <PasswordStrengthMeter password={form.password} />
 */
import React from 'react';
import { PASSWORD_RULES, getPasswordScore } from '../../utils/passwordStrength';

export default function PasswordStrengthMeter({ password }) {
  if (!password) return null;

  const score   = getPasswordScore(password);           // 0–5
  const pct     = Math.round((score / PASSWORD_RULES.length) * 100);

  const colour =
    score <= 1 ? '#dc3545' :   // red
    score <= 2 ? '#fd7e14' :   // orange
    score <= 3 ? '#ffc107' :   // yellow
    score <= 4 ? '#20c997' :   // teal
                 '#198754';    // green

  const label =
    score <= 1 ? 'Very weak' :
    score <= 2 ? 'Weak' :
    score <= 3 ? 'Fair' :
    score <= 4 ? 'Good' :
                 'Strong';

  return (
    <div className="mt-1" style={{ fontSize: '0.78rem' }}>
      {/* Strength bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
        <div style={{ flex: 1, height: 5, borderRadius: 3, background: 'rgba(0,0,0,0.1)', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: colour, transition: 'width 0.3s, background 0.3s', borderRadius: 3 }} />
        </div>
        <span style={{ color: colour, fontWeight: 600, minWidth: 60 }}>{label}</span>
      </div>

      {/* Checklist */}
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, lineHeight: 1.6 }}>
        {PASSWORD_RULES.map(rule => {
          const passing = rule.test(password);
          return (
            <li key={rule.id} style={{ color: passing ? '#198754' : '#6c757d', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <i className={`bi ${passing ? 'bi-check-circle-fill' : 'bi-circle'}`}
                 style={{ fontSize: '0.75rem' }} aria-hidden="true" />
              {rule.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
