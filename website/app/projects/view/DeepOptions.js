'use client';

// The "deep options" checkboxes next to Read again. Each shows what it costs
// before anything is spent; free accounts see them locked with a link to Pro.

import { DEEP_OPTIONS, deepAllowed } from '../../../lib/deep.js';
import { PRO_OPTIONS } from '../../../lib/pro-capture.js';
import './deep.css';

export default function DeepOptions({ deep, onChange, limits, disabled }) {
  const allowed = deepAllowed(limits);
  return (
    <fieldset className="dp-options" disabled={disabled}>
      <legend>Deep options <span className="vt-chip vt-chip-pin">Pro</span></legend>
      <div className="dp-option-grid">
        {[...DEEP_OPTIONS, ...PRO_OPTIONS].map((o) => (
          <label key={o.key} className={`dp-option ${deep[o.key] ? 'is-on' : ''} ${allowed ? '' : 'is-locked'}`}>
            <input
              type="checkbox"
              checked={allowed && !!deep[o.key]}
              disabled={!allowed}
              onChange={(e) => onChange({ ...deep, [o.key]: e.target.checked })}
            />
            <span className="dp-option-body">
              <b>{o.label} <em>+{o.cost} {o.cost === 1 ? 'credit' : 'credits'}</em></b>
              <span>{o.blurb}</span>
            </span>
          </label>
        ))}
      </div>
      {!allowed && <p className="vt-meta">Deep options are part of Pro. <a href="/pricing" style={{ textDecoration: 'underline' }}>See plans</a>.</p>}
    </fieldset>
  );
}
