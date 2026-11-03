// The deterministic starting point: definitions built straight from the spec,
// with no model involved. What was measured on the source site is used as is;
// what was not found there is derived from the tokens and flagged. The model
// is asked for its own version, the two are rendered and measured, and the
// better one wins (loop.js), so this is also the floor the kit never falls
// below.

import { sanitizeDef, KINDS } from './defs.js';

const px = (n) => `${Math.round(n * 100) / 100}px`;

function radiusOf(spec, index = 0, fallback = 8) {
  const list = spec.vars.filter((v) => v.name.startsWith('--radius-')).map((v) => parseFloat(v.value)).sort((a, b) => a - b);
  const n = list.length ? list[Math.min(index, list.length - 1)] : fallback;
  return list.includes(n) ? `var(--radius-${n})` : px(n);
}

function transitionOf(spec) {
  const ms = (spec.motion?.durations || []).find((d) => d >= 80 && d <= 600) || 150;
  return `background-color ${ms}ms ease`;
}

const c = (name) => `var(--color-${name})`;

function derivedButton(spec) {
  const r = radiusOf(spec, 1);
  return {
    style: {
      'display': 'inline-flex', 'align-items': 'center', 'justify-content': 'center', 'gap': '8px', 'white-space': 'nowrap',
      'font-family': 'var(--font-body)', 'font-size': '14px', 'font-weight': '500', 'line-height': '1', 'border-radius': r,
      'cursor': 'pointer', 'transition': transitionOf(spec),
    },
    focus: { 'outline-style': 'solid', 'outline-width': '2px', 'outline-offset': '2px', 'outline-color': c('ring') },
    disabled: { 'opacity': '0.5', 'pointer-events': 'none' },
    variants: {
      default: { style: { 'background-color': c('primary'), 'color': c('primary-foreground') }, hover: { 'opacity': '0.9' } },
      secondary: { style: { 'background-color': c('secondary'), 'color': c('secondary-foreground') }, hover: { 'opacity': '0.9' } },
      outline: { style: { 'background-color': 'transparent', 'color': c('foreground'), 'border-width': '1px', 'border-style': 'solid', 'border-color': c('border') }, hover: { 'background-color': c('muted') } },
      ghost: { style: { 'background-color': 'transparent', 'color': c('foreground') }, hover: { 'background-color': c('muted') } },
      destructive: { style: { 'background-color': c('destructive'), 'color': c('destructive-foreground') }, hover: { 'opacity': '0.9' } },
    },
    sizes: {
      sm: { style: { 'height': '36px', 'padding': '0 12px' } },
      default: { style: { 'height': '40px', 'padding': '0 16px' } },
      lg: { style: { 'height': '44px', 'padding': '0 32px', 'font-size': '16px' } },
    },
    defaultVariant: 'default',
    defaultSize: 'default',
  };
}

function buttonFromMeasured(spec, m) {
  const d = derivedButton(spec);
  const variants = {};
  for (const v of m.variants) {
    const { name, role, style, hover, focus, disabled } = v;
    // A measured hover wins; otherwise the same gentle fade the derived kit uses.
    variants[name] = { style, hover: hover || (role === 'outline' || role === 'ghost' ? { 'background-color': c('muted') } : { opacity: '0.9' }), ...(focus && { focus }), ...(disabled && { disabled }) };
  }
  const lead = m.variants[0];
  const leadFocus = lead.focus || d.focus;
  const baseH = parseFloat(m.shared.height) || 40;
  const padX = parseFloat(String(m.shared.padding || '').split(' ')[1]) || 16;
  const fs = parseFloat(m.shared['font-size']) || 14;
  const ladder = (m.sizes || []).filter((s) => s.height >= 16);
  let sizes = {};
  let defaultSize = 'default';
  if (ladder.length) {
    let best = ladder[0];
    for (const s of ladder) if (Math.abs(s.height - baseH) < Math.abs(best.height - baseH)) best = s;
    for (const s of ladder) {
      const name = s === best ? 'default' : s.name === 'md' ? 'default-2' : s.name;
      const style = { 'height': px(s.height), 'padding': `0 ${px(Math.round(padX * (s.height / baseH)))}` };
      if (s.height < baseH - 4) style['font-size'] = px(Math.max(12, fs - 1));
      if (s.height > baseH + 4) style['font-size'] = px(fs + 1);
      sizes[name] = { style };
    }
  } else {
    sizes = { default: { style: { height: px(baseH), padding: `0 ${px(padX)}` } } };
  }
  const { height, padding, ...root } = m.shared;
  return {
    style: { ...d.style, ...root },
    focus: leadFocus,
    disabled: lead.disabled || d.disabled,
    variants,
    sizes,
    defaultVariant: m.variants[0].name,
    defaultSize,
  };
}

