// Plan a re-theme: the repo's files and a source site's snapshot in, a list
// of small commits out (tokens, fonts, components, optional cleanup), each a
// set of full-file changes with the reason for every value.
//
//   planRetheme({ files, snapshot, options, resolveFont, mapping, buttonWeight }) -> plan
//
// Pure and deterministic for a given input. It writes nothing; the CLI writes
// the files to disk, the hosted run commits them to a designlang/ branch.

import { detectStack, keyRoutes } from './detect.js';
import { themeFromSnapshot, SHADCN_VARS } from './theme.js';
import { rewriteThemeCss } from './rewrite-css.js';
import { rewriteTailwind3 } from './rewrite-tw3.js';
import { addGoogleImports, basicFontResolver, fontPlan, rewriteCssFonts, rewriteNextFont, rewriteTw3Fonts } from './rewrite-fonts.js';
import { rewriteComponent } from './rewrite-components.js';
import { rewriteMuiTheme } from './rewrite-mui.js';
import { cleanupHardcoded } from './cleanup.js';
import { themeDecls } from './css.js';
import { colorFormat } from './color.js';
import { roleFromName } from './roles.js';

export const PLAN_VERSION = 1;

export const DEFAULT_OPTIONS = Object.freeze({
  mode: null,            // 'both' | 'site' | null (auto: follow the site's scheme)
  darkMode: true,        // rewrite the .dark scope too
  fonts: true,
  components: true,
  cleanup: false,        // the hardcoded-colour commit
});

export function normalizeOptions(o = {}) {
  return {
    mode: o.mode === 'both' || o.mode === 'site' ? o.mode : null,
    darkMode: o.darkMode !== false,
    fonts: o.fonts !== false,
    components: o.components !== false,
    cleanup: o.cleanup === true,
  };
}

const COMMIT_TITLES = {
  tokens: 'Re-theme colour, radius and shadow tokens',
  fonts: 'Switch fonts',
  components: 'Adjust component shapes',
  cleanup: 'Replace hardcoded colours with theme tokens',
};

/** Custom properties (and Tailwind v3 colour keys) the name rules could not place, for the mapping step. */
export function unmappedTokens(files, stack) {
  const out = [];
  const seen = new Set();
  for (const t of stack.themeCss || []) {
    for (const d of themeDecls(files.get(t.path) || '')) {
      if (seen.has(d.name) || !/^--[a-z][a-z0-9-]{0,60}$/i.test(d.name)) continue;
      if (SHADCN_VARS.includes(d.name.slice(2)) || SHADCN_VARS.includes(d.name.replace(/^--color-/, ''))) continue;
      if (!colorFormat(d.value) || roleFromName(d.name)) continue;
      if (/-(50|[1-9]00|950)$/.test(d.name)) continue;   // palette steps take ramps
      seen.add(d.name);
      out.push({ name: d.name, value: d.value.slice(0, 60), file: t.path });
    }
  }
  return out.slice(0, 60);
}

