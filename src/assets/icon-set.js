// Turn the raw icons the collector found into a de-duplicated, described set:
// each one sanitised, given a standalone viewBox, keyed by its normalised path
// so the same icon used forty times is one entry, and measured for style.

import { createHash } from 'node:crypto';
import { parseXml, serializeXml } from './svg-parse.js';
import { sanitizeSvg } from './svg-sanitize.js';
import { canonicalPath, collectShapes, parsePath, shapesKey } from './svg-path.js';
import { signatureOfTree } from './icon-signature.js';
import { slugify } from './svg-sprite.js';
import { viewBoxOf, contentBox, monoSvg } from './svg-recolor.js';
import { svgPaints } from './svg-tone.js';
import { parseColor, rgbToHsl } from '../utils.js';
import { ASSET_LIMITS } from './limits.js';

export { canonicalPath };

const KNOWN_GRIDS = new Set([12, 14, 15, 16, 18, 20, 24, 28, 32, 36, 40, 48, 64, 96, 128, 256, 512, 960, 1024]);

function median(values) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Per-icon style from its shapes and viewBox:
 *  mode: 'stroke' | 'fill' | 'mixed'
 *  strokeWidth: in the icon's own units, strokeWidth24: scaled to a 24 grid
 *  linecap, linejoin, corner: 'rounded' | 'sharp' | 'mixed'
 *  grid: the viewBox side when it is square (null otherwise)
 */
export function detectIconStyle(shapes, viewBox) {
  let stroke = 0, fill = 0, both = 0;
  const widths = [];
  const caps = {};
  const joins = {};
  let curves = 0, corners = 0;
  for (const s of shapes) {
    const hasStroke = s.stroke && s.stroke !== 'none';
    const hasFill = s.fill && s.fill !== 'none';
    if (hasStroke && hasFill) both++;
    else if (hasStroke) stroke++;
    else if (hasFill) fill++;
    if (hasStroke) {
      widths.push(s.strokeWidth || 1);
      caps[s.linecap] = (caps[s.linecap] || 0) + 1;
      joins[s.linejoin] = (joins[s.linejoin] || 0) + 1;
    }
    // Geometry: how many joins are curves vs. sharp turns, for filled icons.
    let prev = null;
    for (const seg of parsePath(s.d)) {
      if (seg.c === 'C' || seg.c === 'Q' || seg.c === 'A') curves++;
      else if (seg.c === 'L') {
        if (prev && prev.c === 'L') corners++;
      }
      prev = seg;
    }
  }
  const total = stroke + fill + both || 1;
  let mode = 'mixed';
  if (stroke / total >= 0.7) mode = 'stroke';
  else if (fill / total >= 0.7) mode = 'fill';

  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const linecap = top(caps);
  const linejoin = top(joins);
  let corner;
  if (mode === 'stroke' || (stroke + both) / total >= 0.5) {
    const roundish = (linecap === 'round' ? 1 : 0) + (linejoin === 'round' ? 1 : 0);
    corner = roundish === 2 ? 'rounded' : roundish === 0 ? 'sharp' : 'mixed';
  } else {
    const ratio = corners / Math.max(1, corners + curves);
    corner = ratio < 0.25 ? 'rounded' : ratio > 0.6 ? 'sharp' : 'mixed';
  }

  const gridSide = viewBox && Math.abs(viewBox[2] - viewBox[3]) < 0.01 ? viewBox[2] : null;
  const grid = gridSide && KNOWN_GRIDS.has(Math.round(gridSide)) ? Math.round(gridSide) : null;
  const sw = widths.length ? median(widths) : 0;
  return {
    mode,
    strokeWidth: sw ? Number(sw.toFixed(2)) : null,
    strokeWidth24: sw && gridSide ? Number(((sw * 24) / gridSide).toFixed(2)) : null,
    linecap, linejoin, corner, grid,
    square: gridSide !== null,
  };
}

// Sites whose footer and share icons are named after them.
const SOCIAL = {
  'x.com': 'x', 'twitter.com': 'x', 'github.com': 'github', 'linkedin.com': 'linkedin', 'youtube.com': 'youtube', 'youtu.be': 'youtube',
  'instagram.com': 'instagram', 'facebook.com': 'facebook', 'tiktok.com': 'tiktok', 'twitch.tv': 'twitch', 'discord.gg': 'discord',
  'discord.com': 'discord', 'reddit.com': 'reddit', 'medium.com': 'medium', 'threads.net': 'threads', 'threads.com': 'threads',
  'bsky.app': 'bluesky', 'mastodon.social': 'mastodon', 'dribbble.com': 'dribbble', 'behance.net': 'behance', 'figma.com': 'figma',
  'pinterest.com': 'pinterest', 'slack.com': 'slack', 'apps.apple.com': 'app-store', 'play.google.com': 'google-play', 'spotify.com': 'spotify',
  'open.spotify.com': 'spotify', 'whatsapp.com': 'whatsapp', 'telegram.me': 'telegram', 't.me': 'telegram', 'producthunt.com': 'product-hunt',
};
const GENERIC_WORDS = /^(icon|icons|svg|img|image|graphic|wrapper|container|button|btn|link|logo|item|inner|outer|left|right|small|large|default|primary|secondary|hds|ui|ds|nav|navigation|header|footer)$/i;

