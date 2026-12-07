// What the history page draws, worked out as plain data so it can be tested:
// year markers, the palette ribbons, the type lanes, the compare picker.
// No React, no DOM, no network. Imports only pure colour maths.

import { matchColors } from '../../../src/snapshot/color.js';

const HEX = /^#[0-9a-f]{6}$/i;
const DAY = 864e5;

export const dateMs = (date) => new Date(`${date}T00:00:00Z`).getTime();

// "camphor" -> "Camphor", "sohne-var" -> "Sohne Var", "helveticaneue" stays as it is.
export function prettyFont(name) {
  return String(name || '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .trim();
}

export function formatDay(date) {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatMonth(date) {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export const readEntries = (timeline) => (timeline || []).filter((e) => e.status === 'ok');

// Where each read capture sits on a true time rail, 0 to 1, and a tick per year.
export function timeRail(entries) {
  const list = readEntries(entries);
  if (!list.length) return { points: [], years: [] };
  const first = dateMs(list[0].date), last = dateMs(list[list.length - 1].date);
  const span = Math.max(last - first, DAY);
  const at = (ms) => (ms - first) / span;
  const points = list.map((e) => ({ ts: e.ts, x: list.length === 1 ? 0.5 : at(dateMs(e.date)), rebrand: !!e.rebrand }));
  const y0 = new Date(first).getUTCFullYear(), y1 = new Date(last).getUTCFullYear();
  const years = [];
  const step = y1 - y0 > 14 ? 5 : y1 - y0 > 7 ? 2 : 1;
  for (let y = y0; y <= y1; y++) {
    if ((y - y0) % step && y !== y1) continue;
    const x = at(Date.UTC(y, 0, 1));
    years.push({ year: y, x: Math.min(1, Math.max(0, x)) });
  }
  return { points, years };
}

// The card that opens each year gets a year marker.
export function yearMarkers(entries) {
  const seen = new Set();
  const out = {};
  for (const e of readEntries(entries)) {
    const y = e.date.slice(0, 4);
    if (!seen.has(y)) { seen.add(y); out[e.ts] = y; }
  }
  return out;
}

// ---- the palette ribbons -----------------------------------------------------

// Height of a colour's block: square-rooted so a 2% accent is still visible
// next to a 60% background.
const weight = (c) => Math.sqrt(Math.max(c.share || 0, 0)) + 0.06;

function columnColors(entry, max) {
  const list = [];
  for (const c of entry.colors || []) {
    if (!HEX.test(c.hex || '')) continue;
    if (list.some((x) => x.hex === c.hex)) continue;
    list.push({ hex: c.hex.toLowerCase(), share: c.share || 0 });
  }
  // Brand roles that the palette list dropped still belong in the picture.
  for (const role of ['primary', 'accent']) {
    const hex = entry.roles?.[role];
    if (HEX.test(hex || '') && !list.some((x) => x.hex === hex.toLowerCase())) list.push({ hex: hex.toLowerCase(), share: 0.02 });
  }
  return list.sort((a, b) => b.share - a.share).slice(0, max);
}

/**
 * Lay the palettes out as columns of blocks with ribbons between neighbours.
 *   width, height   the drawing area; columns are spread evenly across it
 *   blockWidth      width of each column's blocks
 * Returns { columns: [{ ts, x, date, blocks: [{ hex, y, h }] }], links: [{ d, hex, opacity, from, to }] }.
 * A ribbon joins a colour to the closest colour (within dE 10) in the next
 * column, each colour used once, so a brand colour that drifts reads as one ribbon.
 */
export function paletteFlow(entries, { width = 900, height = 260, blockWidth = 18, maxColors = 8, gap = 3 } = {}) {
  const list = readEntries(entries);
  if (!list.length) return { columns: [], links: [] };
  const n = list.length;
  const usable = Math.max(width - blockWidth, 1);
  const columns = list.map((e, i) => {
    const colors = columnColors(e, maxColors);
    const totalW = colors.reduce((s, c) => s + weight(c), 0) || 1;
    const room = height - gap * Math.max(colors.length - 1, 0);
    let y = 0;
    const blocks = colors.map((c) => {
      const h = Math.max(4, (weight(c) / totalW) * room);
      const b = { hex: c.hex, y, h };
      y += h + gap;
      return b;
    });
    // Centre a short column vertically.
    const used = y - gap;
    const shift = Math.max(0, (height - used) / 2);
    for (const b of blocks) b.y += shift;
    return { ts: e.ts, date: e.date, rebrand: !!e.rebrand, x: n === 1 ? usable / 2 : (i / (n - 1)) * usable, blocks };
  });

  const links = [];
  for (let i = 0; i < columns.length - 1; i++) {
    const a = columns[i], b = columns[i + 1];
    const { matches } = matchColors(a.blocks, b.blocks, { maxDe: 10, get: (blk) => blk.hex });
    for (const m of matches) {
      const x0 = a.x + blockWidth, x1 = b.x;
      const mid = (x0 + x1) / 2;
      const y0t = m.a.y, y0b = m.a.y + m.a.h, y1t = m.b.y, y1b = m.b.y + m.b.h;
      const d = `M${x0},${y0t} C${mid},${y0t} ${mid},${y1t} ${x1},${y1t} L${x1},${y1b} C${mid},${y1b} ${mid},${y0b} ${x0},${y0b} Z`;
      links.push({ d, hex: m.b.hex, from: a.ts, to: b.ts, opacity: m.deltaE < 3 ? 0.55 : 0.38 });
    }
  }
  return { columns, links };
}

// ---- the type lanes ----------------------------------------------------------

/**
 * One lane per typeface, in order of first appearance. A lane's bar runs
 * through every capture that used the face; `role` says whether it was the
 * heading face, the body face or a supporting one at that capture.
 * Returns { lanes: [{ family, label, first, last, cells: [{ ts, share, role }] }], captures: [{ ts, date, x }] }
 * x is a 0 to 1 position by capture order.
 */
export function typeLanes(entries) {
  const list = readEntries(entries);
  const n = list.length;
  const lanes = new Map();
  list.forEach((e, i) => {
    const heading = String(e.roles?.fontHeading || '').toLowerCase();
    const body = String(e.roles?.fontBody || '').toLowerCase();
    for (const f of e.fonts || []) {
      const key = String(f.family || '').toLowerCase();
      if (!key) continue;
      if (!lanes.has(key)) lanes.set(key, { family: key, label: prettyFont(f.family), first: i, last: i, cells: [] });
      const lane = lanes.get(key);
      lane.last = i;
      lane.cells.push({ ts: e.ts, i, share: f.share ?? 0, role: key === heading ? 'heading' : key === body ? 'body' : 'support' });
    }
  });
  return {
    lanes: [...lanes.values()],
    captures: list.map((e, i) => ({ ts: e.ts, date: e.date, x: n === 1 ? 0.5 : i / (n - 1), rebrand: !!e.rebrand })),
  };
}

// ---- the compare picker --------------------------------------------------------

// Click any two points: the first click is A, the second B (earlier one first),
// a third starts again. Clicking a picked point un-picks it.
export function pickCapture(selection, ts) {
  const sel = selection.filter(Boolean);
  if (sel.includes(ts)) return sel.filter((t) => t !== ts);
  if (sel.length >= 2) return [ts];
  return [...sel, ts].sort();
}

// The bar chart in the hero: change between each capture and the one before.
export function changeBars(entries) {
  const list = readEntries(entries);
  return list.map((e) => ({ ts: e.ts, date: e.date, score: e.diff?.score ?? null, rebrand: !!e.rebrand }));
}

export function eta(remaining, secondsEach = 25) {
  const s = remaining * secondsEach;
  if (s < 60) return 'under a minute';
  return `about ${Math.ceil(s / 60)} minute${Math.ceil(s / 60) === 1 ? '' : 's'}`;
}
