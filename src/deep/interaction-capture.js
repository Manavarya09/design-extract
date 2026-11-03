// Interaction capture: open the interactive UI safely and record what it looks
// like. Menus and dropdowns, modals and dialogs, tabs, accordions, tooltips.
//
// Safety, in layers:
//   1. isSafeTrigger / planTriggers (safe-triggers.js) pick what to press:
//      never inside a form, never a submit, never a link off the page, never a
//      label that reads as buy / delete / sign out.
//   2. Network: every non-GET request is aborted, and so is any navigation
//      away from the starting page. Popups are closed, dialogs dismissed,
//      downloads cancelled.
//   3. Caps on actions, time and screenshots.
//   4. The hosted guard sits underneath all of it (session.js).
// Component states (hover, focus, active, disabled) use forced pseudo-classes
// and press nothing.

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { dismissConsent } from '../utils/consent.js';
import { captureComponentStates, groupByType } from './component-states.js';
import { isBlockedNavigation, planTriggers } from './safe-triggers.js';
import { captureScrollMotion } from './scroll-motion.js';
import { loadAndSettle, openSession, withDeadline } from './session.js';

export const INTERACTION_LIMITS = Object.freeze({
  totalMs: 75_000,
  actionsMs: 32_000,       // time for the click and hover pass
  statesMs: 10_000,
  maxActions: 24,
  perKind: 5,
  maxShots: 12,
  maxReloads: 2,
  settleMs: 350,
  clickTimeoutMs: 1500,
});

/* eslint-disable no-undef */
function collectTriggers(attr) {
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width >= 8 && r.height >= 8 && cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const rows = [];
  let n = 0;
  const tablists = new Map();
  const add = (el, kind, action, extra = {}) => {
    if (n >= 90 || !vis(el)) return;
    if (el.hasAttribute(attr)) return;
    el.setAttribute(attr, String(n));
    const tag = el.tagName.toLowerCase();
    rows.push({
      i: n, kind, action, tag,
      role: el.getAttribute('role') || '',
      type: el.getAttribute('type') || '',
      href: tag === 'a' ? el.href : '',
      target: el.getAttribute('target') || '',
      download: el.hasAttribute('download') ? el.getAttribute('download') : null,
      text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60),
      ariaLabel: el.getAttribute('aria-label') || '',
      title: el.getAttribute('title') || '',
      disabled: !!el.disabled || el.getAttribute('aria-disabled') === 'true',
      inForm: !!el.closest('form'),
      hasFormAction: el.hasAttribute('formaction'),
      editable: el.isContentEditable || ['input', 'textarea', 'select'].includes(tag),
      sig: `${kind}|${tag}|${(el.textContent || '').trim().slice(0, 30)}|${typeof el.className === 'string' ? el.className.slice(0, 40) : ''}`,
      ...extra,
    });
    n++;
  };
  const q = (sel) => Array.from(document.querySelectorAll(sel));

  for (const el of q('[aria-haspopup="menu"], [aria-haspopup="true"], [data-toggle="dropdown"], [data-bs-toggle="dropdown"], nav button[aria-expanded], header button[aria-expanded]')) {
    add(el, 'menu', 'click');
  }
  // Hover menus: a nav link that owns a hidden submenu.
  for (const a of q('nav li > a, header li > a')) {
    const sub = a.parentElement && a.parentElement.querySelector(':scope > ul, :scope > [role="menu"], :scope > div');
    if (sub && !vis(sub)) add(a, 'menu', 'hover');
  }
  for (const el of q('[aria-haspopup="dialog"], [data-toggle="modal"], [data-bs-toggle="modal"], button[aria-controls]')) {
    const id = el.getAttribute('aria-controls');
    const target = id ? document.getElementById(id) : null;
    const isDialog = el.getAttribute('aria-haspopup') === 'dialog' || el.hasAttribute('data-toggle') || el.hasAttribute('data-bs-toggle')
      || (target && (target.tagName === 'DIALOG' || target.getAttribute('role') === 'dialog'));
    if (isDialog) add(el, 'modal', 'click');
  }
  for (const el of q('[role="tab"]:not([aria-selected="true"])')) {
    const list = el.closest('[role="tablist"]');
    if (list && !tablists.has(list)) tablists.set(list, `tl${tablists.size}`);
    add(el, 'tab', 'click', { group: list ? tablists.get(list) : 'tl-x' });
  }
  for (const el of q('summary, button[aria-expanded="false"][aria-controls]')) {
    if (el.closest('nav, header') || el.getAttribute('aria-haspopup')) continue;
    if (el.tagName === 'SUMMARY' && el.parentElement && el.parentElement.open) continue;
    add(el, 'accordion', 'click');
  }
  for (const el of q('[data-tooltip], [data-tippy-content], [data-radix-tooltip-trigger], [aria-describedby], [class*="tooltip" i]:not([role="tooltip"]), :has(> [role="tooltip"])')) {
    add(el, 'tooltip', 'hover');
  }
  return rows;
}

