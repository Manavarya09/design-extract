// WCAG 2.2 checks the engine can measure from a rendered page. Pure functions
// over what page-checks.js collects, so they are tested without a browser.
//
//   2.5.8   Target Size (Minimum)   24x24 CSS px, or enough spacing
//   2.4.7   Focus Visible           some visible focus indicator
//   2.4.11  Focus Not Obscured      the focused control is not covered
//   2.4.13  Focus Appearance        indicator at least 2px thick, 3:1 against what it sits on
//   1.4.3   Contrast (Minimum)      4.5:1 text, 3:1 large text
//
// 2.4.13 is a Level AAA criterion in WCAG 2.2; it is reported as a warning,
// not a failure. Everything else here is Level AA.

import { _contrast } from '../extractors/a11y-remediation.js';

export const TARGET_MIN = 24;
export const FAINT_RATIO = 1.5;

/** Distance from a point to a rectangle (0 when inside). */
function pointRectDistance(px, py, r) {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
  const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
  return Math.hypot(dx, dy);
}

/**
 * Target size (2.5.8). `targets` are { selector, text, x, y, w, h, inline }.
 * A target passes when it is at least 24x24, is an inline link inside a
 * sentence, or is undersized but has room: a 24px circle centred on it
 * touches no other target and no other undersized target's circle.
 */
export function evaluateTargetSize(targets, { min = TARGET_MIN } = {}) {
  const list = (targets || []).filter((t) => t && t.w > 0 && t.h > 0);
  const small = list.filter((t) => (t.w < min || t.h < min) && !t.inline);
  const failures = [];
  const radius = min / 2;
  for (const t of small) {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    let crowded = null;
    for (const o of list) {
      if (o === t) continue;
      const oSmall = (o.w < min || o.h < min) && !o.inline;
      if (oSmall) {
        const ocx = o.x + o.w / 2, ocy = o.y + o.h / 2;
        if (Math.hypot(cx - ocx, cy - ocy) < min) { crowded = o; break; }
      } else if (pointRectDistance(cx, cy, o) < radius) { crowded = o; break; }
    }
    if (crowded) {
      failures.push({
        rule: '2.5.8', type: 'target-size', severity: 'error', selector: t.selector, text: t.text,
        box: { x: Math.round(t.x), y: Math.round(t.y), w: Math.round(t.w), h: Math.round(t.h) },
        width: Math.round(t.w), height: Math.round(t.h), near: crowded.selector,
        detail: `${Math.round(t.w)}x${Math.round(t.h)}px, and a 24px circle on it reaches ${crowded.selector}`,
        key: `target-size:${t.selector}`,
      });
    }
  }
  return {
    checked: list.length,
    undersized: small.length,
    spaced: small.length - failures.length,
    failures: failures.slice(0, 25),
    failed: failures.length,
    pass: failures.length === 0,
  };
}

// ---- focus ---------------------------------------------------------------

