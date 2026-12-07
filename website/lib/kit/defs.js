// Component definitions: what the kit is made of.
//
// A definition is plain data, never code. The structure of each component
// (its element, its named parts, the sample markup) is fixed in KINDS below;
// the only things that vary are declarations (see decl.js), variant and size
// names, and which states have their own look. The model proposes definitions,
// the extractor measures them, and both go through sanitizeDef.
//
// From one definition this file produces the CSS used by the live preview and
// the fidelity render, and tw.js produces the Tailwind classes and React code
// that ship in the ZIP. They read the same data, so they cannot drift apart.

import { sanitizeDecl, declToCss } from './decl.js';

export const KIND_ORDER = ['button', 'input', 'card', 'badge', 'nav', 'hero', 'section'];

export const KINDS = {
  button: { label: 'Button', tag: 'button', variants: true, sizes: true, inline: true, parts: {} },
  input: { label: 'Input', tag: 'input', inline: true, parts: {} },
  card: { label: 'Card', tag: 'div', parts: { header: 'div', title: 'h3', description: 'p', content: 'div', footer: 'div' } },
  badge: { label: 'Badge', tag: 'span', variants: true, inline: true, parts: {} },
  nav: { label: 'Nav', tag: 'nav', parts: { brand: 'a', list: 'ul', link: 'a', action: 'a' } },
  hero: { label: 'Hero', tag: 'section', parts: { inner: 'div', eyebrow: 'p', heading: 'h1', subheading: 'p', actions: 'div' } },
  section: { label: 'Section', tag: 'section', parts: { inner: 'div', heading: 'h2', subheading: 'p', grid: 'div', item: 'div', itemTitle: 'h3', itemText: 'p' } },
};

const NAME = /^[a-z][a-z0-9-]{0,14}$/;
const MAX_VARIANTS = 8;
const MAX_SIZES = 5;
const STATES = ['hover', 'focus', 'disabled'];

export const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

// var(--x) references in a value that are not in the allowed set.
function unknownVars(value, allowed) {
  if (!allowed) return false;
  for (const m of String(value).matchAll(/var\((--[a-z0-9-]+)\)/g)) if (!allowed.has(m[1])) return true;
  return false;
}

function cleanDecl(input, ctx) {
  const { decl, dropped } = sanitizeDecl(input);
  for (const [k, v] of Object.entries(decl)) {
    if (unknownVars(v, ctx.allowedVars)) { delete decl[k]; dropped.push(k); }
  }
  ctx.dropped.push(...dropped);
  return decl;
}

function cleanStyled(input, ctx, states = STATES) {
  const out = { style: cleanDecl(input?.style, ctx) };
  for (const s of states) {
    const d = cleanDecl(input?.[s], ctx);
    if (Object.keys(d).length) out[s] = d;
  }
  return out;
}

function cleanNamed(input, max, ctx, states) {
  const out = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return out;
  for (const [name, v] of Object.entries(input)) {
    if (Object.keys(out).length >= max) break;
    if (!NAME.test(name)) { ctx.dropped.push('name'); continue; }
    out[name] = cleanStyled(v, ctx, states);
  }
  return out;
}

/**
 * A definition from untrusted input (a model reply, a stored row). Never
 * throws. { def, dropped } where dropped lists refused property names.
 * `allowedVars` is a Set of the CSS variables the kit defines.
 */
export function sanitizeDef(kind, input, { allowedVars = null } = {}) {
  const spec = KINDS[kind];
  const ctx = { allowedVars, dropped: [] };
  const src = input && typeof input === 'object' ? input : {};
  const def = cleanStyled(src, ctx);
  if (spec.variants) def.variants = cleanNamed(src.variants, MAX_VARIANTS, ctx, STATES);
  if (spec.sizes) def.sizes = cleanNamed(src.sizes, MAX_SIZES, ctx, []);
  if (spec.variants) {
    const first = Object.keys(def.variants)[0];
    def.defaultVariant = NAME.test(src.defaultVariant) && def.variants[src.defaultVariant] ? src.defaultVariant : first || null;
  }
  if (spec.sizes) {
    const first = Object.keys(def.sizes)[0];
    def.defaultSize = NAME.test(src.defaultSize) && def.sizes[src.defaultSize] ? src.defaultSize : first || null;
  }
  const parts = {};
  for (const name of Object.keys(spec.parts)) {
    const p = src.parts && typeof src.parts === 'object' ? src.parts[name] : null;
    parts[name] = cleanStyled(p, ctx, ['hover', 'focus']);
  }
  def.parts = parts;
  return { def, dropped: [...new Set(ctx.dropped)] };
}