// Mark everything visible now, so what a click reveals can be told apart.
function markVisible() {
  const seen = new WeakSet();
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none') seen.add(el);
  }
  window.__dlSeen = seen;
}

// Find the root of whatever became visible, tag it, and describe it.
function findOpened({ attr, trigger }) {
  const t = trigger ? document.querySelector(trigger) : null;
  // <details> keeps its content laid out while closed, so a diff cannot see it open.
  const forced = t && t.tagName === 'SUMMARY' && t.parentElement.open ? Array.from(t.parentElement.children).find((c) => c !== t) : null;
  const seen = window.__dlSeen || new WeakSet();
  const fresh = [];
  for (const el of document.querySelectorAll('body *, dialog')) {
    if (seen.has(el)) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 24 || r.height < 12 || cs.visibility === 'hidden' || cs.display === 'none') continue;
    fresh.push(el);
  }
  // Also count open dialogs, which can be visible already ("top layer").
  for (const d of document.querySelectorAll('dialog[open]')) if (!fresh.includes(d)) fresh.push(d);
  const roots = forced ? [forced] : fresh.filter((el) => !fresh.some((o) => o !== el && o.contains(el)));
  if (!roots.length) return null;
  const area = (el) => { const r = el.getBoundingClientRect(); return r.width * r.height; };
  // A full-viewport scrim is the backdrop, the largest other root is the panel.
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let backdrop = null;
  const panels = [];
  for (const el of roots) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width >= vw * 0.95 && r.height >= vh * 0.95 && cs.position === 'fixed' && !el.matches('dialog, [role="dialog"]') && el.children.length === 0) backdrop = el;
    else panels.push(el);
  }
  const panel = panels.sort((a, b) => area(b) - area(a))[0];
  if (!panel) return null;
  document.querySelectorAll(`[${attr}-panel]`).forEach((e) => e.removeAttribute(`${attr}-panel`));
  panel.setAttribute(`${attr}-panel`, '1');
  const cs = getComputedStyle(panel);
  const r = panel.getBoundingClientRect();
  const back = backdrop ? getComputedStyle(backdrop).backgroundColor : (panel.tagName === 'DIALOG' ? getComputedStyle(panel, '::backdrop').backgroundColor : null);
  return {
    role: panel.getAttribute('role') || panel.tagName.toLowerCase(),
    rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
    styles: {
      background: cs.backgroundColor, color: cs.color, borderRadius: cs.borderTopLeftRadius, boxShadow: cs.boxShadow,
      border: cs.borderTopWidth === '0px' ? 'none' : `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`,
      padding: cs.padding, zIndex: cs.zIndex, position: cs.position, backdropFilter: cs.backdropFilter,
      animationName: cs.animationName, transition: cs.transitionProperty === 'all' ? '' : cs.transitionProperty,
    },
    backdrop: back && back !== 'rgba(0, 0, 0, 0)' ? back : null,
    items: Array.from(panel.querySelectorAll('a, button, [role="menuitem"], [role="tab"], li')).filter((e) => (e.textContent || '').trim()).length,
  };
}

