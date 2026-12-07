// Edge-state capture: the states a site rarely shows off. The 404 page,
// client-side validation messages, empty and loading (skeleton) states, error
// toasts, and disabled and read-only controls. Each state comes back with its
// tokens: colours, type, shape and icons.
//
// Safety, in layers (the same net as interaction capture, plus two of its own):
//   1. Nothing is ever submitted. Fields are only focused, blurred and typed
//      into; Enter is never pressed and no submit control is touched.
//   2. Network: installSafetyNets (interaction-capture.js) aborts every non-GET
//      request and any navigation away from the page, closes popups, dismisses
//      dialogs and cancels downloads.
//   3. In the page, every `submit` event is stopped in the capture phase and
//      form.submit() / requestSubmit() do nothing. Both are counted.
//   4. Fields in forms that look like sign-in, sign-up or payment, password and
//      card-like fields are never typed into (isSafeEdgeField).
//   5. Error toasts are provoked by pressing only controls that pass
//      isSafeTrigger (safe-triggers.js), with the network switched off, so a
//      press cannot reach a server whatever it does.
//   6. The hosted guard sits underneath all of it (session.js).

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseColor, rgbToHex } from '../utils.js';
import { dismissConsent } from '../utils/consent.js';
import { installSafetyNets } from './interaction-capture.js';
import { isSafeTrigger } from './safe-triggers.js';
import { loadAndSettle, openSession } from './session.js';

export const EDGE_LIMITS = Object.freeze({
  totalMs: 70_000,
  notFoundMs: 30_000,
  validationMs: 24_000,
  maxForms: 3,
  maxFields: 8,
  maxShots: 10,
  maxEmpty: 4,
  maxSkeletonGroups: 6,
  maxControls: 10,
  maxToastTriggers: 4,
  loadingSamples: 10,
  loadingSampleMs: 450,
});

// ---- pure: what may be typed into -----------------------------------------

const SENSITIVE_NAME = /(pass(word|code|wd)?|pwd|card|cvc|cvv|ccnum|expir|iban|routing|account.?num|ssn|social.?sec|otp|2fa|token|secret|\bpin\b|captcha)/i;
const AUTH_OR_PAY_PATH = /(login|log-in|logon|signin|sign-in|signup|sign-up|register|auth|oauth|sso|account|password|reset|checkout|payment|pay\b|billing|cart|order|admin|unsubscribe|delete)/i;
const SKIP_TYPES = new Set(['hidden', 'password', 'file', 'checkbox', 'radio', 'submit', 'button', 'image', 'reset', 'range', 'color']);

/**
 * May this field be focused and typed into? `f` is a plain description from the
 * page: { tag, type, name, id, label, autocomplete, disabled, readOnly, visible,
 * formAction, formHasPassword, formHasCard }.
 */
export function isSafeEdgeField(f) {
  if (!f || typeof f !== 'object') return { ok: false, reason: 'no description' };
  const type = String(f.type || '').toLowerCase();
  if (!f.visible) return { ok: false, reason: 'not visible' };
  if (f.disabled) return { ok: false, reason: 'disabled' };
  if (f.readOnly) return { ok: false, reason: 'read-only' };
  if (SKIP_TYPES.has(type)) return { ok: false, reason: `${type} field` };
  if (/^(cc-|one-time-code|current-password|new-password)/i.test(String(f.autocomplete || ''))) return { ok: false, reason: 'sensitive autocomplete' };
  if (SENSITIVE_NAME.test(`${f.name || ''} ${f.id || ''} ${f.label || ''}`)) return { ok: false, reason: 'sensitive field name' };
  if (f.formHasPassword) return { ok: false, reason: 'form has a password field' };
  if (f.formHasCard) return { ok: false, reason: 'form takes a card' };
  if (f.formAction && AUTH_OR_PAY_PATH.test(String(f.formAction))) return { ok: false, reason: 'form posts to a sign-in or payment path' };
  return { ok: true };
}

/** A value that should fail the field's own rules, or null when none is safe to guess. */
export function invalidValueFor(f) {
  const type = String(f.type || '').toLowerCase();
  const hint = `${f.name || ''} ${f.id || ''} ${f.label || ''} ${f.autocomplete || ''}`.toLowerCase();
  if (type === 'email' || /e-?mail/.test(hint)) return 'not-an-email';
  if (type === 'url' || /\burl\b|website/.test(hint)) return 'not a url';
  if (type === 'tel' || /phone|mobile|\btel\b/.test(hint)) return 'abc';
  if (type === 'number') {
    if (f.min !== '' && f.min !== undefined && f.min !== null && Number.isFinite(Number(f.min))) return String(Number(f.min) - 1);
    if (f.max !== '' && f.max !== undefined && f.max !== null && Number.isFinite(Number(f.max))) return String(Number(f.max) + 1);
    return 'e';
  }
  if (f.pattern) return '~~~';
  if (Number(f.minLength) > 1) return 'a';
  if (/zip|postal|post.?code/.test(hint)) return 'x';
  return null;
}

/** Which fields in a described list to use, in order, under the caps. */
export function planFields(fields, { maxForms = EDGE_LIMITS.maxForms, maxFields = EDGE_LIMITS.maxFields } = {}) {
  const chosen = [];
  const skipped = [];
  const forms = new Set();
  for (const f of Array.isArray(fields) ? fields : []) {
    const verdict = isSafeEdgeField(f);
    const label = String(f.label || f.name || f.id || f.type || 'field').slice(0, 40);
    if (!verdict.ok) { skipped.push({ label, reason: verdict.reason }); continue; }
    if (!f.hasRules) { skipped.push({ label, reason: 'no validation rules' }); continue; }
    if (chosen.length >= maxFields) { skipped.push({ label, reason: 'field cap' }); continue; }
    if (!forms.has(f.form) && forms.size >= maxForms) { skipped.push({ label, reason: 'form cap' }); continue; }
    forms.add(f.form);
    chosen.push(f);
  }
  return { chosen, skipped };
}

// ---- pure: tokens -----------------------------------------------------------

function hexOf(css) {
  const c = parseColor(String(css || ''));
  if (!c || (c.a !== undefined && c.a === 0)) return null;
  return rgbToHex(c);
}

