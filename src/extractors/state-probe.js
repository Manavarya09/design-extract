// Control state probe: real hover and keyboard-focus styles for a handful of
// representative controls, without the full --deep-interact pass.
//
// Dembrandt reads hover/focus "from real interaction on a sample of elements".
// Same idea here, kept cheap: transitions are switched off for the probe so a
// hover reads its final value immediately (no waiting on easing), at most
// MAX_CONTROLS controls are visited, and the whole probe has a hard deadline.
// Pure summarisation (`summarizeStates`) is separate so it is unit-testable.

import { parseColor, rgbToHex, rgbToHsl } from '../utils.js';

const MAX_CONTROLS = 8;
const DEADLINE_MS = 3000;
const PROBE_ATTR = 'data-dl-probe';

const READ = () => {
  const el = document.querySelector('[data-dl-probe-active]');
  if (!el) return null;
  const cs = getComputedStyle(el);
  return {
    color: cs.color,
    backgroundColor: cs.backgroundColor,
    borderColor: cs.borderTopColor,
    borderWidth: cs.borderTopWidth,
    boxShadow: cs.boxShadow,
    outlineStyle: cs.outlineStyle,
    outlineWidth: cs.outlineWidth,
    outlineColor: cs.outlineColor,
    outlineOffset: cs.outlineOffset,
    textDecorationLine: cs.textDecorationLine,
    transform: cs.transform,
    opacity: cs.opacity,
    cursor: cs.cursor,
  };
};