async function panelVisible(page, attr) {
  return page.evaluate((a) => {
    const el = document.querySelector(`[${a}-panel]`);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  }, attr).catch(() => false);
}

const ATTR = 'data-dl-t';

/* eslint-disable no-undef */
// Runs before any page script. Request routes stop working the moment a page
// starts to close, and that is exactly when analytics send their unload
// beacons: on notion.so a Bing tracking POST left the browser during an edge
// capture. So writes are also refused inside the page: sendBeacon, and fetch
// or XHR with any method but GET and HEAD.
export function blockWritesInPage() {
  if (window.__dlWritesBlocked !== undefined) return;
  window.__dlWritesBlocked = 0;
  const read = (m) => !m || /^(GET|HEAD)$/i.test(String(m));
  try {
    Object.defineProperty(Navigator.prototype, 'sendBeacon', { configurable: true, value: function sendBeacon() { window.__dlWritesBlocked++; return true; } });
  } catch { /* the network layer still holds */ }
  const realFetch = window.fetch;
  if (realFetch) {
    window.fetch = function fetch(input, init) {
      const method = (init && init.method) || (input && typeof input === 'object' && input.method) || 'GET';
      if (!read(method)) { window.__dlWritesBlocked++; return Promise.reject(new TypeError('Failed to fetch')); }
      return realFetch.apply(this, arguments);
    };
  }
  // A script that posts a form on load (airbnb.com hands visitors to their
  // country's domain with a hidden POST form) would take the page to an error
  // page once the network refuses the POST, leaving nothing to read. Such a
  // form simply does not go.
  const posts = (f) => !read(f && (f.getAttribute('method') || 'GET'));
  try {
    const F = HTMLFormElement.prototype;
    const submit = F.submit, requestSubmit = F.requestSubmit;
    F.submit = function s() { if (posts(this)) { window.__dlWritesBlocked++; return undefined; } return submit.apply(this, arguments); };
    if (requestSubmit) F.requestSubmit = function rs() { if (posts(this)) { window.__dlWritesBlocked++; return undefined; } return requestSubmit.apply(this, arguments); };
    window.addEventListener('submit', (e) => { if (posts(e.target)) { e.preventDefault(); window.__dlWritesBlocked++; } }, true);
  } catch { /* the network layer still holds */ }
  const X = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
  if (X) {
    const open = X.open, send = X.send;
    X.open = function o(method) { this.__dlMethod = method; return open.apply(this, arguments); };
    X.send = function s() {
      if (!read(this.__dlMethod)) { window.__dlWritesBlocked++; try { this.abort(); } catch { /* closed */ } return undefined; }
      return send.apply(this, arguments);
    };
  }
}
/* eslint-enable no-undef */

/** Install the network and popup guard rails on the page. */
/**
 * `initialRedirects` (default 0): how many script redirects of the top frame
 * to allow while the page first loads. A site that sends visitors on by script
 * (bbc.co.uk to bbc.com outside the UK) would otherwise end on an error page.
 * They are GET navigations and the request guard still applies. Call the
 * returned `loaded()` once the page has loaded; from then on any navigation
 * away is blocked as before.
 */