/** Flatten a tokens object ({ colors, type, shape, icons }) into comparable leaves. */
function leaves(t) {
  const out = {};
  for (const [k, v] of Object.entries(t?.colors || {})) out[`colors.${k}`] = hexOf(v) || v || null;
  for (const [k, v] of Object.entries(t?.type || {})) out[`type.${k}`] = v ?? null;
  for (const [k, v] of Object.entries(t?.shape || {})) out[`shape.${k}`] = v ?? null;
  return out;
}

/** What differs between a base reading and a state's reading: [{ path, from, to }]. */
export function diffTokens(base, other) {
  if (!base || !other) return [];
  const a = leaves(base);
  const b = leaves(other);
  const out = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[k] !== b[k]) out.push({ path: k, from: a[k] ?? null, to: b[k] ?? null });
  }
  return out;
}

/**
 * Gather the colours, fonts and icons used across every edge state, with which
 * states use each. `edge` is the capture result.
 */
export function summarizeEdgeTokens(edge) {
  const colors = new Map();
  const fonts = new Map();
  const icons = new Map();
  const note = (map, key, label) => {
    if (!key) return;
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(label);
  };
  const take = (t, label) => {
    if (!t) return;
    for (const v of Object.values(t.colors || {})) note(colors, hexOf(v), label);
    if (t.type?.family) note(fonts, t.type.family, label);
    for (const ic of t.icons || []) note(icons, ic.id, label);
  };
  const nf = edge?.notFound;
  if (nf?.captured) for (const t of Object.values(nf.parts || {})) take(t, '404');
  for (const form of edge?.validation?.fields || []) {
    take(form.states?.invalid, 'validation');
    take(form.message?.tokens, 'validation');
  }
  for (const s of edge?.loading?.groups || []) take(s.tokens, 'loading');
  for (const e of edge?.empty || []) { take(e.tokens, 'empty'); take(e.heading, 'empty'); }
  for (const t of edge?.toasts || []) take(t.tokens, 'toast');
  for (const c of [...(edge?.controls?.disabled || []), ...(edge?.controls?.readonly || [])]) take(c.tokens, c.kind);
  const list = (map, shape) => [...map.entries()].map(([k, set]) => shape(k, [...set])).sort((x, y) => y.states.length - x.states.length);
  return {
    colors: list(colors, (hex, states) => ({ hex, states })),
    fonts: list(fonts, (family, states) => ({ family, states })),
    icons: list(icons, (id, states) => ({ id, states })),
  };
}

/** One line per state kind for the gallery header: { notFound, validation, loading, empty, toasts, disabled, readonly }. */
export function edgeCounts(edge) {
  return {
    notFound: edge?.notFound?.captured ? 1 : 0,
    validation: (edge?.validation?.fields || []).filter((f) => f.message?.text || f.message?.native).length,
    loading: (edge?.loading?.groups || []).length,
    empty: (edge?.empty || []).length,
    toasts: (edge?.toasts || []).length,
    disabled: (edge?.controls?.disabled || []).length,
    readonly: (edge?.controls?.readonly || []).length,
  };
}

/** Files an edge result points at (screenshots), for storage and serving. */
export function edgeFiles(edge) {
  const files = new Set();
  if (edge?.notFound?.shot) files.add(edge.notFound.shot);
  for (const f of edge?.validation?.fields || []) if (f.shot) files.add(f.shot);
  if (edge?.loading?.shot) files.add(edge.loading.shot);
  for (const e of edge?.empty || []) if (e.shot) files.add(e.shot);
  for (const t of edge?.toasts || []) if (t.shot) files.add(t.shot);
  return [...files];
}

// ---- browser: helpers installed in the page -----------------------------------

/* eslint-disable no-undef */
function installHelpers() {
  if (window.__dlEdge) return;
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const vis = (el) => {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width >= 4 && r.height >= 4 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
  };
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const solidBg = (el) => {
    let n = el;
    for (let i = 0; i < 8 && n && n.nodeType === 1; i++, n = n.parentElement) {
      const c = getComputedStyle(n).backgroundColor;
      const m = /rgba?\(\s*\d+[,\s]+\d+[,\s]+\d+(?:[,\s/]+([\d.]+))?/.exec(c);
      if (m && (m[1] === undefined || parseFloat(m[1]) > 0.02)) return { value: c, inherited: n !== el };
    }
    return { value: 'rgb(255, 255, 255)', inherited: true };
  };
  const icons = (root) => {
    const out = [];
    const seen = new Set();
    const push = (ic) => { if (!seen.has(ic.id) && out.length < 4) { seen.add(ic.id); out.push(ic); } };
    const svgs = root.tagName && root.tagName.toLowerCase() === 'svg' ? [root] : Array.from(root.querySelectorAll('svg'));
    for (const svg of svgs) {
      const r = svg.getBoundingClientRect();
      if (r.width < 6 || r.height < 6) continue;
      const d = Array.from(svg.querySelectorAll('path')).map((p) => p.getAttribute('d') || '').join('').slice(0, 400);
      const cs = getComputedStyle(svg);
      push({ kind: 'svg', id: `svg:${hash(d || svg.innerHTML.slice(0, 200))}`, size: `${Math.round(r.width)}x${Math.round(r.height)}`, color: cs.fill !== 'none' && cs.fill.startsWith('rgb') ? cs.fill : cs.color, title: clean((svg.querySelector('title') || {}).textContent) });
    }
    for (const img of Array.from(root.querySelectorAll('img'))) {
      const r = img.getBoundingClientRect();
      if (r.width < 6) continue;
      push({ kind: 'img', id: `img:${(img.getAttribute('src') || '').split('?')[0].split('/').pop()}`, size: `${Math.round(r.width)}x${Math.round(r.height)}`, alt: clean(img.alt) });
    }
    for (const i of Array.from(root.querySelectorAll('i[class*="icon" i], span[class*="icon" i], [class*="material-icons" i], [class^="fa-" i], [class*=" fa-" i], [class*="bi-" i]'))) {
      if (!vis(i)) continue;
      push({ kind: 'font', id: `font:${clean(i.className).slice(0, 40)}`, glyph: clean(i.textContent).slice(0, 24) });
    }
    const lead = clean(root.textContent).match(/^[←-⯿✀-➿\u{1F300}-\u{1FAFF}]/u);
    if (lead) push({ kind: 'glyph', id: `glyph:${lead[0]}`, glyph: lead[0] });
    return out;
  };
  const tokens = (el) => {
    const cs = getComputedStyle(el);
    const bg = solidBg(el);
    const bw = parseFloat(cs.borderTopWidth) || 0;
    const ow = parseFloat(cs.outlineWidth) || 0;
    return {
      colors: {
        text: cs.color,
        background: bg.value,
        ...(bw > 0 && cs.borderTopStyle !== 'none' && { border: cs.borderTopColor }),
        ...(ow > 0 && cs.outlineStyle !== 'none' && { outline: cs.outlineColor }),
      },
      type: { family: clean(cs.fontFamily.split(',')[0]).replace(/^["']|["']$/g, ''), size: cs.fontSize, weight: cs.fontWeight, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing },
      shape: {
        radius: cs.borderTopLeftRadius, shadow: cs.boxShadow, borderWidth: cs.borderTopWidth,
        ...(ow > 0 && cs.outlineStyle !== 'none' && { outlineWidth: cs.outlineWidth, outlineOffset: cs.outlineOffset }),
        opacity: cs.opacity, cursor: cs.cursor,
      },
      icons: icons(el),
    };
  };
  const rect = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
  const cssPath = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && parts.length < 3; n = n.parentElement) {
      let p = n.tagName.toLowerCase();
      if (n.id) { parts.unshift(`${p}#${n.id}`); break; }
      const cls = typeof n.className === 'string' ? n.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
      if (cls.length) p += '.' + cls.join('.');
      parts.unshift(p);
    }
    return parts.join(' > ');
  };
  window.__dlEdge = { vis, clean, tokens, icons, rect, cssPath, hash };
}

// Runs before any page script: no form can be submitted from the page.
function submitGuard() {
  window.__dlBlockedSubmits = 0;
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); window.__dlBlockedSubmits++; };
  window.addEventListener('submit', stop, true);
  try {
    HTMLFormElement.prototype.submit = function blocked() { window.__dlBlockedSubmits++; };
    HTMLFormElement.prototype.requestSubmit = function blocked() { window.__dlBlockedSubmits++; };
  } catch { /* frozen prototype: the network layer still holds */ }
}

