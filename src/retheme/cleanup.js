// The optional last commit: hardcoded colours in components replaced with the
// repo's theme tokens, through the Design Debt engine (Brand Check).
//
// The literals are compared with the theme as it was BEFORE the re-theme (a
// hardcoded #6b7280 was written to match the old muted text), so each one is
// swapped for the token it stood for, and from then on it follows the new
// theme. Only colours, only exact and near matches.

import { checkSource, selectFixes, applyFixes, detectLang, addVars, emptySystem } from '../check/index.js';
import { themeDecls } from './css.js';
import { toHex } from './color.js';
import { literals } from './jsconfig.js';
import { colorFormat } from './color.js';

const SOURCE = /\.(css|scss|tsx|jsx|ts|js|vue|svelte|html)$/;

/** The repo's current theme colours: [{ name, hex, scope, tw }]. */
export function currentColors(files, stack) {
  const out = [];
  const seen = new Set();
  const twNames = !!stack.tailwind;
  for (const t of stack.themeCss || []) {
    const text = files.get(t.path);
    if (!text) continue;
    for (const d of themeDecls(text)) {
      if (d.scope === 'dark') continue;
      const hex = toHex(d.value);
      if (!hex || seen.has(d.name)) continue;
      seen.add(d.name);
      const bare = d.name.replace(/^--(color-)?/, '');
      out.push({ name: d.name, hex, scope: d.scope, tw: twNames && /^[a-z][a-z0-9-]*$/.test(bare) ? bare : null });
    }
  }
  if (stack.tailwind === 3 && stack.tailwindConfig && files.get(stack.tailwindConfig)) {
    for (const lit of literals(files.get(stack.tailwindConfig))) {
      const i = lit.path.lastIndexOf('colors');
      if (i < 0 || !colorFormat(lit.value) || /var\(/.test(lit.value)) continue;
      const keys = lit.path.slice(i + 1).filter((k) => k !== 'DEFAULT');
      const tw = keys.join('-');
      const hex = toHex(lit.value);
      if (hex && tw && !seen.has(tw)) { seen.add(tw); out.push({ name: `colors.${keys.join('.')}`, hex, scope: 'config', tw }); }
    }
  }
  return out;
}

/**
 * cleanupHardcoded(files, stack, { skipPaths, tolerance }) -> { changes: [{ path, before, after, fixes }], scanned }
 */
export function cleanupHardcoded(files, stack, { skipPaths = new Set(), tolerance = 5, maxFiles = 40 } = {}) {
  const colors = currentColors(files, stack);
  if (!colors.length) return { changes: [], scanned: 0, tokens: 0 };
  const vars = colors.filter((c) => c.name.startsWith('--')).map((c) => ({ name: c.name, kind: 'color', value: c.hex }));
  const system = addVars(emptySystem(), vars);
  // Tailwind utilities (text-muted-foreground) where the repo has them.
  for (const c of colors) {
    if (!c.tw) continue;
    const entry = system.colors.find((e) => e.hex === c.hex);
    if (entry) entry.tw ||= c.tw;
    else system.colors.push({ hex: c.hex, tw: c.tw, name: c.name });
  }
  const changes = [];
  let scanned = 0;
  const themePaths = new Set((stack.themeCss || []).map((t) => t.path));
  for (const [path, text] of files) {
    if (!SOURCE.test(path) || skipPaths.has(path) || themePaths.has(path) || path === stack.tailwindConfig) continue;
    if (/(^|\/)(tailwind|postcss|vite|next)\.config\./.test(path)) continue;
    scanned++;
    const res = checkSource(text, { path, lang: detectLang(path) }, system, { contrast: false, tolerance, allow: ['#ffffff', '#000000'] });
    const usable = selectFixes(res.violations.filter((v) => v.category === 'color'), { upTo: 'near' });
    if (!usable.length) continue;
    const fixed = applyFixes(text, usable, { upTo: 'near' });
    if (!fixed.applied || fixed.text === text) continue;
    changes.push({ path, before: text, after: fixed.text, fixes: fixed.applied });
    if (changes.length >= maxFiles) break;
  }
  return { changes, scanned, tokens: colors.length };
}