export async function installSafetyNets(page, startUrl, counters, { initialRedirects = 0 } = {}) {
  await page.addInitScript(blockWritesInPage).catch(() => {});
  let allow = initialRedirects;
  let current = startUrl;
  await page.route('**/*', (route) => {
    const req = route.request();
    const nav = req.isNavigationRequest() && !req.frame().parentFrame();
    if (req.method() !== 'GET' && req.method() !== 'HEAD') { counters.blockedRequests++; return route.abort('blockedbyclient'); }
    if (nav && req.url() !== current && isBlockedNavigation(req.url(), current)) {
      if (allow > 0 && /^https?:/i.test(req.url())) { allow--; current = req.url(); counters.redirectsFollowed = (counters.redirectsFollowed || 0) + 1; return route.fallback(); }
      counters.blockedNavigations++;
      return route.abort('blockedbyclient');
    }
    return route.fallback();
  });
  page.on('dialog', (d) => { counters.dialogsDismissed++; d.dismiss().catch(() => {}); });
  page.on('download', (d) => { d.cancel().catch(() => {}); });
  page.context().on('page', (p) => { if (p !== page) { counters.popupsClosed++; p.close().catch(() => {}); } });
  return { loaded() { allow = 0; current = page.url() || current; } };
}

async function restore(page, trigger, state, counters, limits, startUrl) {
  // A selected tab or an open accordion block is page content, not an overlay.
  if (trigger.kind === 'tab') return;
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(150);
  if (!(await panelVisible(page, ATTR))) return;
  if (trigger.kind === 'modal') {
    const closer = page.locator('[aria-label*="close" i], button:has-text("Close"), [data-dismiss], [data-bs-dismiss]').first();
    await closer.click({ timeout: 800 }).catch(() => {});
  } else if (trigger.action === 'click' && trigger.kind !== 'tab') {
    await page.click(`[${ATTR}="${trigger.i}"]`, { timeout: 800 }).catch(() => {});
  } else if (trigger.action === 'hover') {
    await page.mouse.move(2, 2).catch(() => {});
  }
  await page.waitForTimeout(150);
  if (trigger.kind !== 'accordion' && await panelVisible(page, ATTR) && state.reloads < limits.maxReloads) {
    state.reloads++;
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
    await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
    await dismissConsent(page).catch(() => null);
    state.needRetag = true;
  }
  void startUrl; void counters;
}

/**
 * @param url
 * @param options  session options plus outDir, scroll (default true), limits.
 */
