// Drift: how far the live site and the workspace's repos are from the brand,
// over time. Pure functions over stored rows, so the dashboard and the worker
// share them and the tests need no database.

import { sanitizeSnapshot, fontKey } from '../../../src/check/system.js';
import { deltaE } from '../../../src/check/color.js';

const WEIGHTS = { colors: 0.5, fonts: 0.25, spacing: 0.15, radii: 0.1 };

function nearestHex(palette, hex) {
  let best = null;
  for (const c of palette) {
    const d = deltaE(hex, c.hex);
    if (!best || d < best.d) best = { c, d };
  }
  return best;
}

function onScale(scale, v) {
  return scale.some((e) => Math.abs(e.px - v) <= Math.max(1, v * 0.03));
}

/**
 * siteScore(snapshot, rules) -> { score 0-100, parts, offBrand: [{ kind, value, share, nearest }] }
 * Colours are weighted by how much of the page uses them; a colour counts as
 * on brand within the brand's dE tolerance and not banned.
 */
export function siteScore(snapshot, rules) {
  const s = sanitizeSnapshot(snapshot);
  const tol = rules.tolerance || 10;
  const banned = new Set(rules.banned.map((b) => (b.kind === 'color' ? b.value : fontKey(b.value))));
  const parts = {};
  const offBrand = [];

  if (s.colors.length && rules.palette.length) {
    let total = 0;
    let good = 0;
    for (const c of s.colors) {
      const w = c.share || 0.001;
      total += w;
      const best = nearestHex(rules.palette, c.hex);
      const ok = !banned.has(c.hex) && best && best.d < tol;
      if (ok) good += w;
      else offBrand.push({ kind: 'color', value: c.hex, share: Math.round(w * 1000) / 1000, nearest: best?.c.hex || null, deltaE: best ? Math.round(best.d * 10) / 10 : null });
    }
    parts.colors = total ? good / total : 1;
  }
  if (s.fonts.length && rules.typography.families.length) {
    const allowed = new Set(rules.typography.families.map((f) => fontKey(f.family)));
    let total = 0;
    let good = 0;
    for (const f of s.fonts) {
      const w = f.share || 0.01;
      total += w;
      const k = fontKey(f.family);
      if (allowed.has(k) && !banned.has(k)) good += w;
      else offBrand.push({ kind: 'font', value: f.family, share: Math.round(w * 1000) / 1000, nearest: rules.typography.families[0]?.family || null });
    }
    parts.fonts = total ? good / total : 1;
  }
  const scalePart = (values, scale, kind) => {
    const vs = values.filter((v) => v > 1 && v < 999);
    if (!vs.length || !scale.length) return;
    const off = vs.filter((v) => !onScale(scale, v));
    for (const v of off.slice(0, 5)) offBrand.push({ kind, value: `${v}px`, share: null, nearest: null });
    parts[kind] = 1 - off.length / vs.length;
  };
  scalePart(s.spacing.scale, rules.spacing, 'spacing');
  scalePart(s.radii, rules.radii, 'radii');

  const keys = Object.keys(parts);
  const wsum = keys.reduce((n, k) => n + WEIGHTS[k], 0);
  const score = wsum ? Math.round((100 * keys.reduce((n, k) => n + WEIGHTS[k] * parts[k], 0)) / wsum) : 100;
  offBrand.sort((a, b) => (b.share ?? 0) - (a.share ?? 0));
  return { score, parts, offBrand: offBrand.slice(0, 20) };
}

/** Alert when the score crosses below the threshold, not on every low reading. */
export function shouldAlert({ previous, current, threshold, lastAlertAt = null, now = Date.now(), minGapMs = 24 * 3600 * 1000 }) {
  if (current == null || current >= threshold) return false;
  if (lastAlertAt && now - new Date(lastAlertAt).getTime() < minGapMs) return false;
  return previous == null || previous >= threshold;
}

const day = (t) => new Date(t).toISOString().slice(0, 10);

/** Daily averages for the chart: [{ day, repos, site }] over the last `days`. */
export function scoreSeries({ checks = [], site = [], days = 30, now = Date.now() }) {
  const from = now - days * 86400000;
  const buckets = new Map();
  const add = (t, key, v) => {
    if (v == null || new Date(t).getTime() < from) return;
    const d = day(t);
    const b = buckets.get(d) || { day: d, repos: [], site: [] };
    b[key].push(v);
    buckets.set(d, b);
  };
  for (const c of checks) if (c.kind !== 'fix') add(c.created_at, 'repos', c.score);
  for (const s of site) add(s.created_at, 'site', s.score);
  const avg = (a) => (a.length ? Math.round(a.reduce((n, v) => n + v, 0) / a.length) : null);
  return [...buckets.values()].sort((a, b) => a.day.localeCompare(b.day)).map((b) => ({ day: b.day, repos: avg(b.repos), site: avg(b.site) }));
}

/** The values that keep coming back, across PR checks and the live site. */
export function recurringOffBrand({ checks = [], site = [], limit = 12 }) {
  const by = new Map();
  const bump = (kind, value, where, n = 1, use = null) => {
    const key = `${kind}:${String(value).toLowerCase()}`;
    const e = by.get(key) || { kind, value, count: 0, files: [], pages: [], use };
    e.count += n;
    if (where.file && e.files.length < 6 && !e.files.includes(where.file)) e.files.push(where.file);
    if (where.page && e.pages.length < 4 && !e.pages.includes(where.page)) e.pages.push(where.page);
    if (!e.use && use) e.use = use;
    by.set(key, e);
  };
  for (const c of checks) {
    for (const f of Array.isArray(c.findings) ? c.findings : []) {
      for (const p of f.paths?.length ? f.paths : ['']) bump(f.kind, f.value, { file: p ? `${c.repo}:${p}` : null }, 0, f.use);
      by.get(`${f.kind}:${String(f.value).toLowerCase()}`).count += f.count || 1;
    }
  }
  const latest = site[0];
  if (latest) for (const o of Array.isArray(latest.off_brand) ? latest.off_brand : []) bump(o.kind === 'radii' ? 'radius' : o.kind, o.value, { page: latest.url }, 1, o.nearest);
  return [...by.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}
