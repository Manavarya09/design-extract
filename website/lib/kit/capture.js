// Read the source page for the kit: element crops to compare against, and the
// computed styles, variants and control states they were painted with.
//
// This is the only part of the kit run that touches the network. It runs in the
// same guarded session as the deep captures: the public-address check on the
// URL, the request guard on every request, and the egress proxy in hosted mode.
// Crops are PNG buffers kept in memory; nothing here is stored.
//
// captureFromPage works on any Playwright page, so it is tested against a
// fixture loaded with setContent and no network.

import { RAW_PROPS } from './measure.js';

const MAX_BUTTON_RECORDS = 120;
const MAX_CROP_HEIGHT = 1400;

// Runs in the page. Tags the elements it picks with data-dlk and returns plain readings.
function collect({ props, maxButtons }) {
  const read = (el) => {
    const cs = getComputedStyle(el);
    const o = {};
    for (const p of props) o[p] = cs.getPropertyValue(p);
    return o;
  };
  const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90);
  const rectOf = (el) => el.getBoundingClientRect();
  const visible = (el, minW = 1, minH = 1) => {
    const r = rectOf(el);
    const cs = getComputedStyle(el);
    return r.width >= minW && r.height >= minH && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.1;
  };
  const backdrop = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const bg = getComputedStyle(p).backgroundColor;
      const m = /rgba?\(([^)]+)\)/.exec(bg);
      if (m) {
        const parts = m[1].split(/[ ,/]+/).filter(Boolean);
        const a = parts[3] == null ? 1 : parseFloat(parts[3]);
        if (a > 0.95) return bg;
      }
    }
    return 'rgb(255, 255, 255)';
  };
  let n = 0;
  const tag = (el) => { el.setAttribute('data-dlk', String(n)); return n++; };

  // buttons: every candidate, so the engine's variant grouping sees them all
  const buttonSel = 'button, a[role="button"], [role="button"], a[class*="btn" i], a[class*="button" i], input[type="submit"], input[type="button"]';
  const buttons = [];
  for (const el of document.querySelectorAll(buttonSel)) {
    if (buttons.length >= maxButtons) break;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('nav, [role="navigation"]')) continue;
    if (!visible(el, 24, 20)) continue;
    const r = rectOf(el);
    if (r.width > 500 || r.height > 120 || !text(el)) continue;
    const style = read(el);
    buttons.push({
      i: tag(el), text: text(el), box: { w: Math.round(r.width), h: Math.round(r.height) }, style, backdrop: backdrop(el),
      record: {
        tag: el.tagName.toLowerCase(), role: el.getAttribute('role') || '', classList: typeof el.className === 'string' ? el.className : '',
        backgroundColor: style['background-color'], borderWidth: style['border-top-width'], borderColor: style['border-top-color'],
        color: style.color, borderRadius: style['border-top-left-radius'], width: r.width, height: r.height,
        paddingLeft: style['padding-left'], fontSize: style['font-size'], fontWeight: style['font-weight'],
      },
    });
  }

  const one = (el, kind, extra = {}) => {
    const r = rectOf(el);
    return { i: tag(el), kind, box: { w: Math.round(r.width), h: Math.round(r.height) }, style: read(el), backdrop: backdrop(el), ...extra };
  };

  // input
  let input = null;
  for (const el of document.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="file"]), textarea')) {
    if (el.disabled || !visible(el, 80, 24)) continue;
    const r = rectOf(el);
    if (r.height > 160 || r.width > 800) continue;
    input = one(el, 'input', { texts: { placeholder: el.getAttribute('placeholder') || '' } });
    break;
  }

  // badge
  let badge = null;
  for (const el of document.querySelectorAll('[class*="badge" i], [class*="chip" i], [class*="pill" i], [class*="tag" i], [class*="label" i]')) {
    if (el.matches('button, a, input, nav, nav *') || !visible(el, 16, 12)) continue;
    const r = rectOf(el);
    if (r.height > 44 || r.width > 220 || !text(el) || el.children.length > 2) continue;
    badge = one(el, 'badge', { texts: { label: text(el) } });
    break;
  }

  // card
  let card = null;
  for (const el of document.querySelectorAll('[class*="card" i], article')) {
    if (!visible(el, 160, 60)) continue;
    const r = rectOf(el);
    if (r.width > 720 || r.height > 800) continue;
    const title = el.querySelector('h2, h3, h4, h5, [class*="title" i]');
    const desc = el.querySelector('p');
    if (!title || !desc) continue;
    card = one(el, 'card', {
      texts: { title: text(title), description: text(desc), content: '' },
      parts: { title: read(title), description: read(desc) },
    });
    break;
  }

  // nav
  let nav = null;
  for (const el of document.querySelectorAll('nav, header [role="navigation"], header')) {
    if (!visible(el, 600, 32)) continue;
    const links = Array.from(el.querySelectorAll('a')).filter((a) => visible(a, 4, 8) && text(a));
    if (links.length < 3) continue;
    const r = rectOf(el);
    if (r.height > 160) continue;
    const brand = el.querySelector('a[class*="logo" i], a[class*="brand" i]') || links[0];
    const rest = links.filter((a) => a !== brand);
    const action = rest.length > 2 ? rest[rest.length - 1] : null;
    const linkEl = rest.find((a) => a !== action) || rest[0];
    nav = one(el, 'nav', {
      texts: { brand: text(brand), links: rest.filter((a) => a !== action).slice(0, 5).map(text), action: action ? text(action) : '' },
      parts: { brand: read(brand), ...(linkEl && { link: read(linkEl) }), ...(action && { action: read(action) }) },
    });
    break;
  }

  // hero: the nearest sizeable block around the first h1
  let hero = null;
  const h1 = Array.from(document.querySelectorAll('h1')).find((h) => visible(h, 40, 16));
  if (h1) {
    let box = h1.parentElement;
    while (box && box !== document.body) {
      const r = rectOf(box);
      if (r.width >= 600 && r.height >= 180) break;
      box = box.parentElement;
    }
    if (box && box !== document.body && rectOf(box).height <= 1100) {
      const sub = Array.from(box.querySelectorAll('p')).find((p) => visible(p, 40, 10) && text(p).length > 20);
      const actions = Array.from(box.querySelectorAll(buttonSel)).filter((b) => visible(b, 24, 20) && text(b)).slice(0, 2).map(text);
      hero = one(box, 'hero', {
        texts: { heading: text(h1), subheading: sub ? text(sub) : '', actions },
        parts: { heading: read(h1), ...(sub && { subheading: read(sub) }) },
      });
    }
  }

  // section: a block with an h2 and three or more alike children
  let section = null;
  for (const el of document.querySelectorAll('section')) {
    if (hero && el.getAttribute('data-dlk') === String(hero.i)) continue;
    if (hero && (el.contains(h1) || (h1 && h1.closest('section') === el))) continue;
    if (!visible(el, 600, 160)) continue;
    const r = rectOf(el);
    if (r.height > 1100) continue;
    const head = el.querySelector('h2');
    if (!head) continue;
    const grid = Array.from(el.querySelectorAll('div, ul')).find((g) => {
      const kids = Array.from(g.children).filter((k) => visible(k, 40, 40));
      return kids.length >= 3 && kids.length <= 6 && kids.every((k) => Math.abs(rectOf(k).width - rectOf(kids[0]).width) < 8);
    });
    if (!grid) continue;
    const item = grid.children[0];
    const itemTitle = item.querySelector('h3, h4, strong, [class*="title" i]');
    const itemText = item.querySelector('p');
    const sub = Array.from(el.querySelectorAll('p')).find((p) => !grid.contains(p) && visible(p, 40, 10));
    section = one(el, 'section', {
      texts: {
        heading: text(head), subheading: sub ? text(sub) : '',
        items: Array.from(grid.children).slice(0, 4).map((k) => ({ title: text(k.querySelector('h3, h4, strong, [class*="title" i]')), text: text(k.querySelector('p')) })),
      },
      parts: {
        heading: read(head), ...(sub && { subheading: read(sub) }), grid: read(grid), item: read(item),
        ...(itemTitle && { itemTitle: read(itemTitle) }), ...(itemText && { itemText: read(itemText) }),
      },
    });
    break;
  }

  return { buttons, input, badge, card, nav, hero, section };
}