// "navigation__chevron-down-icon", "hds-icon-hover-arrow", "icon-search" -> the icon's own name.
function nameFromClasses(classes) {
  const tokens = String(classes || '').split(/\s+/).filter(Boolean);
  const prefixed = /(?:^|[\s_-])(?:icon|lucide|fa|bi|ri|mdi|tabler-icon|ti|feather|heroicon|ph|material-icons?|octicon|ri)-([a-z0-9]+(?:-[a-z0-9]+)*)$/i;
  for (const t of tokens) {
    const m = prefixed.exec(t);
    if (m && !GENERIC_WORDS.test(m[1])) return m[1];
  }
  for (const t of tokens) {
    const el = t.split('__').pop();
    const m = /^([a-z0-9]+(?:-[a-z0-9]+)*?)-icon$/i.exec(el);
    if (m && !GENERIC_WORDS.test(m[1])) return m[1];
  }
  return '';
}

function nameFromHref(href) {
  const host = String(href || '').split('/')[0].replace(/^www\./, '').toLowerCase();
  if (!host) return '';
  if (SOCIAL[host]) return SOCIAL[host];
  const parent = host.split('.').slice(-2).join('.');
  return SOCIAL[parent] || '';
}

function hintName(raw, svgRoot) {
  const title = svgRoot ? (serializeXml(svgRoot).match(/<title>([^<]+)<\/title>/) || [])[1] : '';
  const label = String(raw.label || '').replace(/\b(open|opens in a new (tab|window)|link|button|icon)\b/gi, ' ').trim();
  const cands = [raw.name, nameFromHref(raw.href), nameFromClasses(raw.classes), raw.aria, title, label];
  for (const c of cands) {
    const v = String(c || '').trim();
    if (v && !GENERIC_WORDS.test(v) && v.length <= 40) return v;
  }
  return '';
}

// Words in an icon's own class chain or label that say it is part of an
// illustration, a product mock-up or a logo wall rather than an interface icon.
const GRAPHIC_HINT = /(?:^|[\s_-])(graphic|graphics|illustration|mockup|mock-up|logo|logos|wordmark|brand-logo|partner|customer|case-study|badge|flag|avatar|emoji|sticker|payment-method|card-brand)(?:$|[\s_-])/i;

const isNeutral = (hex) => {
  const c = parseColor(hex);
  if (!c) return true;
  const { s, l } = rgbToHsl(c);
  return s < 15 || l < 10 || l > 92;
};

/**
 * Whether a normalised svg is an interface icon or a graphic that only happens
 * to be small: a payment-method or customer logo (several colours, a coloured
 * badge, a wordmark's wide shape), part of an illustration, or text.
 * Returns null for an icon, else the reason.
 */
export function graphicReason(root, raw, viewBox) {
  for (const el of walk(root)) {
    const tag = String(el.tag || '').toLowerCase();
    if (tag === 'text' || tag === 'image' || tag === 'foreignobject') return tag === 'text' ? 'text' : 'embedded image';
  }
  const [, , w, h] = viewBox;
  const box = contentBox(root);
  const aspect = box && box.h > 0 ? box.w / box.h : w / h;
  if (aspect > 2.6 || aspect < 0.38) return 'wordmark or banner shape';
  const p = svgPaints(root);
  if (p.gradient) return 'gradient';
  const colours = p.colors.filter((c) => c.weight >= 0.02);
  const vivid = colours.filter((c) => !isNeutral(c.hex));
  if (colours.length >= 3) return 'several colours';
  if (vivid.length >= 1 && colours.length >= 2) return 'coloured badge';
  const big = raw.rect && Math.max(raw.rect.w || 0, raw.rect.h || 0) >= 40;
  const squareish = Math.abs(w - h) / Math.max(w, h) <= 0.15;
  if (big && !squareish && !KNOWN_GRIDS.has(Math.round(Math.max(w, h)))) return 'logo-sized artwork';
  // The markup calls it a logo or part of an illustration. A small one-colour
  // square glyph is still an icon wherever it sits (a lock inside a product mock-up).
  const ctxText = `${raw.classes || ''} ${raw.aria || ''}`;
  if (GRAPHIC_HINT.test(ctxText) && (big || !squareish || /logo|wordmark|badge|flag|avatar/i.test(ctxText))) return 'logo or illustration (from its markup)';
  return null;
}