// ── CSS ──────────────────────────────────────────────────────

const STATE_SELECTORS = {
  hover: (c) => [`${c}:hover`, `${c}.is-hover`],
  focus: (c) => [`${c}:focus-visible`, `${c}.is-focus`],
  disabled: (c) => [`${c}:disabled`, `${c}.is-disabled`],
};

function rules(selector, styled, states = STATES) {
  const out = [];
  const base = declToCss(styled?.style);
  if (base) out.push(`${selector}{${base}}`);
  for (const s of states) {
    const d = declToCss(styled?.[s]);
    if (d) out.push(`${STATE_SELECTORS[s](selector).join(',')}{${d}}`);
  }
  return out;
}

export function defToCss(kind, def) {
  const spec = KINDS[kind];
  const root = `.dl-${kind}`;
  const css = [];
  css.push(...rules(root, def));
  for (const [name, v] of Object.entries(def.variants || {})) css.push(...rules(`${root}.dl-${kind}--${name}`, v));
  for (const [name, v] of Object.entries(def.sizes || {})) css.push(...rules(`${root}.dl-${kind}--${name}`, v, []));
  for (const name of Object.keys(spec.parts)) {
    css.push(...rules(`${root}__${kebab(name)}`, def.parts?.[name], ['hover', 'focus']));
  }
  return css.join('\n');
}

// ── sample markup ────────────────────────────────────────────

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const DEFAULT_TEXT = {
  button: { label: 'Get started' },
  input: { placeholder: 'you@example.com' },
  badge: { label: 'New' },
  card: { title: 'Card title', description: 'A short description of what this card is about.', content: 'Card content goes here.', action: 'Continue' },
  nav: { brand: 'Brand', links: ['Product', 'Pricing', 'Docs'], action: 'Sign in' },
  hero: { eyebrow: 'Introducing', heading: 'A headline that states the point', subheading: 'One supporting sentence that says who it is for and why it matters.', actions: ['Get started', 'Learn more'] },
  section: { heading: 'Why teams choose it', subheading: 'Three reasons, in plain words.', items: [{ title: 'Fast', text: 'Short supporting text.' }, { title: 'Clear', text: 'Short supporting text.' }, { title: 'Yours', text: 'Short supporting text.' }] },
};

function clip(s, n = 80) {
  return String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
}

/** Text for a sample: the defaults with any of `texts` (already plain strings) laid over them. */
export function mergeText(kind, texts) {
  const base = DEFAULT_TEXT[kind];
  const t = texts && typeof texts === 'object' ? texts : {};
  const out = { ...base };
  for (const k of Object.keys(base)) {
    if (typeof base[k] === 'string' && clip(t[k])) out[k] = clip(t[k]);
    if (k === 'links' || k === 'actions') {
      const list = Array.isArray(t[k]) ? t[k].map((x) => clip(x, 30)).filter(Boolean).slice(0, 5) : [];
      if (list.length) out[k] = list;
    }
    if (k === 'items' && Array.isArray(t.items)) {
      const items = t.items.map((i) => ({ title: clip(i?.title, 40), text: clip(i?.text, 90) })).filter((i) => i.title || i.text).slice(0, 4);
      if (items.length) out[k] = items;
    }
  }
  return out;
}

// Which two button variants a hero or card uses: the default and the first
// one that looks like a secondary action.
export function pairedVariants(buttonDef) {
  const names = Object.keys(buttonDef?.variants || {});
  const first = buttonDef?.defaultVariant || names[0] || null;
  const second = ['outline', 'secondary', 'ghost'].find((n) => names.includes(n)) || names.find((n) => n !== first) || first;
  return [first, second];
}

