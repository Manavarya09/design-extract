// Turn captures into the timeline the history page draws. Pure.
//
// An entry is the small summary of one capture (about 1 KB): enough to draw a
// palette strip, name the typefaces, and run rebrand detection without
// loading the 15 KB snapshot behind it.

import { diffSnapshots, summarizeDiff } from '../../../src/snapshot/index.js';
import { captureQuality, detectRebrand } from './rebrand.js';
import { deltaE } from '../../../src/snapshot/index.js';

const HEX = /^#[0-9a-f]{6}$/i;
const STRIP = 8;

export function compactView(snapshot, { logo = null } = {}) {
  const roles = snapshot?.roles || {};
  const keep = {};
  for (const k of ['primary', 'secondary', 'accent', 'text', 'background', 'surface']) if (HEX.test(roles[k] || '')) keep[k] = roles[k].toLowerCase();
  if (roles.fontHeading) keep.fontHeading = roles.fontHeading;
  if (roles.fontBody) keep.fontBody = roles.fontBody;
  return {
    roles: keep,
    colors: (snapshot?.colors || []).filter((c) => HEX.test(c.hex || '')).slice(0, 10).map((c) => ({ hex: c.hex.toLowerCase(), share: c.share })),
    fonts: (snapshot?.fonts || []).slice(0, 4).map((f) => ({ family: f.family, share: f.share })),
    logo,
  };
}

// The colours worth a strip: the roles first (brand, accent, text, background),
// then the biggest palette colours, skipping near-duplicates.
export function paletteStrip(view, n = STRIP) {
  const out = [];
  const add = (hex, role) => {
    if (!HEX.test(hex || '')) return;
    if (out.some((c) => deltaE(c.hex, hex) < 6)) return;
    out.push({ hex: hex.toLowerCase(), role: role || null });
  };
  for (const role of ['primary', 'secondary', 'accent', 'background', 'surface', 'text']) add(view.roles?.[role], role);
  for (const c of view.colors || []) add(c.hex);
  return out.slice(0, n);
}

export function typeNames(view) {
  const out = [];
  const add = (family, role) => { if (family && !out.some((f) => f.family === family)) out.push({ family, role }); };
  add(view.roles?.fontHeading, 'Heading');
  add(view.roles?.fontBody, 'Body');
  for (const f of view.fonts || []) add(f.family, null);
  return out.slice(0, 4);
}

// The entry for a capture that was read.
export function captureEntry(pick, snapshot, { snapshotId, logo = null, servedTs = null, hasShot = false } = {}) {
  const view = compactView(snapshot, { logo });
  return {
    ts: pick.ts,
    served: servedTs && servedTs !== pick.ts ? servedTs : undefined,
    date: pick.date,
    original: pick.original,
    status: 'ok',
    snapshot_id: snapshotId,
    has_shot: !!hasShot,
    quality: captureQuality(view),
    ...view,
    strip: paletteStrip(view),
    type: typeNames(view),
    scores: { overall: snapshot?.scores?.overall ?? null, a11y: snapshot?.scores?.a11y ?? null },
    diff: null,
    rebrand: null,
  };
}

export function failedEntry(pick, reason) {
  return { ts: pick.ts, date: pick.date, original: pick.original, status: 'failed', error: String(reason || 'could not be read').slice(0, 200) };
}

// Fill in `diff` and `rebrand` on each read entry against the read entry before
// it. `snapshots` maps entry.ts -> snapshot. Returns { timeline, rebrands }.
export function finalizeTimeline(entries, snapshots) {
  const timeline = entries.map((e) => ({ ...e }));
  const rebrands = [];
  let prev = null;
  for (const e of timeline) {
    if (e.status !== 'ok') continue;
    if (prev) {
      const a = snapshots[prev.ts], b = snapshots[e.ts];
      if (a && b && prev.quality !== 'partial' && e.quality !== 'partial') {
        const d = diffSnapshots(a, b);
        e.diff = { score: d.score, severity: d.severity, counts: d.counts, lines: summarizeDiff(d).slice(0, 4), from: prev.ts };
      }
      const r = detectRebrand(prev, e);
      if (r) {
        e.rebrand = r;
        rebrands.push({ ts: e.ts, date: e.date, from: prev.ts, ...r });
      }
    }
    prev = e;
  }
  return { timeline, rebrands };
}

export function summarize(timeline, rebrands) {
  const ok = timeline.filter((e) => e.status === 'ok');
  if (!ok.length) return { captures: 0, failed: timeline.length };
  const first = ok[0], last = ok[ok.length - 1];
  const scores = ok.map((e) => e.diff?.score).filter((n) => n != null);
  const busiest = ok.filter((e) => e.diff).sort((a, b) => b.diff.score - a.diff.score)[0] || null;
  const families = new Set(ok.flatMap((e) => (e.type || []).map((f) => f.family)));
  return {
    captures: ok.length,
    failed: timeline.length - ok.length,
    first: first.date,
    last: last.date,
    years: Number(((new Date(last.date) - new Date(first.date)) / (365.25 * 864e5)).toFixed(1)),
    rebrands: rebrands.length,
    typefaces: families.size,
    average_change: scores.length ? Math.round(scores.reduce((n, s) => n + s, 0) / scores.length) : 0,
    biggest_change: busiest ? { ts: busiest.ts, date: busiest.date, score: busiest.diff.score } : null,
  };
}

// What a public share page may show: no user, no project internals.
export function publicJob(job) {
  return {
    id: undefined,
    host: job.host,
    url: job.url,
    status: job.status,
    created_at: job.created_at,
    finished_at: job.finished_at,
    summary: job.summary,
    rebrands: job.rebrands,
    timeline: (job.timeline || []).map(({ snapshot_id, ...rest }) => ({ ...rest, snapshot_id: undefined })),
  };
}