function field(spec, m) {
  return {
    style: {
      'display': 'block', 'width': '100%', 'height': '40px', 'padding': '0 12px', 'font-family': 'var(--font-body)', 'font-size': '14px',
      'color': c('foreground'), 'background-color': c('background'), 'border-width': '1px', 'border-style': 'solid', 'border-color': c('border'),
      'border-radius': radiusOf(spec, 1), ...(m?.style || {}),
    },
    focus: m?.focus || { 'outline-style': 'solid', 'outline-width': '2px', 'outline-offset': '2px', 'outline-color': c('ring') },
    ...(m?.hover && { hover: m.hover }),
    disabled: m?.disabled || { opacity: '0.5', cursor: 'not-allowed' },
  };
}

const merge = (...ds) => Object.assign({}, ...ds);

const PAINT_KEYS = ['background-color', 'color', 'border-width', 'border-style', 'border-color', 'box-shadow'];
const pick = (obj, keys) => Object.fromEntries(Object.entries(obj || {}).filter(([k]) => keys.includes(k)));
const omit = (obj, keys) => Object.fromEntries(Object.entries(obj || {}).filter(([k]) => !keys.includes(k)));

function badge(spec, m) {
  const measuredPaint = pick(m?.style, PAINT_KEYS);
  return {
    style: merge({
      'display': 'inline-flex', 'align-items': 'center', 'padding': '2px 10px', 'font-family': 'var(--font-body)', 'font-size': '12px',
      'font-weight': '600', 'line-height': '16px', 'border-radius': '999px',
    }, omit(m?.style, PAINT_KEYS), { display: 'inline-flex', 'align-items': 'center' }),
    variants: {
      // What the source's badge looks like comes first; the usual set follows.
      default: { style: Object.keys(measuredPaint).length ? measuredPaint : { 'background-color': c('primary'), 'color': c('primary-foreground') } },
      secondary: { style: { 'background-color': c('secondary'), 'color': c('secondary-foreground') } },
      outline: { style: { 'background-color': 'transparent', 'color': c('foreground'), 'border-width': '1px', 'border-style': 'solid', 'border-color': c('border') } },
      destructive: { style: { 'background-color': c('destructive'), 'color': c('destructive-foreground') } },
    },
    defaultVariant: 'default',
  };
}

function card(spec, m) {
  const p = m?.parts || {};
  return {
    style: merge({
      'display': 'block', 'background-color': c('background'), 'color': c('foreground'), 'border-width': '1px', 'border-style': 'solid',
      'border-color': c('border'), 'border-radius': radiusOf(spec, 2, 12),
    }, m?.style),
    parts: m?.style?.padding ? {
      // The measured card already has its own padding, so the parts only space themselves.
      header: { style: { display: 'block' } },
      title: { style: merge({ 'font-family': 'var(--font-heading)', 'font-size': '20px', 'font-weight': '600', 'line-height': '1.2' }, p.title?.style) },
      description: { style: merge({ 'margin-top': '6px', 'font-family': 'var(--font-body)', 'font-size': '14px', 'color': c('muted-foreground') }, p.description?.style) },
      content: { style: { 'margin-top': '16px', 'font-family': 'var(--font-body)', 'font-size': '14px' } },
      footer: { style: { 'display': 'flex', 'align-items': 'center', 'margin-top': '16px' } },
    } : {
      header: { style: { display: 'block', padding: '24px 24px 0 24px' } },
      title: { style: merge({ 'font-family': 'var(--font-heading)', 'font-size': '20px', 'font-weight': '600', 'line-height': '1.2' }, p.title?.style) },
      description: { style: merge({ 'margin-top': '6px', 'font-family': 'var(--font-body)', 'font-size': '14px', 'color': c('muted-foreground') }, p.description?.style) },
      content: { style: { padding: '16px 24px' , 'font-family': 'var(--font-body)', 'font-size': '14px' } },
      footer: { style: { display: 'flex', 'align-items': 'center', padding: '0 24px 24px 24px' } },
    },
  };
}

