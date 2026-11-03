// Hover, focus, active and disabled styles for every component type.
//
// Nothing is clicked. Chromium's DevTools protocol can force a pseudo-class on
// an element (CSS.forcePseudoState), so :hover, :focus, :focus-visible and
// :active rules apply without a single event reaching the page. Disabled is
// read from an existing disabled control of the same type, or, when the page
// has none, from a detached copy with the attribute set that is removed again
// straight away.

const ATTR = 'data-dl-cs';
const PER_TYPE = 2;
const MAX_TOTAL = 16;

export const COMPONENT_TYPES = [
  { type: 'button', selector: 'button:not([role="tab"]):not([aria-haspopup]):not([aria-expanded]), a[class*="btn" i], a[class*="button" i], [role="button"], input[type="button"], input[type="submit"]' },
  { type: 'link', selector: 'main a[href], article a[href], p a[href], footer a[href]' },
  { type: 'nav-link', selector: 'nav a[href], header a[href]' },
  { type: 'input', selector: 'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea' },
  { type: 'select', selector: 'select' },
  { type: 'checkbox', selector: 'input[type="checkbox"], input[type="radio"]' },
  { type: 'tab', selector: '[role="tab"]' },
  { type: 'accordion', selector: 'summary, button[aria-expanded][aria-controls]' },
  { type: 'card', selector: '[class*="card" i] a[href], a[class*="card" i]' },
];

export const STYLE_KEYS = [
  'color', 'backgroundColor', 'borderColor', 'borderRadius', 'boxShadow', 'outlineStyle', 'outlineWidth',
  'outlineColor', 'outlineOffset', 'textDecorationLine', 'transform', 'opacity', 'cursor', 'filter',
];

// ---- pure ---------------------------------------------------------------

/** Properties whose value differs between a base reading and another. */
export function diffStyles(base, other) {
  if (!base || !other) return null;
  const changes = {};
  for (const k of STYLE_KEYS) {
    if (base[k] !== other[k]) changes[k] = { from: base[k], to: other[k] };
  }
  return Object.keys(changes).length ? changes : null;
}

/** The focus indicator, if the focused reading has one. */
export function focusRingOf(base, focus) {
  if (!focus) return null;
  const outline = focus.outlineStyle && focus.outlineStyle !== 'none' && parseFloat(focus.outlineWidth) > 0;
  const shadow = focus.boxShadow !== base?.boxShadow && focus.boxShadow !== 'none';
  if (!outline && !shadow) return null;
  return {
    source: outline ? 'outline' : 'box-shadow',
    browserDefault: outline && focus.outlineStyle === 'auto',
    ...(outline && { width: focus.outlineWidth, offset: focus.outlineOffset, color: focus.outlineColor }),
    ...(shadow && { shadow: focus.boxShadow }),
  };
}

/**
 * Turn raw readings into the gallery shape. `raw` is
 * { type, label, default, hover, focus, active, disabled: { style, synthetic } }.
 */
export function summarizeVariant(raw) {
  const states = {};
  const chips = [];
  const add = (name, reading, extra = {}) => {
    const changes = diffStyles(raw.default, reading);
    states[name] = { present: !!changes, changes: changes || {}, ...extra };
    if (changes) chips.push(name);
  };
  add('hover', raw.hover);
  add('focus', raw.focus, { ring: focusRingOf(raw.default, raw.focus) });
  add('active', raw.active);
  if (raw.disabled?.style && !raw.disabled.synthetic) {
    add('disabled', raw.disabled.style);
  } else if (raw.disabled?.style) {
    // The page has no disabled control of this type. A detached copy only
    // shows the browser's own disabled look, which is not a design choice, so
    // it is kept as data but never counts as a state.
    states.disabled = { present: false, changes: {}, browserDefault: diffStyles(raw.default, raw.disabled.style) || {}, synthetic: true };
  } else {
    states.disabled = { present: false, changes: {} };
  }
  // A visible focus ring counts as a focus state even when only the outline appears.
  if (states.focus.ring && !chips.includes('focus')) { states.focus.present = true; chips.push('focus'); }
  return {
    type: raw.type,
    label: raw.label || '',
    default: raw.default,
    states,
    chips,
  };
}

// ---- browser ------------------------------------------------------------

const READ = (sel) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  const cs = getComputedStyle(el);
  return {
    color: cs.color, backgroundColor: cs.backgroundColor, borderColor: cs.borderTopColor, borderRadius: cs.borderTopLeftRadius,
    boxShadow: cs.boxShadow, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor,
    outlineOffset: cs.outlineOffset, textDecorationLine: cs.textDecorationLine, transform: cs.transform,
    opacity: cs.opacity, cursor: cs.cursor, filter: cs.filter,
  };
};

