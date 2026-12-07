// Small pieces shared by the awards pages.

import { CRAFTS, METHOD_VERSION } from '../../lib/awards/crafts.js';

export const short = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function Palette({ colors }) {
  return <span className="aw-palette" aria-hidden="true">{colors.map((c) => <i key={c} style={{ background: c }} />)}</span>;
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

export function AwardsNav({ current, asOf }) {
  const links = [['/awards', 'The board'], ['/awards/winners', 'Winners'], ['/awards/method', 'Method'], ['/awards/claim', 'Claim your site']];
  return (
    <nav className="aw-nav" aria-label="Awards">
      {links.map(([href, label]) => <a key={href} href={href} aria-current={current === href ? 'page' : undefined}>{label}</a>)}
      <span>Method {METHOD_VERSION}{asOf ? `, readings to ${asOf}` : ''}</span>
    </nav>
  );
}