const NOT_FOUND_HINT = /(404|not found|doesn.t exist|does not exist|can.t (find|be found)|couldn.t (find|be found)|cannot be found|no longer (exist|available)|page (is )?(missing|gone)|nothing (here|to see)|(you.re|are you|got) lost)/i;

// Probes for a 404 page, in order. Many sites answer an unknown top-level path
// with something else (vercel.com and linear.app treat it as a team or
// workspace and show a sign-in page, notion.so sends it to the app), while
// their content sections have a real 404 page; so a few common sections are
// tried after the root.
export const NOT_FOUND_SECTIONS = Object.freeze(['', 'docs', 'help', 'blog']);

/** The probe URLs for a site, root first. */
export function notFoundProbes(url, token = Math.random().toString(36).slice(2, 10), sections = NOT_FOUND_SECTIONS) {
  const origin = new URL(url).origin;
  return sections.map((s) => `${origin}/${s ? `${s}/` : ''}designlang-404-${token}`);
}

/**
 * Is what a probe landed on a not-found page? `p` is { status, finalUrl,
 * target, title, heading, text }. Returns { kind } ('http-404', 'error-page',
 * 'soft-404') or { reason } when it is not.
 */
export function judgeNotFound(p) {
  const status = Number(p.status) || 0;
  let final;
  let target;
  try { final = new URL(p.finalUrl || p.target); target = new URL(p.target); } catch { return { reason: 'unreadable address' }; }
  const moved = final.href.split('#')[0] !== target.href.split('#')[0];
  const signal = `${p.title || ''} ${p.heading || ''} ${String(p.text || '').slice(0, 300)}`;
  const hinted = NOT_FOUND_HINT.test(signal);
  if (moved) {
    // A redirect is fine when it lands on the site's own not-found page
    // (airbnb.com sends every unknown path to /404).
    if (AUTH_OR_PAY_PATH.test(final.pathname)) return { reason: 'unknown paths redirect to a sign-in page' };
    if (final.pathname === '/' || final.pathname === '') return { reason: 'unknown paths redirect to the home page' };
    if (status === 404 || status === 410) return { kind: 'http-404' };
    if (hinted) return { kind: 'soft-404' };
    return { reason: 'unknown paths redirect to another page' };
  }
  if (status === 404 || status === 410) return { kind: 'http-404' };
  if (status >= 500) return { kind: 'error-page' };
  if (hinted) return { kind: 'soft-404' };
  if (/\b(log ?in|sign ?in)\b/i.test(`${p.title || ''} ${p.heading || ''}`)) return { reason: 'unknown paths show a sign-in page' };
  return { reason: 'unknown paths serve a normal page with no "not found" message' };
}

function readNotFound() {
  const E = window.__dlEdge;
  const text = E.clean((document.body || {}).innerText).slice(0, 4000);
  const main = document.querySelector('main') || document.body;
  // The page's own heading, not a cookie banner's or a logo's: an h1 first,
  // and one that says "not found" over one that does not.
  const banner = (el) => !!el.closest('[class*="cookie" i], [id*="cookie" i], [class*="consent" i], [id*="consent" i], [aria-label*="cookie" i], [role="dialog"], body > header, header[role="banner"], nav');
  const HINT = /(404|not found|doesn.t exist|does not exist|can.t (find|be found)|couldn.t (find|be found)|cannot be found|no longer|missing|gone|lost|oops)/i;
  const heads = Array.from(document.querySelectorAll('h1, h2, h3, [class*="title" i]'))
    .filter((h) => E.vis(h) && E.clean(h.textContent) && !banner(h) && !h.querySelector('img, svg:only-child') && E.clean(h.textContent).length < 160);
  // A page whose only "not found" words are in its title or an image (github.com
  // draws its 404 as a picture, and its first heading is a footer's) is named
  // by its title, not by whatever heading comes first.
  const hinted = heads.find((h) => HINT.test(E.clean(h.textContent)));
  const titleSays = HINT.test(document.title) ? E.clean(document.title.split(/\s[·|–-]\s/)[0]) : '';
  const heading = hinted || heads.find((h) => h.tagName === 'H1') || (titleSays ? null : heads[0]);
  const action = Array.from(main.querySelectorAll('a[href], button')).find((a) => E.vis(a) && E.clean(a.textContent).length > 1 && E.clean(a.textContent).length < 40);
  const art = Array.from(main.querySelectorAll('svg, img, picture, canvas')).filter((x) => E.vis(x)).sort((a, b) => (b.getBoundingClientRect().width * b.getBoundingClientRect().height) - (a.getBoundingClientRect().width * a.getBoundingClientRect().height))[0];
  const paragraph = Array.from(main.querySelectorAll('p')).find((p) => E.vis(p) && E.clean(p.textContent).length > 8);
  return {
    title: document.title,
    heading: heading ? E.clean(heading.textContent).slice(0, 140) : titleSays.slice(0, 140),
    text: E.clean(paragraph ? paragraph.textContent : '').slice(0, 220),
    hintText: text.slice(0, 600),
    action: action ? E.clean(action.textContent).slice(0, 40) : '',
    parts: {
      page: E.tokens(document.body),
      ...(heading && { heading: E.tokens(heading) }),
      ...(paragraph && { text: E.tokens(paragraph) }),
      ...(action && { action: E.tokens(action) }),
      ...(art && { art: E.tokens(art) }),
    },
    links: document.querySelectorAll('a[href]').length,
  };
}

