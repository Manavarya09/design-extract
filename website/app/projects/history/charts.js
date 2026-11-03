// The history page's drawings, all inline SVG built from lib/timemachine/view.js.
// Colours come from the site tokens so they follow the theme; the palette
// ribbons use each capture's own colours, since those are the data.

import { formatMonth, paletteFlow, prettyFont, timeRail, typeLanes } from '../../../lib/timemachine/view.js';

const ROLE_FILL = { heading: 'var(--purple-btn)', body: 'var(--navy)', support: 'var(--purple-soft)' };
const short = (s, n = 20) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

// ---- palette over time -------------------------------------------------------

export function PaletteRibbons({ entries, onPick }) {
  const W = 960, H = 250, TOP = 34, BOTTOM = 40, BW = 22;
  const flow = paletteFlow(entries, { width: W, height: H, blockWidth: BW });
  if (!flow.columns.length) return null;
  const years = flow.columns.map((c) => c.date.slice(0, 4)).join(', ');
  return (
    <svg className="tm-svg" viewBox={`0 0 ${W + 48} ${H + TOP + BOTTOM}`} role="img" aria-labelledby="tm-pal-t tm-pal-d" preserveAspectRatio="xMidYMid meet">
      <title id="tm-pal-t">Palette over time</title>
      <desc id="tm-pal-d">{`Each column is one capture (${years}). Blocks are its colours, taller for colours the page uses more. A ribbon joins a colour to its closest match in the next capture.`}</desc>
      <g transform={`translate(24 ${TOP})`}>
        {flow.columns.filter((c) => c.rebrand).map((c) => (
          <line key={`rb-${c.ts}`} x1={c.x + BW / 2} x2={c.x + BW / 2} y1={-22} y2={H + 4} className="tm-rebrand-line" />
        ))}
        {flow.links.map((l) => (
          <path key={`${l.from}-${l.to}-${l.hex}`} d={l.d} fill={l.hex} opacity={l.opacity} />
        ))}
        {flow.columns.map((c) => (
          <g key={c.ts}>
            {c.blocks.map((b) => (
              <rect key={b.hex} x={c.x} y={b.y} width={BW} height={b.h} rx="6" fill={b.hex} className="tm-block">
                <title>{`${b.hex}, ${formatMonth(c.date)}`}</title>
              </rect>
            ))}
            <text x={c.x + BW / 2} y={H + 26} textAnchor="middle" className="tm-axis">{c.date.slice(0, 4)}</text>
            {c.rebrand && (
              <g transform={`translate(${c.x + BW / 2} -22)`}>
                <rect x="-31" y="-12" width="62" height="22" rx="11" className="tm-badge-bg" />
                <text y="3" textAnchor="middle" className="tm-badge-text">Rebrand</text>
              </g>
            )}
            {onPick && (
              <rect x={c.x - 8} y={-4} width={BW + 16} height={H + 8} fill="transparent" tabIndex={-1} onClick={() => onPick(c.ts)} style={{ cursor: 'pointer' }} />
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}

// ---- type over time ------------------------------------------------------------

export function TypeLanes({ entries }) {
  const { lanes, captures } = typeLanes(entries);
  if (!lanes.length || !captures.length) return null;
  const LABEL = 168, W = 960, LANE = 44, TOP = 38, BOTTOM = 36;
  // Room on the right for half a "Rebrand" badge (62 wide) on the last capture.
  const plot = W - LABEL - 14 - 34;
  const x = (frac) => LABEL + 14 + frac * plot;
  const H = TOP + lanes.length * LANE + BOTTOM;
  const n = captures.length;
  const at = (i) => x(n === 1 ? 0.5 : i / (n - 1));
  const thick = (share) => 10 + 20 * Math.min(1, share);

  return (
    <svg className="tm-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="tm-type-t tm-type-d" preserveAspectRatio="xMidYMid meet">
      <title id="tm-type-t">Type over time</title>
      <desc id="tm-type-d">{`One row per typeface: ${lanes.map((l) => l.label).join(', ')}. The band is thickest where the page uses the face most. Purple is the heading face, navy the body face.`}</desc>
      {captures.filter((c) => c.rebrand).map((c) => (
        <g key={`rb-${c.ts}`}>
          <line x1={x(c.x)} x2={x(c.x)} y1={TOP - 14} y2={H - BOTTOM + 6} className="tm-rebrand-line" />
          <g transform={`translate(${x(c.x)} ${TOP - 20})`}>
            <rect x="-31" y="-11" width="62" height="22" rx="11" className="tm-badge-bg" />
            <text y="4" textAnchor="middle" className="tm-badge-text">Rebrand</text>
          </g>
        </g>
      ))}
      {lanes.map((lane, li) => {
        const cy = TOP + li * LANE + LANE / 2;
        return (
          <g key={lane.family}>
            <line x1={LABEL} x2={W - 14} y1={cy} y2={cy} className="tm-lane-guide" />
            <text x={LABEL - 14} y={cy + 5} textAnchor="end" className="tm-lane-label">{short(lane.label)}</text>
            {lane.cells.map((c, k) => {
              const next = lane.cells[k + 1];
              const x0 = at(c.i), h0 = thick(c.share) / 2;
              return (
                <g key={c.ts}>
                  {next && next.i === c.i + 1 && (
                    <path
                      d={`M${x0},${cy - h0} C${(x0 + at(next.i)) / 2},${cy - h0} ${(x0 + at(next.i)) / 2},${cy - thick(next.share) / 2} ${at(next.i)},${cy - thick(next.share) / 2} L${at(next.i)},${cy + thick(next.share) / 2} C${(x0 + at(next.i)) / 2},${cy + thick(next.share) / 2} ${(x0 + at(next.i)) / 2},${cy + h0} ${x0},${cy + h0} Z`}
                      fill={ROLE_FILL[c.role]} opacity="0.32"
                    />
                  )}
                  <rect x={x0 - 9} y={cy - h0} width="18" height={h0 * 2} rx="7" fill={ROLE_FILL[c.role]}>
                    <title>{`${prettyFont(lane.label)}, ${c.role === 'support' ? 'supporting face' : `${c.role} face`}, ${Math.round(c.share * 100)}% of text, ${formatMonth(captures[c.i].date)}`}</title>
                  </rect>
                </g>
              );
            })}
          </g>
        );
      })}
      {captures.map((c) => (
        <text key={c.ts} x={x(c.x)} y={H - 12} textAnchor="middle" className="tm-axis">{c.date.slice(0, 4)}</text>
      ))}
    </svg>
  );
}

// ---- the time rail above the cards ----------------------------------------------

export function TimeRail({ entries, selected = [], onPick }) {
  const { points, years } = timeRail(entries);
  if (points.length < 2) return null;
  const W = 960, PAD = 22, y = 30;
  const x = (f) => PAD + f * (W - PAD * 2);
  return (
    <svg className="tm-rail" viewBox={`0 0 ${W} 58`} aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <line x1={PAD} x2={W - PAD} y1={y} y2={y} className="tm-rail-line" />
      {years.map((t) => (
        <g key={t.year}>
          <line x1={x(t.x)} x2={x(t.x)} y1={y - 5} y2={y + 5} className="tm-rail-tick" />
          <text x={x(t.x)} y={y + 24} textAnchor="middle" className="tm-axis">{t.year}</text>
        </g>
      ))}
      {points.map((p) => (
        <g key={p.ts} onClick={() => onPick?.(p.ts)} style={{ cursor: onPick ? 'pointer' : 'default' }}>
          {p.rebrand && <circle cx={x(p.x)} cy={y} r="11" className="tm-rail-halo" />}
          <circle cx={x(p.x)} cy={y} r={selected.includes(p.ts) ? 7.5 : 5.5} className={selected.includes(p.ts) ? 'tm-rail-dot is-picked' : 'tm-rail-dot'} />
        </g>
      ))}
    </svg>
  );
}