export async function captureInteractionsDeep(url, options = {}) {
  const limits = { ...INTERACTION_LIMITS, ...(options.limits || {}) };
  const outDir = options.outDir ? join(options.outDir, 'interactions') : null;
  if (outDir) mkdirSync(outDir, { recursive: true });
  const started = Date.now();
  const counters = { blockedRequests: 0, blockedNavigations: 0, dialogsDismissed: 0, popupsClosed: 0, actions: 0, shots: 0 };
  const opened = [];
  let skipped = [];
  let stateResult = { variants: [] };
  const errors = [];
  const state = { reloads: 0, needRetag: false };

  const session = await openSession({ ...options, url });
  try {
    const context = await session.newContext({ viewport: { width: 1440, height: 900 }, ...(options.userAgent && { userAgent: options.userAgent }) });
    const page = await context.newPage();
    await installSafetyNets(page, url, counters);
    await loadAndSettle(page, url);
    await dismissConsent(page).catch(() => null);
    await page.waitForTimeout(300);

    // Component states: no clicks.
    stateResult = await captureComponentStates(page, { deadlineMs: limits.statesMs }).catch(() => ({ variants: [] }));

    // Triggers.
    const candidates = await page.evaluate(collectTriggers, ATTR).catch(() => []);
    const plan = planTriggers(candidates, { pageUrl: url, caps: { total: limits.maxActions, perKind: limits.perKind } });
    skipped = plan.skipped.slice(0, 40);
    const actionsDeadline = started + limits.actionsMs + 5000;

    for (const trig of plan.chosen) {
      if (Date.now() > actionsDeadline || counters.actions >= limits.maxActions) { skipped.push({ kind: trig.kind, label: trig.text, reason: 'time cap' }); continue; }
      if (state.needRetag) {
        // After a reload the tags are gone; re-collect and match by signature.
        const again = await page.evaluate(collectTriggers, ATTR).catch(() => []);
        const hit = again.find((c) => c.sig === trig.sig);
        state.needRetag = false;
        if (!hit) { skipped.push({ kind: trig.kind, label: trig.text, reason: 'gone after reload' }); continue; }
        trig.i = hit.i;
      }
      const sel = `[${ATTR}="${trig.i}"]`;
      counters.actions++;
      try {
        await page.evaluate(markVisible);
        if (trig.action === 'hover') await page.hover(sel, { timeout: limits.clickTimeoutMs });
        else await page.click(sel, { timeout: limits.clickTimeoutMs, noWaitAfter: true });
        await page.waitForTimeout(limits.settleMs);
        const found = await page.evaluate(findOpened, { attr: ATTR, trigger: sel });
        const entry = {
          id: `${trig.kind}-${opened.filter((o) => o.kind === trig.kind).length + 1}`,
          kind: trig.kind, action: trig.action, label: trig.text || trig.ariaLabel || trig.title || trig.kind,
          opened: !!found, ...(found && { panel: found }),
        };
        if (found && outDir && counters.shots < limits.maxShots) {
          try {
            const vp = page.viewportSize();
            const pad = 16;
            const full = trig.kind === 'modal';
            const clip = full ? { x: 0, y: 0, width: vp.width, height: vp.height } : {
              x: Math.max(0, found.rect.x - pad), y: Math.max(0, found.rect.y - pad),
              width: Math.min(vp.width - Math.max(0, found.rect.x - pad), found.rect.w + pad * 2),
              height: Math.min(vp.height - Math.max(0, found.rect.y - pad), found.rect.h + pad * 2),
            };
            if (clip.width > 8 && clip.height > 8) {
              const file = `${entry.id}.jpg`;
              await page.screenshot({ path: join(outDir, file), type: 'jpeg', quality: 72, clip, scale: 'css' });
              entry.shot = `interactions/${file}`;
              counters.shots++;
            }
          } catch { /* a screenshot is a nice-to-have */ }
        }
        opened.push(entry);
        await restore(page, trig, state, counters, limits, url);
      } catch (err) {
        skipped.push({ kind: trig.kind, label: trig.text, reason: `could not ${trig.action}: ${String(err?.message || err).split('\n')[0].slice(0, 80)}` });
        await page.keyboard.press('Escape').catch(() => {});
      }
    }
    await context.close().catch(() => {});
  } catch (err) {
    errors.push({ stage: 'page', error: String(err?.message || err).slice(0, 200) });
    if (!opened.length && !stateResult.variants.length) throw err;
  } finally {
    await session.close();
  }

  // Scroll animations, in their own recorded context.
  let scroll = null;
  const remaining = limits.totalMs - (Date.now() - started);
  if (options.scroll !== false && remaining > 10_000) {
    scroll = await withDeadline(
      captureScrollMotion(url, { ...options, outDir: options.outDir, limits: options.scrollLimits }),
      Math.min(remaining, 40_000),
      null,
    ).catch((err) => { errors.push({ stage: 'scroll', error: String(err?.message || err).slice(0, 200) }); return null; });
    if (!scroll) errors.push({ stage: 'scroll', error: 'scroll capture timed out' });
  }

  const byKind = {};
  for (const o of opened) byKind[o.kind] = (byKind[o.kind] || 0) + 1;
  return {
    version: 1,
    url,
    capturedAt: new Date().toISOString(),
    opened,
    skipped,
    states: groupByType(stateResult.variants),
    scroll,
    usage: { ...counters, byKind, reloads: state.reloads, ms: Date.now() - started },
    caps: { maxActions: limits.maxActions, perKind: limits.perKind, maxShots: limits.maxShots, maxVideoBytes: options.scrollLimits?.maxVideoBytes ?? 8 * 1024 * 1024 },
    errors,
  };
}