function collectFields(attr) {
  const E = window.__dlEdge;
  const forms = new Map();
  const rows = [];
  const label = (el) => {
    const id = el.id;
    const explicit = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
    const wrap = el.closest('label');
    return E.clean((explicit || wrap || {}).textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.name || '').slice(0, 60);
  };
  let n = 0;
  for (const el of document.querySelectorAll('input, textarea, select')) {
    if (n >= 40) break;
    const tag = el.tagName.toLowerCase();
    const form = el.form;
    if (form && !forms.has(form)) forms.set(form, forms.size);
    const type = tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : tag;
    // A label ending in * marks a required field on forms that validate in
    // script rather than with the required attribute.
    const starred = /\*\s*$/.test(label(el));
    const hasRules = el.required || el.getAttribute('aria-required') === 'true' || !!el.getAttribute('pattern') || starred
      || !!el.getAttribute('minlength') || ['email', 'url', 'number', 'tel'].includes(type) || el.hasAttribute('min') || el.hasAttribute('max');
    el.setAttribute(attr, String(n));
    rows.push({
      i: n, tag, type, name: el.getAttribute('name') || '', id: el.id || '', label: label(el),
      autocomplete: el.getAttribute('autocomplete') || '', required: !!(el.required || el.getAttribute('aria-required') === 'true'),
      pattern: el.getAttribute('pattern') || '', minLength: el.getAttribute('minlength') || '', min: el.getAttribute('min') || '', max: el.getAttribute('max') || '',
      disabled: !!el.disabled, readOnly: !!el.readOnly, visible: E.vis(el), hasRules,
      form: form ? forms.get(form) : -1,
      formAction: form ? (form.getAttribute('action') || '') : '',
      formHasPassword: form ? !!form.querySelector('input[type="password"]') : false,
      formHasCard: form ? !!form.querySelector('input[autocomplete^="cc-"], input[name*="card" i], input[name*="cvc" i]') : false,
    });
    n++;
  }
  return rows;
}

function readField({ sel, known }) {
  const E = window.__dlEdge;
  const el = document.querySelector(sel);
  if (!el) return null;
  const v = el.validity;
  const ids = [el.getAttribute('aria-describedby'), el.getAttribute('aria-errormessage')].filter(Boolean).join(' ').split(/\s+/).filter(Boolean);
  const cands = [];
  for (const id of ids) { const m = document.getElementById(id); if (m) cands.push({ m, source: 'aria' }); }
  let scope = el.parentElement;
  for (let up = 0; up < 3 && scope && scope.tagName !== 'FORM' && scope.tagName !== 'BODY'; up++, scope = scope.parentElement) {
    for (const m of scope.querySelectorAll('[role="alert"], [aria-live], [class*="error" i], [class*="invalid" i], [class*="help" i], [class*="hint" i], [class*="message" i], [data-error], [id*="error" i]')) {
      if (m !== el && !m.contains(el) && !el.contains(m)) cands.push({ m, source: m.getAttribute('role') === 'alert' ? 'role-alert' : 'class' });
    }
    if (cands.some((c) => E.vis(c.m) && E.clean(c.m.textContent))) break;
  }
  let msg = null;
  for (const c of cands) {
    const text = E.clean(c.m.textContent);
    if (!text || text.length > 200 || !E.vis(c.m)) continue;
    msg = { el: c.m, text, source: c.source, isNew: !known.includes(text) };
    if (msg.isNew) break;
  }
  let userInvalid = false;
  try { userInvalid = el.matches(':user-invalid'); } catch { /* older Chromium */ }
  const invalidNow = el.getAttribute('aria-invalid') === 'true' || userInvalid || (el.matches(':invalid') && !!msg);
  return {
    value: el.value,
    valid: v.valid,
    flags: Object.keys(Object.getPrototypeOf(v)).filter((k) => k !== 'valid' && v[k] === true),
    native: el.validationMessage || '',
    ariaInvalid: el.getAttribute('aria-invalid') || '',
    invalidNow,
    field: E.tokens(el),
    message: msg ? { text: msg.text, source: msg.source, isNew: msg.isNew, tokens: E.tokens(msg.el), rect: E.rect(msg.el) } : null,
    fieldRect: E.rect(el),
    formRect: el.closest('form') ? E.rect(el.closest('form')) : null,
    activeIsField: document.activeElement === el,
  };
}