export function planRetheme({ files, snapshot, theme: given = null, options = {}, resolveFont = basicFontResolver, mapping = null, buttonWeight = null }) {
  const opts = normalizeOptions(options);
  const stack = detectStack(files);
  const commits = [];
  const skipped = [];
  const notes = [];
  let theme = given || themeFromSnapshot(snapshot, { mode: opts.mode });
  // A dark site makes a dark-by-default app only when the app's page
  // background is itself a token; otherwise light text would land on a
  // hardcoded white page.
  if (!given && theme.mode === 'site' && theme.siteDark && !hasBackgroundToken(files, stack)) {
    theme = themeFromSnapshot(snapshot, { mode: 'both' });
    notes.push(`${theme.host || 'The site'} is dark, but this repo's page background is not a token, so the light theme stays the default and the site's dark look is used for dark mode.`);
  }
  const current = new Map(files);

  const commit = (key, perFile) => {
    const changes = [];
    for (const [path, r] of perFile) {
      const before = current.get(path);
      if (r.after === before) continue;
      changes.push({ path, before, after: r.after, details: r.changes });
      current.set(path, r.after);
    }
    if (changes.length) commits.push({ key, title: COMMIT_TITLES[key], changes });
    return changes;
  };

  // 1. tokens
  const perFile = new Map();
  const seenPaths = new Set();
  for (const s of stack.surfaces) {
    if (seenPaths.has(s.path)) continue;
    seenPaths.add(s.path);
    const text = current.get(s.path);
    if (text == null) continue;
    let r;
    if (s.kind === 'tailwind-v3-config') r = rewriteTailwind3(text, theme, { mapping });
    else if (s.kind === 'mui-theme') r = rewriteMuiTheme(text, theme);
    else r = rewriteThemeCss(text, theme, { mapping, darkMode: opts.darkMode });
    for (const k of r.kept || []) if (k.why === 'no_role') skipped.push({ path: s.path, what: k.name, why: 'No matching role in the new theme; left as it was.' });
    perFile.set(s.path, r);
  }
  commit('tokens', perFile);
  if (!stack.surfaces.length) skipped.push({ path: null, what: 'theme', why: 'No theme surface was found (no CSS variables, Tailwind theme, shadcn config or MUI theme), so there is nothing to re-theme safely.' });
  for (const u of stack.unsupported) skipped.push({ path: null, what: u.kind, why: u.why });

  // 2. fonts
  const fonts = opts.fonts ? fontPlan(theme, resolveFont) : {};
  if (opts.fonts && Object.keys(fonts).length) {
    const fp = new Map();
    const nextFont = stack.framework === 'next' && stack.nextFontLayout;
    if (nextFont) {
      const r = rewriteNextFont(current.get(stack.nextFontLayout), fonts);
      notes.push(...r.notes);
      fp.set(stack.nextFontLayout, r);
    }
    const loadFromGoogle = !nextFont || !fp.get(stack.nextFontLayout)?.changes.length;
    for (const t of stack.themeCss) {
      const r = rewriteCssFonts(current.get(t.path), fonts, { loadFromGoogle: loadFromGoogle && t.path === mainCss(stack) });
      if (r.changes.length) fp.set(t.path, r);
    }
    if (stack.tailwind === 3 && stack.tailwindConfig) {
      const r = rewriteTw3Fonts(current.get(stack.tailwindConfig), fonts);
      fp.set(stack.tailwindConfig, r);
      // The config only names the family; the CSS entry has to load it.
      const entry = stack.cssEntry;
      if (r.changes.length && loadFromGoogle && entry && !fp.has(entry)) {
        const roles = r.changes.map((c) => (/mono/.test(c.name) ? 'mono' : /heading|display|serif/.test(c.name) ? 'heading' : 'sans'));
        fp.set(entry, addGoogleImports(current.get(entry), roles.map((x) => fonts[x])));
      }
    }
    const changed = commit('fonts', fp);
    if (!changed.length) skipped.push({ path: null, what: 'fonts', why: 'No font setting in the repo could be changed safely (no next/font/google call, @theme --font-*, --font-* variable or Tailwind fontFamily).' });
    for (const f of Object.values(fonts)) if (!f.same && f.note) notes.push(f.note);
  }

  // 3. components
  if (opts.components && stack.shadcn?.components?.length) {
    const cp = new Map();
    for (const p of stack.shadcn.components) {
      const r = rewriteComponent(p, current.get(p), theme, { buttonWeight });
      if (r.changes.length) cp.set(p, r);
    }
    commit('components', cp);
  }

  // 4. cleanup (compares with the theme as it was before)
  if (opts.cleanup) {
    const r = cleanupHardcoded(files, stack);
    const cp = new Map();
    for (const c of r.changes) {
      // Apply to the current text only when an earlier commit did not touch the file.
      if (current.get(c.path) !== files.get(c.path)) continue;
      cp.set(c.path, { after: c.after, changes: [{ fixes: c.fixes }] });
    }
    const changed = commit('cleanup', cp);
    if (!changed.length) skipped.push({ path: null, what: 'cleanup', why: r.tokens ? 'No hardcoded colour matched a theme token closely enough to replace safely.' : 'The repo has no colour tokens to replace values with.' });
  }

  for (const c of commits) c.message = commitMessage(c, theme);
  const files_ = [...new Set(commits.flatMap((c) => c.changes.map((x) => x.path)))];
  return {
    v: PLAN_VERSION,
    options: opts,
    stack,
    routes: keyRoutes(files, stack),
    theme: publicTheme(theme),
    fonts: Object.fromEntries(Object.entries(fonts).map(([k, f]) => [k, { source: f.source, family: f.family, same: !!f.same, google: !!f.google, score: f.score ?? null, note: f.note || null }])),
    commits,
    files: files_,
    skipped,
    notes: [...new Set(notes)],
    after: current,
    empty: commits.length === 0,
  };
}

/** True when the root scope has a variable (or Tailwind colour) that the background role writes. */
export function hasBackgroundToken(files, stack) {
  for (const t of stack.themeCss || []) {
    for (const d of themeDecls(files.get(t.path) || '')) {
      if (d.scope === 'dark') continue;
      const bare = d.name.replace(/^--(color-)?/, '');
      if (bare === 'background' || roleFromName(d.name) === 'background') return true;
    }
  }
  if (stack.tailwind === 3 && stack.tailwindConfig) {
    const text = files.get(stack.tailwindConfig) || '';
    if (/\b(background|bg|page|canvas)\s*:/.test(text)) return true;
  }
  return false;
}

function mainCss(stack) {
  return stack.shadcn?.css || stack.themeCss[0]?.path || null;
}

function commitMessage(c, theme) {
  const host = theme.host || 'the source site';
  const lines = [`${c.title} from ${host}`, ''];
  for (const ch of c.changes) {
    const n = ch.details?.length || 0;
    lines.push(`- ${ch.path}${n ? `: ${n} value${n === 1 ? '' : 's'}` : ''}`);
  }
  return lines.join('\n');
}

/** The theme without the full rebuild system: what pages and PR bodies show. */
export function publicTheme(theme) {
  const { system, ...rest } = theme;
  return { ...rest, ramps: { brand: theme.ramps.brand, neutral: theme.ramps.neutral } };
}

/** Line counts of a change, for "minimal diff" checks and summaries. */
export function lineDelta(before, after) {
  const a = String(before).split('\n');
  const b = String(after).split('\n');
  let changed = 0;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) changed++;
  return { changed, before: a.length, after: b.length };
}