/** Browser side: tag candidates, then hover/focus each. Returns raw observations. */
export async function probeControlStates(page, { deadlineMs = DEADLINE_MS } = {}) {
  const started = Date.now();
  let candidates = [];
  try {
    candidates = await page.evaluate(({ attr, max }) => {
      const vis = (el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return r.width >= 24 && r.height >= 16 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0;
      };
      const sig = (el) => {
        const cs = getComputedStyle(el);
        return [cs.backgroundColor, cs.color, cs.borderTopColor, cs.borderTopWidth].join('|');
      };
      const picks = [];
      const seen = new Set();
      const take = (el, kind) => {
        if (!el || picks.length >= max) return;
        const key = `${kind}|${sig(el)}`;
        if (seen.has(key)) return;
        seen.add(key);
        el.setAttribute(attr, String(picks.length));
        picks.push({ i: picks.length, kind, label: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40) });
      };
      const buttons = Array.from(document.querySelectorAll('button, a[role="button"], [class*="btn" i], [class*="button" i], input[type="submit"]')).filter(vis);
      // Distinct visual signatures first: they are the button variants.
      for (const b of buttons) take(b, 'button');
      take(Array.from(document.querySelectorAll('main a[href], article a[href], p a[href]')).find(vis), 'link');
      take(Array.from(document.querySelectorAll('nav a[href], header a[href]')).find(vis), 'nav-link');
      take(Array.from(document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea, select')).find(vis), 'input');
      take(Array.from(document.querySelectorAll('[class*="card" i] a, a[class*="card" i]')).find(vis), 'card');
      return picks;
    }, { attr: PROBE_ATTR, max: MAX_CONTROLS });
  } catch { return null; }
  if (!candidates.length) return { controls: [] };

  // Final-value reads: freeze transitions for the duration of the probe.
  const freeze = await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' }).catch(() => null);
  const controls = [];
  for (const c of candidates) {
    if (Date.now() - started > deadlineMs) break;
    const sel = `[${PROBE_ATTR}="${c.i}"]`;
    const mark = (on) => page.evaluate(({ sel, on }) => {
      document.querySelectorAll('[data-dl-probe-active]').forEach((e) => e.removeAttribute('data-dl-probe-active'));
      if (on) document.querySelector(sel)?.setAttribute('data-dl-probe-active', '');
    }, { sel, on }).catch(() => {});
    try {
      await page.mouse.move(0, 0);
      await mark(true);
      const base = await page.evaluate(READ);
      let hover = null;
      try {
        await page.hover(sel, { timeout: 400 });
        hover = await page.evaluate(READ);
      } catch { /* not hoverable (covered, moved) */ }
      await page.mouse.move(0, 0);
      let focus = null;
      try {
        // Keyboard modality first, so :focus-visible rules apply to the focus.
        await page.keyboard.press('Shift');
        await page.focus(sel, { timeout: 400 });
        focus = await page.evaluate(READ);
        await page.evaluate(() => document.activeElement?.blur?.());
      } catch { /* not focusable */ }
      controls.push({ kind: c.kind, label: c.label, base, hover, focus });
    } catch { /* skip this control */ }
  }
  await freeze?.evaluate((e) => e.remove()).catch(() => {});
  await page.evaluate((attr) => {
    document.querySelectorAll(`[${attr}]`).forEach((e) => e.removeAttribute(attr));
    document.querySelectorAll('[data-dl-probe-active]').forEach((e) => e.removeAttribute('data-dl-probe-active'));
  }, PROBE_ATTR).catch(() => {});
  return { controls, ms: Date.now() - started };
}

// ── pure summarisation ───────────────────────────────────────────────

const hexOf = (v) => {
  const p = parseColor(v);
  return p && p.a > 0 ? rgbToHex(p) : null;
};
const lightOf = (v) => {
  const p = parseColor(v);
  return p ? rgbToHsl(p).l : null;
};

function diffState(base, other) {
  if (!base || !other) return null;
  const changed = {};
  for (const k of ['color', 'backgroundColor', 'borderColor', 'boxShadow', 'textDecorationLine', 'transform', 'opacity']) {
    if (base[k] !== other[k]) changed[k] = { from: base[k], to: other[k] };
  }
  return Object.keys(changed).length ? changed : null;
}

function classifyHover(base, hover, changed) {
  const tags = [];
  if (changed.backgroundColor) {
    const a = lightOf(base.backgroundColor), b = lightOf(hover.backgroundColor);
    const baseTransparent = (parseColor(base.backgroundColor)?.a ?? 0) === 0;
    if (baseTransparent) tags.push('fill-in');
    else if (a != null && b != null) tags.push(b < a ? 'darken' : 'lighten');
  }
  if (changed.color) tags.push('text-color');
  if (changed.boxShadow) tags.push(/none/.test(base.boxShadow) ? 'shadow-in' : 'shadow-shift');
  if (changed.transform) tags.push(/matrix\(1, 0, 0, 1, 0, -/.test(hover.transform) ? 'lift' : 'transform');
  if (changed.textDecorationLine) tags.push(/underline/.test(hover.textDecorationLine) ? 'underline-in' : 'underline-out');
  if (changed.opacity) tags.push('opacity');
  if (changed.borderColor) tags.push('border-color');
  return tags;
}

function focusRing(base, focus) {
  if (!focus) return null;
  const hasOutline = focus.outlineStyle && focus.outlineStyle !== 'none' && parseFloat(focus.outlineWidth) > 0;
  const shadowChanged = focus.boxShadow !== base.boxShadow && focus.boxShadow !== 'none';
  if (!hasOutline && !shadowChanged) return null;
  // Chromium's default focus ring is an auto-style outline in
  // -webkit-focus-ring-color; record it as the browser default, not a design choice.
  const isDefault = hasOutline && focus.outlineStyle === 'auto';
  return {
    source: hasOutline ? 'outline' : 'box-shadow',
    default: isDefault,
    ...(hasOutline ? { style: focus.outlineStyle, width: focus.outlineWidth, offset: focus.outlineOffset, color: hexOf(focus.outlineColor) } : {}),
    ...(shadowChanged ? { shadow: focus.boxShadow, color: hexOf(focus.boxShadow.match(/rgba?\([^)]+\)/)?.[0]) } : {}),
  };
}

export function summarizeStates(probe) {
  const controls = (probe?.controls || []).filter((c) => c.base);
  const out = controls.map((c) => {
    const hoverChanged = diffState(c.base, c.hover);
    const focusChanged = diffState(c.base, c.focus);
    return {
      kind: c.kind,
      label: c.label,
      base: { color: hexOf(c.base.color), background: hexOf(c.base.backgroundColor), border: hexOf(c.base.borderColor), cursor: c.base.cursor },
      hover: hoverChanged ? { changes: hoverChanged, patterns: classifyHover(c.base, c.hover, hoverChanged), color: hexOf(c.hover.color), background: hexOf(c.hover.backgroundColor) } : null,
      focus: focusRing(c.base, c.focus),
    };
  });

  const patternCounts = {};
  for (const c of out) for (const p of c.hover?.patterns || []) patternCounts[p] = (patternCounts[p] || 0) + 1;
  const hoverPatterns = Object.entries(patternCounts).sort((a, b) => b[1] - a[1]).map(([pattern, count]) => ({ pattern, count }));

  // The site's own focus ring: the most common non-default ring across controls.
  const rings = new Map();
  for (const c of out) {
    if (!c.focus) continue;
    const key = JSON.stringify([c.focus.source, c.focus.default, c.focus.style, c.focus.width, c.focus.offset, c.focus.color, c.focus.shadow]);
    rings.set(key, { ring: c.focus, n: (rings.get(key)?.n || 0) + 1 });
  }
  const topRing = [...rings.values()].sort((a, b) => b.n - a.n)[0];
  const controlsWithoutFocus = out.filter((c) => !c.focus).length;

  return {
    sampled: out.length,
    controls: out,
    hoverPatterns,
    focusRing: topRing ? { ...topRing.ring, controls: topRing.n } : null,
    // A control with no visible focus style is an accessibility finding.
    focusGaps: controlsWithoutFocus,
    hoverCoverage: out.length ? Math.round((out.filter((c) => c.hover).length / out.length) * 100) / 100 : 0,
  };
}