function findEmpty({ max }) {
  const E = window.__dlEdge;
  const PATTERN = /^(no |nothing|there (are|is) no|you (have|don.t have|haven.t)|couldn.t find|we couldn.t|empty|no results|no .{1,40} (found|yet|available|here))/i;
  const found = [];
  const seen = new Set();
  const consider = (el, container) => {
    if (found.length >= max || !E.vis(el)) return;
    const text = E.clean(el.textContent);
    if (!text || text.length > 160) return;
    if (el.closest('nav, footer, header[role="banner"], [role="alert"], [class*="toast" i]')) return;
    const key = text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    const box = container || el;
    const cta = Array.from(box.querySelectorAll('a[href], button')).find((a) => E.vis(a) && E.clean(a.textContent).length > 1 && E.clean(a.textContent).length < 40);
    found.push({
      text, selector: E.cssPath(box), cta: cta ? E.clean(cta.textContent) : '',
      tokens: E.tokens(box), heading: E.tokens(el), rect: E.rect(box), hasArt: !!box.querySelector('svg, img, picture'),
    });
  };
  for (const box of document.querySelectorAll('[class*="empty" i], [data-empty], [class*="no-results" i], [class*="noresults" i], [class*="zero-state" i], [class*="blank-slate" i], [class*="nodata" i], [class*="no-data" i]')) {
    const label = Array.from(box.querySelectorAll('h1, h2, h3, h4, p, span, div')).find((e) => E.vis(e) && E.clean(e.textContent) && E.clean(e.textContent).length <= 160 && !e.querySelector('h1, h2, h3, h4, p, div')) || box;
    consider(label, box);
  }
  for (const el of document.querySelectorAll('h2, h3, h4, p, div, span, li')) {
    if (found.length >= max) break;
    if (el.children.length > 2) continue;
    const text = E.clean(el.textContent);
    if (text.length < 6 || text.length > 120 || !PATTERN.test(text)) continue;
    const parent = el.parentElement;
    const container = parent && parent.children.length <= 6 && parent.getBoundingClientRect().height < window.innerHeight ? parent : el;
    consider(el, container);
  }
  return found;
}

function findSkeletons() {
  const E = window.__dlEdge;
  const SEL = '[class*="skeleton" i], [class*="shimmer" i], [class*="placeholder" i]:not(input):not(textarea):not(select), [aria-busy="true"], [data-loading="true"], [data-state="loading"], .animate-pulse, [class*="spinner" i], [class*="loader" i], [role="progressbar"], [class*="loading" i]:not(html):not(body)';
  const groups = new Map();
  for (const el of document.querySelectorAll(SEL)) {
    if (!E.vis(el)) continue;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).find((c) => /skeleton|shimmer|placeholder|pulse|spinner|loader|loading/i.test(c)) : '';
    const key = cls ? `.${cls}` : (el.getAttribute('aria-busy') === 'true' ? '[aria-busy]' : el.getAttribute('role') ? `[role=${el.getAttribute('role')}]` : el.tagName.toLowerCase());
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(el);
  }
  return [...groups.entries()].slice(0, 8).map(([selector, els]) => {
    const el = els[0];
    const cs = getComputedStyle(el);
    const kind = /spinner|loader|progressbar/i.test(selector) ? 'spinner' : 'skeleton';
    return {
      selector, kind, count: els.length, rect: E.rect(el), tokens: E.tokens(el),
      motion: {
        animation: cs.animationName !== 'none' ? `${cs.animationName} ${cs.animationDuration} ${cs.animationTimingFunction}` : '',
        gradient: cs.backgroundImage.includes('gradient'),
      },
    };
  });
}

function findControls({ max }) {
  const E = window.__dlEdge;
  const SEL = 'button, input, select, textarea, a[role="button"], [role="button"], [role="tab"], [role="switch"], [role="checkbox"]';
  const out = [];
  const key = (el) => `${el.tagName}|${el.getAttribute('type') || ''}`;
  for (const el of document.querySelectorAll(SEL)) {
    if (out.length >= max) break;
    const kind = el.disabled || el.getAttribute('aria-disabled') === 'true' ? 'disabled' : (el.readOnly || el.getAttribute('aria-readonly') === 'true' ? 'readonly' : null);
    if (!kind || !E.vis(el)) continue;
    const base = Array.from(document.querySelectorAll(el.tagName.toLowerCase() + (el.getAttribute('type') ? `[type="${el.getAttribute('type')}"]` : '')))
      .find((o) => o !== el && E.vis(o) && key(o) === key(el) && !o.disabled && !o.readOnly && o.getAttribute('aria-disabled') !== 'true');
    out.push({
      kind, tag: el.tagName.toLowerCase(), type: el.getAttribute('type') || '', selector: E.cssPath(el),
      label: E.clean(el.textContent || el.value || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').slice(0, 40),
      tokens: E.tokens(el), baseline: base ? E.tokens(base) : null, rect: E.rect(el),
    });
  }
  return out;
}

function toastSnapshot() {
  const E = window.__dlEdge;
  const SEL = '[role="alert"], [role="status"], [aria-live="assertive"], [aria-live="polite"], [class*="toast" i], [class*="snackbar" i], [class*="notification" i], [class*="flash" i], [class*="banner" i][class*="error" i], [class*="alert" i]';
  const out = [];
  for (const el of document.querySelectorAll(SEL)) {
    if (!E.vis(el)) continue;
    const text = E.clean(el.textContent);
    if (!text || text.length > 240) continue;
    if (el.querySelector(SEL)) continue;
    out.push({ text, role: el.getAttribute('role') || '', selector: E.cssPath(el), tokens: E.tokens(el), rect: E.rect(el) });
  }
  return out;
}

const TOAST_LABEL = /\b(retry|try again|refresh|reload|load more|show more|see more|view more|copy|search)\b/i;

function collectToastTriggers({ attr, label }) {
  const wanted = new RegExp(label, 'i');
  const E = window.__dlEdge;
  const rows = [];
  let n = 0;
  for (const el of document.querySelectorAll('button, [role="button"]')) {
    if (n >= 30) break;
    if (!E.vis(el)) continue;
    const text = E.clean(el.textContent).slice(0, 60);
    if (!wanted.test(`${text} ${el.getAttribute('aria-label') || ''}`)) continue;
    el.setAttribute(attr, String(n));
    const tag = el.tagName.toLowerCase();
    rows.push({
      i: n, tag, role: el.getAttribute('role') || '', type: el.getAttribute('type') || '', href: '', target: '', download: null,
      text, ariaLabel: el.getAttribute('aria-label') || '', title: el.getAttribute('title') || '',
      disabled: !!el.disabled || el.getAttribute('aria-disabled') === 'true',
      inForm: !!el.closest('form'), hasFormAction: el.hasAttribute('formaction'), editable: el.isContentEditable,
    });
    n++;
  }
  return rows;
}
/* eslint-enable no-undef */

// ---- browser: the capture -----------------------------------------------------

const FIELD_ATTR = 'data-dl-ef';
const TRIG_ATTR = 'data-dl-et';

function clipFor(rects, vp, pad = 20) {
  const list = rects.filter(Boolean);
  if (!list.length) return null;
  const x0 = Math.max(0, Math.min(...list.map((r) => r.x)) - pad);
  const y0 = Math.max(0, Math.min(...list.map((r) => r.y)) - pad);
  const x1 = Math.min(vp.width, Math.max(...list.map((r) => r.x + r.w)) + pad);
  const y1 = Math.min(vp.height, Math.max(...list.map((r) => r.y + r.h)) + pad);
  const clip = { x: x0, y: y0, width: x1 - x0, height: Math.min(y1 - y0, 520) };
  return clip.width > 16 && clip.height > 16 ? clip : null;
}

async function shoot(page, outDir, shots, limits, name, clip) {
  if (!outDir || shots.count >= limits.maxShots) return null;
  try {
    const file = `${name}.jpg`;
    await page.screenshot({ path: join(outDir, file), type: 'jpeg', quality: 72, ...(clip && { clip }), scale: 'css' });
    shots.count++;
    return `edge/${file}`;
  } catch { return null; }
}

const slug = (s) => String(s || 'x').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'x';

async function probeNotFound(context, target, ctx) {
  const { counters } = ctx;
  const page = await context.newPage();
  try {
    await installSafetyNets(page, target, counters);
    let status = 0;
    try {
      const resp = await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 15_000 });
      status = resp ? resp.status() : 0;
    } catch (err) {
      return { done: { url: target, reason: 'the address could not be read', detail: String(err?.message || err).split('\n')[0].slice(0, 100) } };
    }
    await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
    await page.evaluate(() => document.fonts.ready).catch(() => {});
    await dismissConsent(page).catch(() => null);
    const read = await page.evaluate(readNotFound);
    const verdict = judgeNotFound({ status, finalUrl: page.url(), target, title: read.title, heading: read.heading, text: read.hintText });
    const finalUrl = page.url();
    if (!verdict.kind) return { done: { url: target, finalUrl, status, reason: verdict.reason } };
    const { hintText, ...rest } = read;
    void hintText;
    const shot = await shoot(page, ctx.outDir, ctx.shots, ctx.limits, 'not-found', null);
    return { done: { captured: true, url: target, ...(finalUrl !== target && { finalUrl }), status, kind: verdict.kind, ...rest, ...(shot && { shot }) } };
  } finally {
    await page.close().catch(() => {});
  }
}