async function crop(page, index) {
  try {
    const loc = page.locator(`[data-dlk="${index}"]`).first();
    const box = await loc.boundingBox();
    if (!box || box.height > MAX_CROP_HEIGHT || box.width < 4 || box.height < 4) return null;
    return await loc.screenshot({ type: 'png', animations: 'disabled', timeout: 8000 });
  } catch {
    return null;
  }
}

/**
 * @param page   a Playwright page already on the source (viewport 1440x900, scale 1)
 * @param deps   { extractButtonVariants, captureComponentStates } from the engine
 * @returns {{ crops, buttonSizes, states, found }}
 */
export async function captureFromPage(page, { extractButtonVariants, captureComponentStates, primaryHex = null, statesDeadlineMs = 8000 }) {
  const found = await page.evaluate(collect, { props: RAW_PROPS, maxButtons: MAX_BUTTON_RECORDS });
  const crops = [];

  // Buttons: let the engine's variant logic group them, then crop one example of each.
  const records = found.buttons.map((b) => b.record);
  const grouped = extractButtonVariants(records, { primaryHex, states: { controls: [] } });
  const used = new Set();
  for (const variant of (grouped.variants || []).slice(0, 4)) {
    const hit = found.buttons.find((b) => !used.has(b.i) && matches(b, variant));
    if (!hit) continue;
    used.add(hit.i);
    const png = await crop(page, hit.i);
    if (!png) continue;
    crops.push({ id: `button-${hit.i}`, kind: 'button', role: variant.role, png, box: hit.box, backdrop: hit.backdrop, texts: { label: hit.text }, style: hit.style });
  }

  for (const kind of ['input', 'badge', 'card', 'nav', 'hero', 'section']) {
    const f = found[kind];
    if (!f) continue;
    const png = await crop(page, f.i);
    if (!png) continue;
    crops.push({ id: `${kind}-${f.i}`, kind, png, box: f.box, backdrop: f.backdrop, texts: f.texts || {}, style: f.style, parts: f.parts || {} });
  }

  let states = [];
  try {
    states = (await captureComponentStates(page, { deadlineMs: statesDeadlineMs })).variants || [];
  } catch { /* states are optional */ }

  return { crops, buttonSizes: grouped.sizes || [], states, found: Object.fromEntries(Object.entries(found).map(([k, v]) => [k, k === 'buttons' ? v.length : !!v])) };
}

// A button reading belongs to a variant when its paint fingerprint matches.
function matches(b, v) {
  const hex = (s) => {
    const m = /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)(?:[ ,/]+([\d.]+))?/.exec(String(s));
    if (!m) return null;
    if (m[4] != null && parseFloat(m[4]) <= 0.05) return null;
    return `#${[m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, '0')).join('')}`;
  };
  const bg = hex(b.style['background-color']);
  const color = hex(b.style.color);
  return (bg || null) === (v.background || null)
    && (!v.color || color === v.color)
    && Math.round(parseFloat(b.style['border-top-left-radius']) || 0) === v.radius;
}

/**
 * Open the source behind the network guard and capture it.
 * `deps` = { openSession, loadAndSettle, extractButtonVariants, captureComponentStates, sessionOptions }
 * (the real ones come from capture-deps.js; tests pass fakes).
 */
export async function captureSource(url, deps, { primaryHex = null } = {}) {
  const session = await deps.openSession({ ...deps.sessionOptions, url });
  try {
    const context = await session.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await deps.loadAndSettle(page, url);
    return await captureFromPage(page, { ...deps, primaryHex });
  } finally {
    await session.close();
  }
}
