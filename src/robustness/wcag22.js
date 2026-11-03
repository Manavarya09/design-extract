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

// First shadow: rgb(...) 0px 0px 0px 3px [inset]
function firstShadow(value) {
  if (!value || value === 'none') return null;
  const color = /rgba?\([^)]+\)/.exec(value);
  const rest = value.replace(/rgba?\([^)]+\)/g, '');
  const nums = (rest.match(/-?[\d.]+px/g) || []).map(parseFloat);
  if (!color || nums.length < 2) return null;
  return { color: parseRgba(color[0]), blur: nums[2] || 0, spread: nums[3] || 0, inset: /inset/.test(rest) };
}

/**
 * Judge one focus stop from sampleFocus(). Returns
 *   { level: 'none' | 'weak' | 'ok', thickness, contrast, source, obscured }.
 * 'none' fails 2.4.7; 'weak' (thinner than 2px or under 3:1) is a 2.4.13 note.
 */
export function evaluateFocusStop(s) {
  const f = s.focused, u = s.unfocused || {};
  const bg = parseRgba(s.adjacentBackground) || { r: 255, g: 255, b: 255, a: 1 };
  let thickness = 0, color = null, source = null;

  const outlineW = parseFloat(f.outlineWidth) || 0;
  const outlineOn = f.outlineStyle && f.outlineStyle !== 'none' && outlineW > 0;
  const outlineSame = u.outlineStyle === f.outlineStyle && u.outlineWidth === f.outlineWidth && u.outlineColor === f.outlineColor;
  if (outlineOn && !outlineSame) {
    // Chromium's default 'auto' ring is drawn about 2px thick.
    thickness = f.outlineStyle === 'auto' ? Math.max(outlineW, 2) : outlineW;
    color = parseRgba(f.outlineColor);
    source = f.outlineStyle === 'auto' ? 'browser default' : 'outline';
  }
  const fs = firstShadow(f.boxShadow);
  if (fs && f.boxShadow !== u.boxShadow) {
    const t = fs.spread > 0 ? fs.spread : fs.blur / 2;
    if (t > thickness) { thickness = t; color = fs.color; source = fs.inset ? 'inset shadow' : 'box-shadow'; }
  }
  if (!source) {
    const bw = parseFloat(f.borderWidth) || 0;
    if (f.borderStyle !== 'none' && bw > 0 && (f.borderColor !== u.borderColor || f.borderWidth !== u.borderWidth)) {
      thickness = bw; color = parseRgba(f.borderColor); source = 'border';
    } else if (f.backgroundColor !== u.backgroundColor) {
      const a = parseRgba(f.backgroundColor), b = parseRgba(u.backgroundColor);
      if (a && b && a.a > 0.5) { thickness = 2; color = a; source = 'background'; }
    } else if (f.textDecorationLine !== u.textDecorationLine && /underline/.test(f.textDecorationLine)) {
      thickness = 1; color = parseRgba(f.color); source = 'underline';
    }
  }
  if (!source || !color || color.a === 0) {
    return { level: 'none', thickness: 0, contrast: 0, source: null, obscured: !!s.obscured };
  }
  const ratio = Math.round(_contrast(toHex(color), toHex(bg)) * 100) / 100;
  const level = thickness >= 2 && ratio >= 3 ? 'ok' : 'weak';
  return { level, thickness: Math.round(thickness * 10) / 10, contrast: ratio, source, obscured: !!s.obscured };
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
      issues.push({ rule: '2.4.11', type: 'focus-obscured', severity: 'error', selector: s.selector, text: s.text, detail: 'something sits on top of it while it has focus', key: `focus-obscured:${s.selector}` });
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
  let pairs = 0, passing = 0;
  for (const g of contrast?.groups || []) {
    pairs++;
    const need = g.large ? 3 : 4.5;
    const ratio = Math.round(_contrast(g.fg, g.bg) * 100) / 100;
    if (ratio >= need) { passing += g.count; continue; }
    failures.push({
      rule: '1.4.3', type: 'contrast', severity: ratio < 3 && !g.large ? 'error' : 'warn',
      selector: g.selector, text: g.text, foreground: g.fg, background: g.bg, ratio, needed: need, count: g.count,
      detail: `${g.fg} on ${g.bg} is ${ratio}:1, needs ${need}:1 (${g.count} ${g.count === 1 ? 'element' : 'elements'})`,
      key: `contrast:${g.fg}|${g.bg}|${g.large ? 'L' : 'N'}`,
    });
  }
  failures.sort((a, b) => b.count - a.count);
  return {
    pairs, measured: contrast?.measured || 0, uncertain: contrast?.uncertain || 0,
    failed: failures.reduce((n, f) => n + f.count, 0), passing,
    failures: failures.slice(0, 25),
    pass: failures.length === 0,
  };
}