// walk() over the parsed tree (svg-parse exports it).
function* walk(node) {
  if (!node || node.text !== undefined) return;
  yield node;
  for (const c of node.children || []) yield* walk(c);
}

/**
 * An icon drawn in one literal colour becomes currentColor, so it takes the
 * colour of the text around it wherever it is used, as icon sets do. The colour
 * it had on the page is returned so nothing is lost.
 */
function toCurrentColor(root) {
  const p = svgPaints(root);
  const solid = p.colors.filter((c) => c.weight >= 0.01);
  if (p.gradient || solid.length !== 1) return { root, color: null };
  const hex = solid[0].hex;
  const svg = monoSvg(root, 'currentColor');
  const r = sanitizeSvg(svg);
  return r.ok ? { root: r.root, color: hex } : { root, color: null };
}

/**
 * Normalise one raw icon ({ svg, source, name, aria, classes, rect, ctx,
 * computed }). Returns null if it is not a usable svg icon, else
 * { key, svg, viewBox, style, signature, hint, source, size, ctx }.
 */
export function normalizeIcon(raw, { maxBytes = ASSET_LIMITS.iconBytes } = {}) {
  const r = sanitizeSvg(raw.svg, { maxBytes: maxBytes * 4 });
  if (!r.ok) return null;
  let root = r.root;
  const shapes = collectShapes(root, { computed: raw.computed || {} });
  if (!shapes.length) return null;
  // A box nothing is drawn in (a spacer svg, an empty icon slot) is not an icon.
  const ink = contentBox(root);
  if (!ink || ink.w * ink.h <= 0) return null;
  // Use the declared viewBox, or fit one to the drawing.
  let vb = viewBoxOf(root);
  if (!vb) {
    const box = contentBox(root);
    if (!box) return null;
    vb = [box.x, box.y, box.w, box.h].map((v) => Number(v.toFixed(3)));
  }
  const graphic = graphicReason(root, raw, vb);
  let color = null;
  if (!graphic) ({ root, color } = toCurrentColor(root));
  const tree = { tag: 'svg', attrs: { ...root.attrs }, children: root.children };
  tree.attrs.viewBox = vb.join(' ');
  delete tree.attrs.width;
  delete tree.attrs.height;
  delete tree.attrs.x;
  delete tree.attrs.y;
  const svg = serializeXml(tree);
  if (Buffer.byteLength(svg) > maxBytes) return null;
  const sig = signatureOfTree(tree, { computed: raw.computed || {} });
  return {
    key: shapesKey(shapes),
    svg,
    viewBox: vb,
    style: detectIconStyle(shapes, vb),
    signature: sig,
    hint: hintName(raw, root),
    graphic,
    color,
    source: raw.source || 'inline',
    size: raw.rect ? Math.round(Math.max(raw.rect.w || 0, raw.rect.h || 0)) : null,
    ctx: raw.ctx || null,
  };
}

/**
 * De-duplicate by normalised path. Input is a list of raw icons; the output
 * keeps the first of each shape with how many times it appeared, where, and at
 * what sizes: [{ id, key, svg, viewBox, style, signature, hint, uses, sources,
 * sizes, contexts }], most used first. `skipped` counts what was dropped.
 */
