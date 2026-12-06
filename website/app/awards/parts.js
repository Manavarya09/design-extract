// Small pieces shared by the awards pages.

import { CRAFTS } from '../../lib/awards/crafts.js';

export const short = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function Palette({ colors, className = '' }) {
  return (
    <span className={`aw-palette ${className}`} aria-hidden="true">
      {colors.map((c) => <i key={c} style={{ background: c }} />)}
    </span>
  );
}

export function Ribbon({ children, note, tone = 'lime' }) {
  return <span className={`aw-ribbon tone-${tone}`}>{children}{note ? <small>{note}</small> : null}</span>;
}

// Six thin bars, one per craft, in the fixed craft order. A craft that was
// not measured is an empty track.
export function CraftBars({ crafts, active }) {
  return (
    <span className="aw-bars" role="img" aria-label={CRAFTS.map((c) => `${c.label} ${crafts[c.id].score ?? 'not measured'}`).join(', ')}>
      {CRAFTS.map((c) => {
        const v = crafts[c.id].score;
        return <i key={c.id} className={active === c.id ? 'is-on' : ''} title={`${c.label}: ${v ?? 'not measured'}`}><b style={{ height: `${v ?? 0}%` }} /></i>;
      })}
    </span>
  );
}

// The awards mark: a ring of 24 ticks with a measured arc. It is the same
// drawing on the pages, the badge and the certificate.
export function Mark({ value = 100, size = 56 }) {
  const ticks = Array.from({ length: 24 }, (_, i) => i);
  const on = Math.round((value / 100) * 24);
  return (
    <svg className="aw-mark" width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      {ticks.map((i) => (
        <line key={i} x1="28" y1="3" x2="28" y2={i < on ? 11 : 8} strokeWidth={i < on ? 2.4 : 1.4} className={i < on ? 'on' : ''} transform={`rotate(${i * 15} 28 28)`} />
      ))}
    </svg>
  );
}

export function AwardsNav({ current }) {
  const links = [['/awards', 'The board'], ['/awards/winners', 'Winners'], ['/awards/method', 'Method'], ['/awards/claim', 'Claim your site']];
  return (
    <nav className="aw-nav" aria-label="Awards">
      {links.map(([href, label]) => <a key={href} href={href} aria-current={current === href ? 'page' : undefined}>{label}</a>)}
    </nav>
  );
}