// One context per probe: installSafetyNets closes any other page that opens
// in its context, so a second probe page in the same context was shut as soon
// as it opened.
async function captureNotFound(newContext, url, ctx) {
  const probes = [];
  const until = Date.now() + (ctx.limits.notFoundMs || 30_000);
  for (const target of notFoundProbes(url)) {
    if (probes.length && Date.now() > until) break;
    const context = await newContext();
    let done;
    try { ({ done } = await probeNotFound(context, target, ctx)); } finally { await context.close().catch(() => {}); }
    if (done.captured) return { ...done, ...(probes.length && { probes }) };
    probes.push({ url: done.url, ...(done.finalUrl && { finalUrl: done.finalUrl }), ...(done.status && { status: done.status }), reason: done.reason });
  }
  const last = probes[probes.length - 1] || {};
  return { captured: false, url: last.url, reason: probes[0]?.reason || last.reason, probes };
}

async function captureValidation(page, ctx, deadline) {
  const { outDir, shots, limits } = ctx;
  const rows = await page.evaluate(collectFields, FIELD_ATTR).catch(() => []);
  const plan = planFields(rows, { maxForms: limits.maxForms, maxFields: limits.maxFields });
  const fields = [];
  const vp = page.viewportSize();
  for (const f of plan.chosen) {
    if (Date.now() > deadline) { plan.skipped.push({ label: f.label, reason: 'time cap' }); continue; }
    const sel = `[${FIELD_ATTR}="${f.i}"]`;
    try {
      await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
      await page.locator(sel).scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {});
      const base = await page.evaluate(readField, { sel, known: [] });
      const known = base?.message ? [base.message.text] : [];
      if (!base) continue;
      await page.focus(sel, { timeout: 1500 });
      await page.waitForTimeout(120);
      const focus = await page.evaluate(readField, { sel, known });
      const messages = [];
      const seen = [...known];
      const note = (state, trigger, typed) => {
        const m = state?.message;
        if (!m || !m.isNew || !m.text || seen.includes(m.text)) return false;
        seen.push(m.text);
        messages.push({ trigger, ...(typed !== null && { typed }), text: m.text, source: m.source, tokens: m.tokens });
        return true;
      };
      const leave = async () => {
        await page.evaluate((s) => document.querySelector(s)?.blur(), sel);
        await page.waitForTimeout(260);
      };
      // Leave the empty field: required messages show here.
      await leave();
      let after = await page.evaluate(readField, { sel, known: seen });
      note(after, 'blur-empty', null);
      // Then type something that breaks the field's own rules and leave it again.
      const bad = invalidValueFor(f);
      let typedState = null;
      if (bad !== null) {
        await page.focus(sel, { timeout: 1500 });
        await page.fill(sel, bad, { timeout: 1500 }).catch(() => page.keyboard.type(bad));
        await leave();
        typedState = await page.evaluate(readField, { sel, known: seen });
        note(typedState, 'typed-invalid', bad);
      }
      // Fire the field's own `invalid` event (not a submit) for pages that listen to it.
      if (!messages.length) {
        await page.evaluate((s) => document.querySelector(s)?.checkValidity(), sel).catch(() => {});
        await page.waitForTimeout(160);
        const again = await page.evaluate(readField, { sel, known: seen });
        if (note(again, 'invalid-event', null)) after = again;
      }
      const last = typedState || after;
      const shownState = messages.length ? (messages[messages.length - 1].trigger === 'typed-invalid' ? typedState : after) : last;
      const native = last?.native || after?.native || '';
      const entry = {
        label: f.label || f.name || f.type, type: f.type, required: f.required, form: f.form,
        trigger: messages[0]?.trigger || (bad !== null ? 'typed-invalid' : 'blur-empty'),
        ...(bad !== null && { typed: bad }),
        states: {
          default: base.field,
          ...(focus && { focus: focus.field }),
          ...(shownState && (shownState.invalidNow || messages.length) && { invalid: shownState.field }),
        },
        flags: [...new Set([...(after?.flags || []), ...(typedState?.flags || [])])],
        messages,
        message: messages.length
          ? { text: messages[0].text, source: messages[0].source, tokens: messages[0].tokens }
          : (native ? { native } : null),
      };
      if (messages.length || entry.states.invalid) {
        const clip = clipFor([shownState?.fieldRect, shownState?.message?.rect], vp);
        const shot = clip ? await shoot(page, outDir, shots, limits, `validation-${fields.length + 1}-${slug(entry.label)}`, clip) : null;
        if (shot) entry.shot = shot;
      }
      fields.push(entry);
    } catch (err) {
      plan.skipped.push({ label: f.label, reason: `could not read: ${String(err?.message || err).split('\n')[0].slice(0, 70)}` });
    }
  }
  return { fields, skipped: plan.skipped.slice(0, 30), submitsBlocked: await page.evaluate(() => window.__dlBlockedSubmits || 0).catch(() => 0) };
}

