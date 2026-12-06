// The badge and the certificate: SVG drawn from a site's live standing.
// Pure: the routes look the site up and pass in what to draw.

import { formatBadge } from '../../../src/formatters/badge.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const short = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const NAVY = '#1b1d3a';
const LIME = '#d4f56b';

// "designlang awards | #3 of 27 · 93.5", or a neutral badge when the site is
// not on the board (not read, refused, hidden or removed).
export function awardsBadge(standing) {
  if (!standing) return formatBadge({ label: 'designlang awards', value: 'not ranked' });
  const { rank, of, tied, value } = standing;
  return formatBadge({ label: 'designlang awards', value: `#${rank}${tied ? ' tied' : ''} of ${of} · ${short(value)}`, color: NAVY });
}

// A 1200x630 certificate. `c` = { name, host, overall, rank, of, tied, kind,
// league, honours[], palette[], readAt, methodVersion }.
export function certificateSvg(c) {
  const band = (c.palette.length ? c.palette : [LIME]).map((hex, i, all) => `<rect x="${(1200 / all.length) * i}" y="0" width="${1200 / all.length + 1}" height="14" fill="${esc(hex)}"/>`).join('');
  const ticks = Array.from({ length: 24 }, (_, i) => {
    const on = i < Math.round((c.overall / 100) * 24);
    return `<line x1="1084" y1="62" x2="1084" y2="${on ? 82 : 75}" stroke="${LIME}" stroke-width="${on ? 5 : 3}" opacity="${on ? 1 : 0.3}" transform="rotate(${i * 15} 1084 120)"/>`;
  }).join('');
  // Verdana bold is about 0.72em a letter; keep the name inside 940px.
  const size = Math.round(Math.min(150, 940 / (Math.max(c.name.length, 4) * 0.72)));
  const honours = c.honours.slice(0, 2);
  let x = 72;
  const ribbons = honours.map((h) => {
    const w = Math.round(h.length * 12.6 + 28);
    const out = `<rect x="${x}" y="452" width="${w}" height="38" fill="${LIME}"/><text x="${x + 14}" y="478" font-size="19" font-weight="700" fill="${NAVY}">${esc(h)}</text>`;
    x += w + 10;
    return out;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${esc(c.name)}: ranked ${c.rank} of ${c.of} in the designlang awards, score ${short(c.overall)}">
  <rect width="1200" height="630" fill="${NAVY}"/>
  ${band}
  <g font-family="Verdana, Geneva, DejaVu Sans, sans-serif" fill="#ffffff">
    <text x="72" y="92" font-size="20" fill="#b9bcd6" letter-spacing="1">DESIGNLANG AWARDS · METHOD ${esc(c.methodVersion)}</text>
    <text x="72" y="300" font-size="${size}" font-weight="700" letter-spacing="-4">${esc(c.name)}</text>
    <text x="72" y="372" font-size="26" fill="#c9cbe0">${esc(c.host)} · ${esc(c.kind)}${c.league ? ` · ${esc(c.league)} league` : ''}</text>
    <text x="72" y="420" font-size="30" font-weight="700">Ranked ${c.rank}${c.tied ? ' (tied)' : ''} of ${c.of} on measured design</text>
    ${ribbons}
    ${ticks}
    <text x="1128" y="520" font-size="124" font-weight="700" text-anchor="end" fill="${LIME}" letter-spacing="-5">${short(c.overall)}</text>
    <text x="1128" y="556" font-size="20" text-anchor="end" fill="#b9bcd6">of 100, overall</text>
    <text x="72" y="584" font-size="19" fill="#b9bcd6">Read on ${esc(c.readAt)} · measured, not voted · designlang.app/awards</text>
  </g>
</svg>`;
}
