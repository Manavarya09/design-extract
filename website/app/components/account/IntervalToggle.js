'use client';

// Monthly / yearly switch for Pro, built from the existing paywall buttons.

import { INTERVALS } from '../../../lib/plan.js';

export default function IntervalToggle({ value, onChange }) {
  return (
    <div className="paywall-actions" role="group" aria-label="Billing period" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 14 }}>
      {Object.entries(INTERVALS).map(([key, opt]) => (
        <button
          key={key}
          type="button"
          className={`paywall-btn${value === key ? '' : ' paywall-btn-quiet'}`}
          aria-pressed={value === key}
          onClick={() => onChange(key)}
        >
          {opt.label}{opt.note ? `, ${opt.note}` : ''}
        </button>
      ))}
    </div>
  );
}