function parseRgba(s) {
  const m = /rgba?\(([^)]+)\)/.exec(s || '');
  if (!m) return null;
  const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (p.length < 3 || p.some(Number.isNaN)) return null;
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
}
const toHex = (c) => `#${[c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

// Every shadow in a box-shadow list: rgb(...) 0px 0px 0px 3px [inset], ...
function shadows(value) {
  if (!value || value === 'none') return [];
  const out = [];
  for (const part of value.split(/,(?![^(]*\))/)) {
    const color = /rgba?\([^)]+\)/.exec(part);
    const rest = part.replace(/rgba?\([^)]+\)/g, '');
    const nums = (rest.match(/-?[\d.]+px/g) || []).map(parseFloat);
    if (!color || nums.length < 2) continue;
    out.push({ color: parseRgba(color[0]), x: nums[0] || 0, y: nums[1] || 0, blur: nums[2] || 0, spread: nums[3] || 0, inset: /inset/.test(rest) });
  }
  return out;
}

// How thick a shadow paints beside the box: the spread, or the offset of a
// hard-edged offset shadow (gov.uk draws its focus bar as 0 4px #0b0c0c), or
// half the blur.
function shadowThickness(sh) {
  if (sh.spread > 0) return sh.spread + Math.max(Math.abs(sh.x), Math.abs(sh.y));
  if (sh.blur <= 1) return Math.max(Math.abs(sh.x), Math.abs(sh.y));
  return sh.blur / 2;
}

const visibleColor = (c) => !!c && c.a > 0.1;

/**
 * The indicators one element shows when focused, compared with its unfocused
 * styles: [{ source, thickness, color }]. A transparent outline (kept so
 * Windows high contrast still draws a ring) is not an indicator by itself.
 */
function indicatorsOf(f, u, { self }) {
  const out = [];
  u = u || {};
  const outlineW = parseFloat(f.outlineWidth) || 0;
  const outlineOn = f.outlineStyle && f.outlineStyle !== 'none' && outlineW > 0;
  const outlineSame = u.outlineStyle === f.outlineStyle && u.outlineWidth === f.outlineWidth && u.outlineColor === f.outlineColor;
  if (outlineOn && !outlineSame) {
    // Chromium's default 'auto' ring is drawn about 2px thick.
    const color = parseRgba(f.outlineColor);
    if (f.outlineStyle === 'auto') out.push({ source: 'browser default', thickness: Math.max(outlineW, 2), color: visibleColor(color) ? color : { r: 16, g: 16, b: 16, a: 1 } });
    else if (visibleColor(color)) out.push({ source: 'outline', thickness: outlineW, color });
  }
  if (f.boxShadow !== u.boxShadow) {
    for (const sh of shadows(f.boxShadow)) {
      const t = shadowThickness(sh);
      if (t > 0 && visibleColor(sh.color)) out.push({ source: sh.inset ? 'inset shadow' : 'box-shadow', thickness: t, color: sh.color });
    }
  }
  const bw = parseFloat(f.borderWidth) || 0;
  if (f.borderStyle !== 'none' && bw > 0 && (f.borderColor !== u.borderColor || f.borderWidth !== u.borderWidth)) {
    const c = parseRgba(f.borderColor);
    if (visibleColor(c)) out.push({ source: 'border', thickness: bw, color: c });
  }
  if (f.backgroundColor !== u.backgroundColor) {
    const a = parseRgba(f.backgroundColor), b = parseRgba(u.backgroundColor);
    if (a && b && a.a > 0.5) out.push({ source: 'background', thickness: 2, color: a });
  }
  if (self && f.textDecorationLine !== u.textDecorationLine && /underline/.test(f.textDecorationLine || '')) {
    out.push({ source: 'underline', thickness: 1, color: parseRgba(f.color) });
  }
  return out;
}

/**
 * Judge one focus stop from sampleFocus(). Returns
 *   { level: 'none' | 'weak' | 'ok', thickness, contrast, source, obscured }.
 * 'none' fails 2.4.7; 'weak' (thinner than 2px or under 3:1) is a 2.4.13 note.
 * Indicators on the element and on its nearest ancestors (:focus-within)
 * count; the strongest is reported.
 */
export function evaluateFocusStop(s) {
  const bg = parseRgba(s.adjacentBackground) || { r: 255, g: 255, b: 255, a: 1 };
  const found = indicatorsOf(s.focused || {}, s.unfocused, { self: true });
  for (const a of s.ancestors || []) {
    for (const ind of indicatorsOf(a.focused || {}, a.unfocused, { self: false })) found.push({ ...ind, source: `${ind.source} on a wrapper` });
  }
  for (const d of s.descendants || []) {
    for (const ind of indicatorsOf(d.focused || {}, d.unfocused, { self: false })) found.push({ ...ind, source: `${ind.source} on its content` });
  }
  // A skip link that is hidden until it takes focus: appearing is the change.
  if (s.appears) found.push({ source: 'appears on focus', thickness: 2, color: parseRgba(s.focused?.color) || { r: 0, g: 0, b: 0, a: 1 }, appears: true });
  const valid = found.filter((x) => x.color);
  if (!valid.length) return { level: 'none', thickness: 0, contrast: 0, source: null, obscured: !!s.obscured, ...(s.obscuredBy && { obscuredBy: s.obscuredBy }) };
  const judged = valid.map((ind) => ({ ...ind, contrast: ind.appears ? 21 : Math.round(_contrast(toHex(ind.color), toHex(bg)) * 100) / 100 }));
  const rank = (j) => (j.thickness >= 2 && j.contrast >= 3 ? 1000 : 0) + Math.min(j.contrast, 21) * 10 + j.thickness;
  const best = judged.sort((a, b) => rank(b) - rank(a))[0];
  const level = best.thickness >= 2 && best.contrast >= 3 ? 'ok' : 'weak';
  return { level, thickness: Math.round(best.thickness * 10) / 10, contrast: best.contrast, source: best.source, obscured: !!s.obscured, ...(s.obscuredBy && { obscuredBy: s.obscuredBy }) };
}

/** Roll a list of focus stops up into issues and counts. */
export function evaluateFocus(stops) {
  const issues = [];
  let none = 0, weak = 0, obscured = 0;
  const judged = [];
  for (const s of stops || []) {
    if (!s) continue;
    const j = evaluateFocusStop(s);
    judged.push({ selector: s.selector, ...j });
    if (j.level === 'none') {
      none++;
      issues.push({ rule: '2.4.7', type: 'focus-none', severity: 'error', selector: s.selector, text: s.text, detail: 'no visible change when it takes keyboard focus', key: `focus-none:${s.selector}` });
    } else if (j.level === 'weak') {
      weak++;
      issues.push({
        rule: '2.4.13', type: 'focus-weak', severity: 'warn', selector: s.selector, text: s.text,
        detail: `${j.source} indicator is ${j.thickness}px thick at ${j.contrast}:1; 2.4.13 asks for 2px and 3:1`, key: `focus-weak:${s.selector}`,
      });
    }
    if (j.obscured) {
      obscured++;
      issues.push({ rule: '2.4.11', type: 'focus-obscured', severity: 'error', selector: s.selector, text: s.text, detail: `${j.obscuredBy ? `${j.obscuredBy}, pinned to the window,` : 'something pinned to the window'} covers it while it has focus`, key: `focus-obscured:${s.selector}` });
    }
  }
  return {
    stops: judged.length, none, weak, obscured,
    issues: issues.slice(0, 25),
    pass: none === 0 && obscured === 0,
  };
}

// ---- contrast --------------------------------------------------------------

/** Failing pairs from inspectPage's contrast groups. */
export function evaluateContrast(contrast) {
  const failures = [];
  const faint = [];
  let pairs = 0, passing = 0;
  for (const g of contrast?.groups || []) {
    pairs++;
    const need = g.large ? 3 : 4.5;
    const ratio = Math.round(_contrast(g.fg, g.bg) * 100) / 100;
    if (ratio >= need) { passing += g.count; continue; }
    // Below 1.5:1 the text is all but invisible. On real pages that is a faded
    // decoration (a product mock-up behind a gradient, ghost text mid-fade) or a
    // backdrop the engine cannot see, not text meant to be read; it is listed
    // apart and never counted as a failure.
    if (ratio < FAINT_RATIO) {
      faint.push({ selector: g.selector, text: g.text, foreground: g.fg, background: g.bg, ratio, count: g.count });
      continue;
    }
    failures.push({
      rule: '1.4.3', type: 'contrast', severity: ratio < 3 && !g.large ? 'error' : 'warn',
      selector: g.selector, text: g.text, foreground: g.fg, background: g.bg, ratio, needed: need, count: g.count,
      ...(g.box && { box: g.box }),
      detail: `${g.fg} on ${g.bg} is ${ratio}:1, needs ${need}:1 (${g.count} ${g.count === 1 ? 'element' : 'elements'})`,
      key: `contrast:${g.fg}|${g.bg}|${g.large ? 'L' : 'N'}`,
    });
  }
  failures.sort((a, b) => b.count - a.count);
  return {
    pairs, measured: contrast?.measured || 0, uncertain: contrast?.uncertain || 0,
    failed: failures.reduce((n, f) => n + f.count, 0), passing,
    failures: failures.slice(0, 25),
    faint: faint.sort((a, b) => b.count - a.count).slice(0, 10),
    pass: failures.length === 0,
  };
}
