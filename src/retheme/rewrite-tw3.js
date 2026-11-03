// Tailwind v3 config rewrites: colour, radius and shadow literals under
// theme / theme.extend. Strings only, replaced in place (see jsconfig.js).
// A config that reads its colours from CSS variables (the shadcn v3 pattern,
// hsl(var(--primary))) has nothing to change here: the variables are
// rewritten in the stylesheet instead.

import { literals } from './jsconfig.js';
import { colorFormat, formatLike, sameValue, toHex, luminance } from './color.js';
import { applyEdits } from './css.js';
import { radiusLike } from './theme.js';
import { radiusScale } from './rewrite-css.js';
import { roleFromName, rampFor, refineRole, STEPS } from './roles.js';
import { SHADCN_MAP } from './theme.js';

const LENGTH = /^-?(\d+(\.\d+)?|\.\d+)(px|rem|em)$/;

function sectionOf(path, name) {
  const i = path.lastIndexOf(name);
  if (i < 0) return null;
  if (!path.slice(0, i).includes('theme')) return null;
  return path.slice(i + 1);
}

/**
 * rewriteTailwind3(text, theme, { mapping }) -> { after, changes, kept }
 */
export function rewriteTailwind3(text, theme, { mapping = null, shadows = true, radius = true } = {}) {
  const edits = [];
  const changes = [];
  const kept = [];
  const scale = radiusScale(theme.radius);

  for (const lit of literals(text)) {
    const v = lit.value.trim();
    const colorKeys = sectionOf(lit.path, 'colors');
    if (colorKeys && colorKeys.length) {
      if (/var\(|<alpha-value>/.test(v)) continue;
      if (!colorFormat(v)) continue;
      const keys = colorKeys.filter((k) => k !== 'DEFAULT');
      const last = keys[keys.length - 1];
      const tokenName = `--${keys.join('-')}`;
      let hex = null;
      let via = null;
      const mapped = mapping?.[tokenName] || mapping?.[keys.join('.')];
      if (STEPS.includes(last) && keys.length >= 2) {
        const group = rampFor(keys.slice(0, -1).join('-'));
        if (group && theme.ramps?.[group]?.[last]) { hex = theme.ramps[group][last]; via = 'ramp'; }
      }
      if (!hex) {
        let role = SHADCN_MAP[keys.join('-')] ? keys.join('-') : mapped || roleFromName(tokenName);
        if (role && !mapped) role = refineRole(role, toHex(v), luminance);
        if (role && theme.root[role]) { hex = theme.root[role]; via = SHADCN_MAP[keys.join('-')] ? 'shadcn' : mapped ? 'mapping' : 'name'; }
      }
      if (!hex) { kept.push({ name: `colors.${colorKeys.join('.')}`, why: 'no_role' }); continue; }
      const next = formatLike(hex, v);
      if (!next || sameValue(next, v)) continue;
      edits.push({ start: lit.start, end: lit.end, text: next });
      changes.push({ name: `colors.${colorKeys.join('.')}`, from: v, to: next, via });
      continue;
    }
    const rKeys = sectionOf(lit.path, 'borderRadius');
    if (radius && rKeys?.length === 1 && LENGTH.test(v)) {
      const px = scale[rKeys[0]];
      if (px == null) continue;
      const next = radiusLike(px, v);
      if (sameValue(next, v)) continue;
      edits.push({ start: lit.start, end: lit.end, text: next });
      changes.push({ name: `borderRadius.${rKeys[0]}`, from: v, to: next, via: 'radius' });
      continue;
    }
    const sKeys = sectionOf(lit.path, 'boxShadow');
    if (shadows && sKeys?.length === 1 && theme.shadows?.length && /\dpx/.test(v) && !/var\(/.test(v)) {
      const order = ['2xs', 'xs', 'sm', 'DEFAULT', 'md', 'lg', 'xl', '2xl'];
      const i = order.indexOf(sKeys[0]);
      if (i < 0) continue;
      const list = theme.shadows;
      const next = list[Math.min(list.length - 1, Math.round((i / (order.length - 1)) * (list.length - 1)))];
      if (sameValue(next, v)) continue;
      edits.push({ start: lit.start, end: lit.end, text: next });
      changes.push({ name: `boxShadow.${sKeys[0]}`, from: v, to: next, via: 'shadow' });
    }
  }
  return { after: applyEdits(text, edits), changes, kept };
}

/** fontFamily entries: [{ key, first: literal }] where `first` is the first family in the list. */
export function fontFamilies(text) {
  const out = [];
  for (const lit of literals(text)) {
    const keys = sectionOf(lit.path, 'fontFamily');
    if (!keys || keys.length !== 2 || keys[1] !== '0') continue;
    out.push({ key: keys[0], ...lit });
  }
  return out;
}