const FORM_LINK = /\b(contact( us| sales)?|talk to (sales|us)|get in touch|request (a )?demo|book (a )?demo|newsletter|subscribe|feedback)\b/i;

/* eslint-disable no-undef */
function findFormLink({ pattern, avoid }) {
  const want = new RegExp(pattern, 'i');
  const bad = new RegExp(avoid, 'i');
  for (const a of document.querySelectorAll('a[href]')) {
    let u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch { continue; }
    if (u.origin !== location.origin || u.pathname === location.pathname || bad.test(u.pathname)) continue;
    const text = `${(a.textContent || '').replace(/\s+/g, ' ').trim()} ${a.getAttribute('aria-label') || ''} ${u.pathname.replace(/[-_/]/g, ' ')}`;
    if (want.test(text)) return u.href.split('#')[0];
  }
  return null;
}
/* eslint-enable no-undef */

/**
 * A home page often has no form with rules. The site's contact, demo or
 * newsletter page usually does: find a same-origin link to one (never a
 * sign-in, sign-up or payment path) and read its validation the same way.
 */
async function captureValidationElsewhere(session, fresh, home, ctx, deadline) {
  const link = await home.evaluate(findFormLink, { pattern: FORM_LINK.source, avoid: AUTH_OR_PAY_PATH.source }).catch(() => null);
  if (!link) return null;
  const c = await fresh();
  try {
    const page = await c.newPage();
    await installSafetyNets(page, link, ctx.counters);
    await loadAndSettle(page, link, { gotoTimeoutMs: 15_000, idleMs: 3000 });
    await dismissConsent(page).catch(() => null);
    await page.waitForTimeout(300);
    const v = await captureValidation(page, ctx, deadline);
    ctx.counters.writesBlocked = (ctx.counters.writesBlocked || 0) + await page.evaluate(() => window.__dlWritesBlocked || 0).catch(() => 0);
    return { ...v, page: page.url() };
  } finally {
    await c.close().catch(() => {});
  }
}

const SEARCH_INPUT = 'input[type="search"], input[role="searchbox"], input[name="q"], input[name="query"], input[name="search"], input[placeholder*="search" i]';

async function captureEmpty(page, ctx) {
  const { outDir, shots, limits } = ctx;
  const vp = page.viewportSize();
  let list = await page.evaluate(findEmpty, { max: limits.maxEmpty }).catch(() => []);
  let provoked = false;
  if (!list.length) {
    // A search box that filters as you type: ask it for something that cannot exist.
    const rows = await page.evaluate(collectFields, FIELD_ATTR).catch(() => []);
    const searchIdx = await page.evaluate(({ sel, attr }) => {
      const el = Array.from(document.querySelectorAll(sel)).find((e) => !e.disabled && !e.readOnly && e.getBoundingClientRect().width > 20 && e.getAttribute(attr) !== null);
      return el ? el.getAttribute(attr) : null;
    }, { sel: SEARCH_INPUT, attr: FIELD_ATTR }).catch(() => null);
    const row = rows.find((r) => String(r.i) === String(searchIdx));
    if (row && isSafeEdgeField({ ...row, hasRules: true }).ok) {
      const sel = `[${FIELD_ATTR}="${row.i}"]`;
      try {
        await page.fill(sel, 'zzqx-no-such-thing-9137', { timeout: 1500 });
        await page.waitForTimeout(900);
        list = await page.evaluate(findEmpty, { max: limits.maxEmpty }).catch(() => []);
        provoked = list.length > 0;
        if (!list.length) await page.fill(sel, '', { timeout: 1500 }).catch(() => {});
      } catch { /* leave it */ }
    }
  }
  const out = [];
  for (const e of list) {
    const clip = clipFor([e.rect], vp);
    const shot = clip && out.length < 3 ? await shoot(page, outDir, shots, limits, `empty-${out.length + 1}`, clip) : null;
    out.push({ ...e, provoked, ...(shot && { shot }) });
  }
  return out;
}

async function captureLoading(context, url, ctx) {
  const { counters, outDir, shots, limits } = ctx;
  const page = await context.newPage();
  let cdp = null;
  try {
    await installSafetyNets(page, url, counters);
    // Hold back data requests a little longer than the page itself, which is
    // what leaves the skeletons on screen long enough to see.
    await page.route('**/*', async (route) => {
      const t = route.request().resourceType();
      if (t === 'fetch' || t === 'xhr') await new Promise((r) => setTimeout(r, 1800));
      await route.fallback().catch(() => {});
    });
    cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 450, downloadThroughput: 90 * 1024, uploadThroughput: 90 * 1024 });
    page.goto(url, { waitUntil: 'commit', timeout: 20_000 }).catch(() => {});
    let groups = [];
    let shot = null;
    for (let i = 0; i < limits.loadingSamples; i++) {
      await page.waitForTimeout(limits.loadingSampleMs);
      groups = await page.evaluate(findSkeletons).catch(() => []);
      if (groups.length) {
        const clip = clipFor([groups[0].rect], page.viewportSize(), 60);
        shot = await shoot(page, outDir, shots, limits, 'loading', clip);
        break;
      }
    }
    return {
      throttled: true, network: { latencyMs: 450, downKBps: 90, dataDelayMs: 1800 },
      groups: groups.slice(0, limits.maxSkeletonGroups), ...(shot && { shot }),
    };
  } finally {
    try { await cdp?.detach(); } catch { /* closed */ }
    await page.close().catch(() => {});
  }
}