function nav(spec, m) {
  const p = m?.parts || {};
  return {
    style: merge({
      'display': 'flex', 'align-items': 'center', 'justify-content': 'space-between', 'gap': '24px', 'padding': '12px 24px',
      'background-color': c('background'), 'color': c('foreground'), 'border-width': '0 0 1px 0', 'border-style': 'solid', 'border-color': c('border'),
    }, m?.style),
    parts: {
      brand: { style: merge({ 'font-family': 'var(--font-heading)', 'font-size': '18px', 'font-weight': '700' }, p.brand?.style) },
      list: { style: { 'display': 'flex', 'gap': '24px' } },
      link: { style: merge({ 'font-family': 'var(--font-body)', 'font-size': '14px', 'font-weight': '500', 'color': c('muted-foreground') }, p.link?.style), hover: { color: c('foreground') } },
      action: { style: merge({ 'font-family': 'var(--font-body)', 'font-size': '14px', 'font-weight': '600', 'color': c('primary') }, p.action?.style) },
    },
  };
}

function hero(spec, m) {
  const p = m?.parts || {};
  return {
    style: merge({ 'display': 'block', 'padding': '80px 24px', 'background-color': c('background'), 'color': c('foreground'), 'text-align': 'center' }, m?.style),
    parts: {
      inner: { style: { 'display': 'flex', 'flex-direction': 'column', 'align-items': 'center', 'max-width': '760px', 'margin': '0 auto' } },
      eyebrow: { style: { 'margin-bottom': '12px', 'font-family': 'var(--font-body)', 'font-size': '13px', 'font-weight': '600', 'text-transform': 'uppercase', 'letter-spacing': '1px', 'color': c('primary') } },
      heading: { style: merge({ 'margin-bottom': '16px', 'font-family': 'var(--font-heading)', 'font-size': '56px', 'font-weight': '700', 'line-height': '1.05' }, p.heading?.style) },
      subheading: { style: merge({ 'margin-bottom': '28px', 'font-family': 'var(--font-body)', 'font-size': '18px', 'line-height': '1.5', 'color': c('muted-foreground') }, p.subheading?.style) },
      actions: { style: { 'display': 'flex', 'gap': '12px', 'flex-wrap': 'wrap', 'justify-content': 'center' } },
    },
  };
}

function section(spec, m) {
  const p = m?.parts || {};
  return {
    style: merge({ 'display': 'block', 'padding': '64px 24px', 'background-color': c('background'), 'color': c('foreground') }, m?.style),
    parts: {
      inner: { style: { 'max-width': '1040px', 'margin': '0 auto' } },
      heading: { style: merge({ 'font-family': 'var(--font-heading)', 'font-size': '36px', 'font-weight': '700', 'line-height': '1.15', 'text-align': 'center' }, p.heading?.style) },
      subheading: { style: merge({ 'margin-top': '12px', 'font-family': 'var(--font-body)', 'font-size': '16px', 'color': c('muted-foreground'), 'text-align': 'center' }, p.subheading?.style) },
      grid: { style: { 'display': 'grid', 'grid-template-columns': 'repeat(3, minmax(0, 1fr))', 'gap': '24px', 'margin-top': '40px' } },
      item: { style: { 'padding': '24px', 'background-color': c('muted'), 'border-radius': radiusOf(spec, 2, 12) } },
      itemTitle: { style: { 'font-family': 'var(--font-heading)', 'font-size': '18px', 'font-weight': '600' } },
      itemText: { style: { 'margin-top': '8px', 'font-family': 'var(--font-body)', 'font-size': '14px', 'line-height': '1.5', 'color': c('muted-foreground') } },
    },
  };
}

/** One definition per kit component, sanitised. */
export function baselineDefs(spec) {
  const m = spec.measured || {};
  const allowedVars = new Set(spec.allowedVars);
  const raw = {
    button: m.button ? buttonFromMeasured(spec, m.button) : derivedButton(spec),
    input: field(spec, m.input),
    card: card(spec, m.card),
    badge: badge(spec, m.badge),
    nav: nav(spec, m.nav),
    hero: hero(spec, m.hero),
    section: section(spec, m.section),
  };
  const out = {};
  for (const kind of Object.keys(KINDS)) out[kind] = sanitizeDef(kind, raw[kind], { allowedVars }).def;
  return out;
}