async function tagCandidates(page) {
  return page.evaluate(({ attr, types, per, max }) => {
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width >= 12 && r.height >= 12 && cs.visibility !== 'hidden' && cs.display !== 'none';
    };
    const sig = (el) => {
      const cs = getComputedStyle(el);
      return [cs.backgroundColor, cs.color, cs.borderTopColor, cs.borderTopWidth, cs.borderTopLeftRadius].join('|');
    };
    const out = [];
    let n = 0;
    for (const t of types) {
      const seen = new Set();
      let taken = 0;
      for (const el of document.querySelectorAll(t.selector)) {
        if (taken >= per || n >= max) break;
        if (!vis(el) || el.closest('form[action*="logout" i]')) continue;
        if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
        const s = sig(el);
        if (seen.has(s)) continue;
        seen.add(s);
        el.setAttribute(attr, String(n));
        out.push({ i: n, type: t.type, label: (el.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').trim().slice(0, 40) });
        taken++;
        n++;
      }
    }
    return out;
  }, { attr: ATTR, types: COMPONENT_TYPES, per: PER_TYPE, max: MAX_TOTAL });
}

// A disabled reading for one type: an existing disabled control, else a copy.
async function readDisabled(page, c) {
  return page.evaluate(({ attr, type, types, i }) => {
    const READ_ = (el) => {
      const cs = getComputedStyle(el);
      return {
        color: cs.color, backgroundColor: cs.backgroundColor, borderColor: cs.borderTopColor, borderRadius: cs.borderTopLeftRadius,
        boxShadow: cs.boxShadow, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor,
        outlineOffset: cs.outlineOffset, textDecorationLine: cs.textDecorationLine, transform: cs.transform,
        opacity: cs.opacity, cursor: cs.cursor, filter: cs.filter,
      };
    };
    const t = types.find((x) => x.type === type);
    const existing = Array.from(document.querySelectorAll(t.selector.split(',').map((s) => `${s.trim()}:is([disabled], [aria-disabled="true"])`).join(','))).find((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (existing) return { style: READ_(existing), synthetic: false };
    const src = document.querySelector(`[${attr}="${i}"]`);
    if (!src) return null;
    const clone = src.cloneNode(true);
    clone.removeAttribute(attr);
    clone.removeAttribute('id');
    if ('disabled' in clone) clone.disabled = true; else clone.setAttribute('aria-disabled', 'true');
    clone.setAttribute('tabindex', '-1');
    clone.style.pointerEvents = 'none';
    src.insertAdjacentElement('afterend', clone);
    const style = READ_(clone);
    clone.remove();
    // Only a real attribute-driven change (a :disabled rule) is worth reporting.
    return { style, synthetic: true };
  }, { attr: ATTR, type: c.type, types: COMPONENT_TYPES, i: c.i }).catch(() => null);
}

/** Capture the state matrix. Returns { variants, ms } and never throws. */
export async function captureComponentStates(page, { deadlineMs = 12000 } = {}) {
  const started = Date.now();
  const variants = [];
  let cdp = null;
  let freeze = null;
  try {
    const cands = await tagCandidates(page);
    if (!cands.length) return { variants, ms: Date.now() - started };
    freeze = await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' }).catch(() => null);
    cdp = await page.context().newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    for (const c of cands) {
      if (Date.now() - started > deadlineMs) break;
      const sel = `[${ATTR}="${c.i}"]`;
      try {
        const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
        if (!nodeId) continue;
        const read = () => page.evaluate(READ, sel);
        const force = async (classes) => {
          await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: classes });
          return read();
        };
        const base = await read();
        if (!base) continue;
        const hover = await force(['hover']);
        const focus = await force(['focus', 'focus-visible']);
        const active = await force(['hover', 'active']);
        await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
        const disabled = await readDisabled(page, c);
        variants.push(summarizeVariant({ type: c.type, label: c.label, default: base, hover, focus, active, disabled }));
      } catch { /* skip this control */ }
    }
  } catch { /* CDP unavailable: no states, no failure */ } finally {
    try { await cdp?.detach(); } catch { /* closed */ }
    await freeze?.evaluate((e) => e.remove()).catch(() => {});
    await page.evaluate((a) => document.querySelectorAll(`[${a}]`).forEach((e) => e.removeAttribute(a)), ATTR).catch(() => {});
  }
  return { variants, ms: Date.now() - started };
}

/** Group variants by component type for the gallery. */
export function groupByType(variants = []) {
  const map = new Map();
  for (const v of variants) {
    if (!map.has(v.type)) map.set(v.type, []);
    map.get(v.type).push(v);
  }
  return [...map.entries()].map(([type, list]) => ({
    type,
    chips: [...new Set(list.flatMap((v) => v.chips))],
    variants: list,
  }));
}
