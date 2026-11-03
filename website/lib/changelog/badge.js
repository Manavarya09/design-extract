// The "last design change" badge: a shields-style SVG in the site's navy and
// lime. Pure, so it can be tested and cached at the edge.

import { esc } from './feeds.js';

const DAY = 86400000;

export function relativeTime(date, now = Date.now()) {
  if (!date) return 'no changes yet';
  const diff = Math.max(0, now - new Date(date).getTime());
  const days = Math.floor(diff / DAY);
  if (days < 1) return 'today';
  if (days === 1) return '1 day ago';
  if (days < 60) return `${days} days ago`;
  const months = Math.floor(days / 30.4);
  if (months < 24) return `${months} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}

// Rough text width for 11px Verdana/DejaVu, enough to size the two halves.
const textWidth = (s) => Math.ceil(String(s).length * 6.3 + 4);

export function changelogBadge({ label = 'design changelog', lastChangeAt, severity } = {}, now = Date.now()) {
  const value = lastChangeAt ? `last change ${relativeTime(lastChangeAt, now)}` : 'no changes yet';
  const lw = textWidth(label) + 14;
  const vw = textWidth(value) + 14;
  const w = lw + vw;
  const accent = severity === 'major' ? '#d4f56b' : '#eafab8';
  const aria = `${label}: ${value}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="22" role="img" aria-label="${esc(aria)}">
  <title>${esc(aria)}</title>
  <clipPath id="r"><rect width="${w}" height="22" rx="11"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${lw}" height="22" fill="#1b1d3a"/>
    <rect x="${lw}" width="${vw}" height="22" fill="${accent}"/>
  </g>
  <g font-family="Verdana,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle">
    <circle cx="11" cy="11" r="3.5" fill="#a66ef0"/>
    <text x="${lw / 2 + 5}" y="15" fill="#ffffff">${esc(label)}</text>
    <text x="${lw + vw / 2}" y="15" fill="#1b1d3a" font-weight="600">${esc(value)}</text>
  </g>
</svg>
`;
}
