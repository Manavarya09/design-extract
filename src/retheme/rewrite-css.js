// Theme stylesheet rewrites: shadcn variables in :root and .dark, Tailwind v4
// @theme keys, and a plain stylesheet's own custom properties.
//
// Only values change. A declaration is rewritten when its name maps to a role
// of the new theme and its current value is a literal of the same kind (a
// colour stays a colour, written in the same notation; a length stays a
// length). var() references, calc() and anything unrecognised are left as
// they are and listed in `kept`.

import { parseBlocks, scopeOf, applyEdits } from './css.js';
import { colorFormat, formatLike, sameValue, toHex, luminance } from './color.js';
import { SHADCN_MAP, radiusLike } from './theme.js';
import { roleFromName, rampFor, refineRole, STEPS } from './roles.js';

const LENGTH = /^-?(\d+(\.\d+)?|\.\d+)(px|rem|em)$/;

// Tailwind/shadcn radius scale around --radius (px).
export function radiusScale(r) {
  return { xs: Math.max(0, r - 6), sm: Math.max(0, r - 4), md: Math.max(0, r - 2), lg: r, xl: r + 4, '2xl': r + 8, '3xl': r + 12, DEFAULT: Math.max(0, r - 2) };
}

/**
 * The role for a variable: shadcn names first, then an explicit mapping
 * (validated model output), then the name rules.
 */
export function resolveRole(name, mapping) {
  const bare = name.replace(/^--/, '');
  if (SHADCN_MAP[bare]) return { role: bare, via: 'shadcn' };
  const twColor = /^--color-(.+)$/.exec(name);
  if (twColor && SHADCN_MAP[twColor[1]]) return { role: twColor[1], via: 'shadcn' };
  if (mapping?.[name]) return { role: mapping[name], via: 'mapping' };
  const r = roleFromName(name);
  return r ? { role: r, via: 'name' } : null;
}

/** A palette step (--color-brand-500): { group, step }. */
function paletteStep(name) {
  const m = /^--(?:color-)?([a-z][a-z0-9-]*?)-(50|[1-9]00|950)$/.exec(name);
  if (!m) return null;
  const group = rampFor(m[1]);
  return group ? { group, step: m[2] } : null;
}

/**
 * rewriteThemeCss(text, theme, { mapping, shadows: true, radius: true })
 * -> { after, changes: [{ name, scope, from, to, via }], kept: [{ name, scope, why }] }
 */
export function rewriteThemeCss(text, theme, { mapping = null, shadows = true, radius = true, darkMode = true } = {}) {
  const blocks = parseBlocks(text);
  const edits = [];
  const changes = [];
  const kept = [];
  const scale = radiusScale(theme.radius);
  const shadowList = theme.shadows || [];

  for (const b of blocks) {
    const scope = scopeOf(b, blocks);
    if (!scope) continue;
    if (scope === 'dark' && !darkMode) continue;
    const values = scope === 'dark' ? theme.dark : theme.root;
    for (const d of b.decls) {
      if (!d.name.startsWith('--')) continue;
      const old = d.value.replace(/\s*!important$/, '');
      if (/var\(|calc\(|env\(|color-mix\(/.test(old)) { if (resolveRole(d.name, mapping)) kept.push({ name: d.name, scope, why: 'reference' }); continue; }
      let next = null;
      let via = null;

      if (d.name === '--radius' || /^--radius(-[a-z0-9]+)?$/.test(d.name)) {
        if (!radius || !LENGTH.test(old)) continue;
        const key = d.name === '--radius' ? 'lg' : d.name.slice('--radius-'.length);
        const px = d.name === '--radius' ? theme.radius : scale[key];
        if (px == null) { kept.push({ name: d.name, scope, why: 'unknown_step' }); continue; }
        next = radiusLike(px, old); via = 'radius';
      } else if (/^--shadow(-[a-z0-9]+)?$/.test(d.name)) {
        if (!shadows || !shadowList.length || /var\(/.test(old) || old === 'none') continue;
        const order = ['2xs', 'xs', 'sm', 'DEFAULT', 'md', 'lg', 'xl', '2xl'];
        const key = d.name === '--shadow' ? 'DEFAULT' : d.name.slice('--shadow-'.length);
        const i = order.indexOf(key);
        if (i < 0) continue;
        next = shadowList[Math.min(shadowList.length - 1, Math.round((i / (order.length - 1)) * (shadowList.length - 1)))];
        via = 'shadow';
      } else if (colorFormat(old)) {
        const step = paletteStep(d.name);
        const role = resolveRole(d.name, mapping);
        let hex = null;
        if (role && role.via !== 'mapping') role.role = refineRole(role.role, toHex(old), luminance);
        if (role && values[role.role]) { hex = values[role.role]; via = role.via; }
        else if (step && theme.ramps?.[step.group]?.[step.step]) { hex = theme.ramps[step.group][step.step]; via = 'ramp'; }
        if (!hex) { kept.push({ name: d.name, scope, why: 'no_role' }); continue; }
        next = formatLike(hex, old);
      } else {
        continue;
      }
      if (!next || sameValue(next, old)) continue;
      const important = /!important$/.test(d.value) ? ' !important' : '';
      edits.push({ start: d.start, end: d.end, text: `${next}${important}` });
      changes.push({ name: d.name, scope, from: old, to: next, via });
    }
  }
  return { after: applyEdits(text, edits), changes, kept };
}

export { STEPS };