async function captureToasts(page, ctx, url) {
  const { outDir, shots, limits } = ctx;
  const skipped = [];
  const toasts = [];
  const rows = await page.evaluate(collectToastTriggers, { attr: TRIG_ATTR, label: TOAST_LABEL.source }).catch(() => []);
  const chosen = [];
  for (const r of rows) {
    const v = isSafeTrigger(r, { pageUrl: url, action: 'click' });
    if (!v.ok) { skipped.push({ label: r.text, reason: v.reason }); continue; }
    if (chosen.length < limits.maxToastTriggers) chosen.push(r);
  }
  if (!chosen.length) return { toasts, skipped };
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('Network.enable');
    // Offline, so whatever a press asks the network for fails and the page shows its error.
    await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    const vp = page.viewportSize();
    for (const trig of chosen) {
      const before = new Set((await page.evaluate(toastSnapshot).catch(() => [])).map((t) => t.text));
      try {
        await page.click(`[${TRIG_ATTR}="${trig.i}"]`, { timeout: 1500, noWaitAfter: true });
        await page.waitForTimeout(800);
        const now = await page.evaluate(toastSnapshot).catch(() => []);
        const fresh = now.find((t) => !before.has(t.text));
        if (!fresh) { skipped.push({ label: trig.text, reason: 'no message appeared' }); continue; }
        const isError = /(error|fail|wrong|offline|network|couldn.t|unable|try again|not (available|connected))/i.test(fresh.text) || /alert/.test(fresh.role);
        const clip = clipFor([fresh.rect], vp);
        const shot = clip && toasts.length < 3 ? await shoot(page, outDir, shots, limits, `toast-${toasts.length + 1}`, clip) : null;
        toasts.push({ trigger: trig.text, kind: isError ? 'error' : 'status', text: fresh.text, role: fresh.role, selector: fresh.selector, tokens: fresh.tokens, ...(shot && { shot }) });
      } catch (err) {
        skipped.push({ label: trig.text, reason: `could not press: ${String(err?.message || err).split('\n')[0].slice(0, 70)}` });
      }
    }
  } finally {
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }).catch(() => {});
    try { await cdp.detach(); } catch { /* closed */ }
  }
  return { toasts, skipped };
}

/**
 * Capture the edge states of a page.
 * @param url
 * @param options  session options plus outDir and limits.
 */
export async function captureEdgeStates(url, options = {}) {
  const limits = { ...EDGE_LIMITS, ...(options.limits || {}) };
  const outDir = options.outDir ? join(options.outDir, 'edge') : null;
  if (outDir) mkdirSync(outDir, { recursive: true });
  const started = Date.now();
  const counters = { blockedRequests: 0, writesBlocked: 0, blockedNavigations: 0, dialogsDismissed: 0, popupsClosed: 0 };
  const shots = { count: 0 };
  const ctx = { counters, outDir, shots, limits };
  const errors = [];
  const out = { notFound: null, validation: { fields: [], skipped: [], submitsBlocked: 0 }, loading: null, empty: [], toasts: [], toastSkipped: [], controls: { disabled: [], readonly: [] } };

  const part = async (name, fn) => {
    if (Date.now() - started > limits.totalMs) { errors.push({ part: name, error: 'time cap' }); return undefined; }
    try { return await fn(); } catch (err) {
      errors.push({ part: name, error: String(err?.message || err).split('\n')[0].slice(0, 160) });
      return undefined;
    }
  };

  const session = await openSession({ ...options, url });
  try {
    // One browser context per part. installSafetyNets closes any other page that
    // opens in its context (popups), so parts must not share one.
    const fresh = async () => {
      const c = await session.newContext({ viewport: { width: 1280, height: 800 }, ...(options.userAgent && { userAgent: options.userAgent }) });
      await c.addInitScript(submitGuard);
      await c.addInitScript(installHelpers);
      return c;
    };

    out.notFound = (await part('notFound', () => captureNotFound(fresh, url, ctx))) ?? null;
    out.loading = (await part('loading', async () => {
      const c = await fresh();
      try { return await captureLoading(c, url, ctx); } finally { await c.close().catch(() => {}); }
    })) ?? null;

    const context = await fresh();
    const page = await context.newPage();

    const nets = await installSafetyNets(page, url, counters, { initialRedirects: 2 });
    await loadAndSettle(page, url);
    await dismissConsent(page).catch(() => null);
    await page.waitForTimeout(300);
    nets.loaded();

    const validation = await part('validation', () => captureValidation(page, ctx, Date.now() + limits.validationMs));
    if (validation) out.validation = validation;
    const empty = await part('empty', () => captureEmpty(page, ctx));
    if (empty) out.empty = empty;
    const controls = await part('controls', async () => {
      const list = await page.evaluate(findControls, { max: limits.maxControls });
      const withChanges = list.map((c) => ({ ...c, changes: diffTokens(c.baseline, c.tokens) }));
      return { disabled: withChanges.filter((c) => c.kind === 'disabled'), readonly: withChanges.filter((c) => c.kind === 'readonly') };
    });
    if (controls) out.controls = controls;
    const toast = await part('toasts', () => captureToasts(page, ctx, url));
    if (toast) { out.toasts = toast.toasts; out.toastSkipped = toast.skipped; }
    out.validation.submitsBlocked = Math.max(out.validation.submitsBlocked || 0, await page.evaluate(() => window.__dlBlockedSubmits || 0).catch(() => 0));
    counters.writesBlocked = (counters.writesBlocked || 0) + await page.evaluate(() => window.__dlWritesBlocked || 0).catch(() => 0);
    const shown = (v) => (v?.fields || []).some((f) => f.message?.text || f.message?.native || f.states?.invalid);
    if (!shown(out.validation) && Date.now() - started < limits.totalMs - 15_000) {
      const other = await part('validation', () => captureValidationElsewhere(session, fresh, page, ctx, Date.now() + limits.validationMs));
      if (other && shown(other)) out.validation = { ...other, submitsBlocked: Math.max(other.submitsBlocked || 0, out.validation.submitsBlocked || 0), skippedHome: out.validation.skipped };
    }
    await context.close().catch(() => {});
  } finally {
    await session.close();
  }

  const result = {
    version: 1,
    url,
    capturedAt: new Date().toISOString(),
    ...out,
    usage: { ...counters, submitsBlocked: out.validation.submitsBlocked || 0, shots: shots.count, ms: Date.now() - started },
    errors,
  };
  result.tokens = summarizeEdgeTokens(result);
  result.counts = edgeCounts(result);
  return result;
}