export function dedupeIcons(rawIcons, { max = ASSET_LIMITS.icons, maxBytes = ASSET_LIMITS.iconBytes, exclude = new Set(), maxGraphics = 60 } = {}) {
  const byKey = new Map();
  const graphics = new Map();
  let skipped = 0;
  let excluded = 0;
  for (const raw of rawIcons) {
    const icon = normalizeIcon(raw, { maxBytes });
    if (!icon) { skipped++; continue; }
    // The site's own logo drawn again (a small mark in a card or the footer) is in logos/.
    if (exclude.has(icon.key)) { excluded++; continue; }
    if (icon.graphic) {
      const g = graphics.get(icon.key);
      if (g) g.uses++;
      else if (graphics.size < maxGraphics) graphics.set(icon.key, { ...icon, uses: 1 });
      continue;
    }
    const hit = byKey.get(icon.key);
    if (hit) {
      hit.uses++;
      hit.sources.add(icon.source);
      if (icon.size) hit.sizes.add(icon.size);
      if (icon.ctx) hit.contexts.add(icon.ctx);
      if (!hit.hint && icon.hint) hit.hint = icon.hint;
      if (!hit.color && icon.color) hit.color = icon.color;
    } else {
      byKey.set(icon.key, {
        ...icon, uses: 1, sources: new Set([icon.source]), sizes: new Set(icon.size ? [icon.size] : []), contexts: new Set(icon.ctx ? [icon.ctx] : []),
        order: byKey.size,
      });
    }
  }
  const list = [...byKey.values()].sort((a, b) => b.uses - a.uses || a.order - b.order);
  const dropped = Math.max(0, list.length - max);
  return {
    icons: list.slice(0, max).map((icon, i) => ({
      id: `i${i + 1}`,
      key: icon.key,
      hash: createHash('sha1').update(icon.key).digest('hex').slice(0, 8),
      svg: icon.svg, viewBox: icon.viewBox, style: icon.style, signature: icon.signature,
      hint: icon.hint, uses: icon.uses, ...(icon.color && { color: icon.color }),
      sources: [...icon.sources], sizes: [...icon.sizes].sort((a, b) => a - b), contexts: [...icon.contexts],
    })),
    graphics: [...graphics.values()].map((g, i) => ({
      id: `g${i + 1}`, key: g.key, hash: createHash('sha1').update(g.key).digest('hex').slice(0, 8),
      svg: g.svg, viewBox: g.viewBox, hint: g.hint, reason: g.graphic, uses: g.uses,
    })),
    total: rawIcons.length,
    unique: list.length,
    skipped,
    excluded,
    dropped,
  };
}

/**
 * The icon system of a set: dominant style, typical stroke width at a 24 grid,
 * cap/join, corner style and grid, and how consistent the set is. Plus a
 * sentence an engineer or a model can act on.
 */
export function summarizeIconStyle(icons) {
  if (!icons.length) return { count: 0, mode: null, consistency: 0, guidance: 'No icons were found.' };
  const tally = (get) => {
    const t = {};
    for (const i of icons) { const v = get(i.style); if (v !== null && v !== undefined) t[v] = (t[v] || 0) + 1; }
    return Object.entries(t).sort((a, b) => b[1] - a[1]);
  };
  const [mode, modeN] = tally((s) => s.mode)[0] || [null, 0];
  const [corner, cornerN] = tally((s) => s.corner)[0] || [null, 0];
  const gridTop = tally((s) => s.grid)[0] || [null, 0];
  const grid = gridTop[0] === null ? null : Number(gridTop[0]);
  const gridN = gridTop[1];
  const [cap] = tally((s) => s.linecap)[0] || [null];
  const [join] = tally((s) => s.linejoin)[0] || [null];
  const widths = icons.map((i) => i.style.strokeWidth24).filter(Boolean);
  const sw = widths.length ? Number(median(widths).toFixed(2)) : null;
  const consistency = Number(((modeN + cornerN + (gridN || 0)) / (icons.length * (grid ? 3 : 2))).toFixed(2));
  const bits = [
    mode === 'stroke' ? 'Outline (stroke) icons' : mode === 'fill' ? 'Solid (filled) icons' : 'Mixed outline and solid icons',
    sw && mode !== 'fill' ? `${sw}px stroke at a 24px grid` : null,
    mode === 'fill' ? null : cap === 'round' || join === 'round' ? 'round caps and joins' : cap || join ? `${cap || 'butt'} caps, ${join || 'miter'} joins` : null,
    corner && mode === 'fill' ? `${corner} corners` : null,
    grid && !(sw && mode !== 'fill') ? `${grid}px grid` : null,
  ].filter(Boolean);
  return {
    count: icons.length, mode, corner, grid, strokeWidth24: sw, linecap: cap, linejoin: join, consistency,
    modes: Object.fromEntries(tally((s) => s.mode)), grids: Object.fromEntries(tally((s) => s.grid)),
    guidance: `${bits.join(', ')}.`,
  };
}

/** A name for each icon: the library's name when it matched exactly, else the page's own hint, else a short hash. */
export function nameIcons(icons, matches) {
  const taken = new Set();
  return icons.map((icon) => {
    const m = matches?.get?.(icon.id);
    let base = m && m.tier === 'exact' ? m.name : slugify(icon.hint, '');
    if (!base) base = `icon-${icon.hash}`;
    let name = slugify(base, `icon-${icon.hash}`);
    let i = 2;
    while (taken.has(name)) name = `${slugify(base)}-${i++}`;
    taken.add(name);
    return name;
  });
}

export { parseXml };