function buttonHtml(buttonDef, index, label) {
  const [a, b] = pairedVariants(buttonDef);
  const v = index === 0 ? a : b;
  const size = buttonDef?.defaultSize;
  const cls = ['dl-button', v && buttonDef?.variants?.[v] ? `dl-button--${v}` : '', size && buttonDef?.sizes?.[size] ? `dl-button--${size}` : ''].filter(Boolean).join(' ');
  return `<button type="button" class="${cls}">${esc(label)}</button>`;
}

/**
 * The markup for one sample. state: 'hover' | 'focus' | 'disabled' | null.
 * Text is escaped; class names and structure are fixed here.
 */
export function sampleHtml(kind, def, { variant, size, state = null, texts = null, button = null } = {}) {
  const spec = KINDS[kind];
  const t = mergeText(kind, texts);
  // With real texts (the fidelity render) a part the source did not have is left out.
  const show = (key) => !texts || (Array.isArray(texts[key]) ? texts[key].length > 0 : !!texts[key]);
  const v = variant ?? def.defaultVariant;
  const s = size ?? def.defaultSize;
  const cls = [`dl-${kind}`];
  if (spec.variants && v && def.variants?.[v]) cls.push(`dl-${kind}--${v}`);
  if (spec.sizes && s && def.sizes?.[s]) cls.push(`dl-${kind}--${s}`);
  if (state === 'hover') cls.push('is-hover');
  if (state === 'focus') cls.push('is-focus');
  if (state === 'disabled') cls.push('is-disabled');
  const c = cls.join(' ');
  const dis = state === 'disabled' ? ' disabled' : '';
  const p = (name) => `dl-${kind}__${kebab(name)}`;
  switch (kind) {
    case 'button': return `<button type="button" class="${c}"${dis}>${esc(t.label)}</button>`;
    case 'input': return `<input class="${c}" placeholder="${esc(t.placeholder)}"${dis}>`;
    case 'badge': return `<span class="${c}">${esc(t.label)}</span>`;
    case 'card':
      return `<div class="${c}"><div class="${p('header')}"><h3 class="${p('title')}">${esc(t.title)}</h3><p class="${p('description')}">${esc(t.description)}</p></div>${show('content') ? `<div class="${p('content')}">${esc(t.content)}</div>` : ''}${show('action') ? `<div class="${p('footer')}">${buttonHtml(button, 0, t.action)}</div>` : ''}</div>`;
    case 'nav':
      return `<nav class="${c}"><a class="${p('brand')}" href="#">${esc(t.brand)}</a><ul class="${p('list')}">${t.links.map((l) => `<li><a class="${p('link')}" href="#">${esc(l)}</a></li>`).join('')}</ul>${show('action') ? `<a class="${p('action')}" href="#">${esc(t.action)}</a>` : ''}</nav>`;
    case 'hero':
      return `<section class="${c}"><div class="${p('inner')}">${show('eyebrow') ? `<p class="${p('eyebrow')}">${esc(t.eyebrow)}</p>` : ''}<h1 class="${p('heading')}">${esc(t.heading)}</h1>${show('subheading') ? `<p class="${p('subheading')}">${esc(t.subheading)}</p>` : ''}${show('actions') ? `<div class="${p('actions')}">${t.actions.map((a, i) => buttonHtml(button, i, a)).join('')}</div>` : ''}</div></section>`;
    case 'section':
      return `<section class="${c}"><div class="${p('inner')}"><h2 class="${p('heading')}">${esc(t.heading)}</h2>${show('subheading') ? `<p class="${p('subheading')}">${esc(t.subheading)}</p>` : ''}<div class="${p('grid')}">${t.items.map((i) => `<div class="${p('item')}"><h3 class="${p('item-title')}">${esc(i.title)}</h3><p class="${p('item-text')}">${esc(i.text)}</p></div>`).join('')}</div></div></section>`;
    default: return '';
  }
}

// The few elements inside a sample that are not named parts get a neutral
// reset, so they show the part styles and nothing else.
// It mirrors the parts of Tailwind's preflight that change how a component
// looks, so the preview and the built starter start from the same ground.
export const RESET_CSS = '*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;border:0 solid}html{line-height:1.5}h1,h2,h3{font-size:inherit;font-weight:inherit}ul{list-style:none}a{color:inherit;text-decoration:inherit}button,input{font:inherit;letter-spacing:inherit;color:inherit;border-radius:0;background-color:transparent}';
