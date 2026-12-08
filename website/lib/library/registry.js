// Builds the shadcn registry for the whole library: one item per website
// section, UI component, effect, motion, mobile screen, sound and gradient, one item that pulls
// in all the sections, and one theme item per fitted brand. The
// schema is shadcn's (https://ui.shadcn.com/schema/registry-item.json).
// scripts/build-library.mjs writes the result to public/r/.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SECTIONS } from './sections.js';
import { UI_ITEMS } from './ui.js';
import { FX_ITEMS, FX_KIT, HELD_EFFECTS } from './effects.js';
import { APP_ITEMS, APP_KIT } from './mobile.js';
import { MOTION_ITEMS, MOTION_KIT } from './motion.js';
import { SOUND_ITEMS, SOUND_KIT } from './sounds.js';
import { GRADIENT_ITEMS, componentOf } from './gradients.js';
import { publishedBrands } from '../brands/brands.js';
import { fitBrand, PICKS } from '../packs/fit.js';
import { themeFor, themeItem, PACK_TOKENS, PACK_KEYFRAMES } from '../packs/theme.js';

export const REGISTRY_URL = 'https://designlang.app/r';
const ITEM_SCHEMA = 'https://ui.shadcn.com/schema/registry-item.json';

export function fittedThemes() {
  const brands = publishedBrands();
  return Object.keys(PICKS).map((key) => {
    const brand = brands.find((b) => b.page === key);
    return themeFor(fitBrand(brand), brand);
  });
}

// The file as it is shipped. The shadcn CLI drops every comment above a
// file's first statement (and, in projects without React Server Components,
// right after "use client"), which would take each file's header, and with it
// the copyright notices of the MIT-licensed adaptations. So the header is
// moved to just after the imports, where the CLI keeps it; "use client" stays
// on the first line. A file with no imports keeps it after its first
// statement. The code itself is unchanged.
export function shipped(src) {
  const lines = src.split('\n');
  let i = 0;
  const head = [];
  const directive = /^\s*["']use client["'];?\s*$/.test(lines[0] || '') ? lines[i++] : null;
  while (i < lines.length && lines[i].trim() === '') i++;
  const start = i;
  if (!/^\s*(\/\/|\/\*)/.test(lines[i] || '')) return src;
  for (let inBlock = false; i < lines.length; i++) {
    const t = lines[i].trim();
    if (inBlock) { if (t.includes('*/')) inBlock = false; continue; }
    if (t.startsWith('//')) continue;
    if (t.startsWith('/*')) { if (!t.includes('*/')) inBlock = true; continue; }
    if (t === '') continue;
    break;
  }
  head.push(...lines.slice(start, i));
  while (head.length && head[head.length - 1].trim() === '') head.pop();
  const rest = lines.slice(i);
  // The end of the import block: the last line of the last top-level import.
  let end = -1;
  for (let k = 0, inImport = false; k < rest.length; k++) {
    const t = rest[k];
    if (inImport) { if (/from\s+["'][^"']+["'];?\s*$/.test(t)) { inImport = false; end = k; } continue; }
    if (/^import\b/.test(t)) { if (/from\s+["'][^"']+["'];?\s*$|^import\s+["'][^"']+["'];?\s*$/.test(t)) end = k; else inImport = true; continue; }
    if (t.trim() === '' || /^\s*\/\//.test(t)) continue;
    break;
  }
  if (end < 0) {
    // No imports: after the first statement, found by its braces closing.
    let depth = 0;
    for (let k = 0; k < rest.length; k++) {
      for (const ch of rest[k]) { if (ch === '{' || ch === '(' || ch === '[') depth++; else if (ch === '}' || ch === ')' || ch === ']') depth--; }
      if (depth === 0 && rest[k].trim() !== '' && !/[=,(:]\s*$/.test(rest[k])) { end = k; break; }
    }
  }
  if (end < 0) return src;
  const out = [...(directive !== null ? [directive, ''] : []), ...rest.slice(0, end + 1), '', ...head, ...rest.slice(end + 1)];
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

const sectionItem = (s, web, withContent) => ({
  $schema: ITEM_SCHEMA,
  name: s.slug,
  type: 'registry:block',
  title: s.name,
  description: s.summary,
  author: 'designlang <https://designlang.app>',
  registryDependencies: ['utils'],
  files: [{
    path: s.file,
    type: 'registry:component',
    target: `@components/website-pack/${s.slug}.tsx`,
    ...(withContent ? { content: shipped(readFileSync(join(web, s.file), 'utf8')) } : {}),
  }],
  // The type and corner tokens the section reads. The same on every section,
  // so installing several writes them once.
  cssVars: { theme: PACK_TOKENS },
  css: PACK_KEYFRAMES,
  categories: ['website-pack'],
  meta: { group: s.group, client: s.client },
});

// A UI component or app screen. Same theme tokens as the sections; the ones
// built on Radix name the package so the CLI installs it.
const uiItem = (c, web, withContent) => {
  const src = readFileSync(join(web, c.file), 'utf8');
  return {
    $schema: ITEM_SCHEMA,
    name: c.slug,
    type: c.group === 'App screens' ? 'registry:block' : 'registry:ui',
    title: c.name,
    description: c.summary,
    author: 'designlang <https://designlang.app>',
    ...(/from "radix-ui"/.test(src) ? { dependencies: ['radix-ui'] } : {}),
    registryDependencies: ['utils'],
    files: [{
      path: c.file,
      type: 'registry:component',
      target: `@components/designlang/${c.slug}.tsx`,
      ...(withContent ? { content: shipped(src) } : {}),
    }],
    cssVars: { theme: PACK_TOKENS },
    css: PACK_KEYFRAMES,
    categories: ['ui'],
    meta: { group: c.group, client: c.client },
  };
};

// An effect. One file, plus the shared kit when the effect uses it, so a
// single install brings both.
const fxItem = (e, web, withContent) => ({
  $schema: ITEM_SCHEMA,
  name: e.slug,
  type: 'registry:ui',
  title: e.name,
  description: e.summary,
  author: 'designlang <https://designlang.app>',
  ...(e.deps.length ? { dependencies: e.deps } : {}),
  registryDependencies: ['utils'],
  files: [e.file, ...(e.kit ? [FX_KIT] : [])].map((path) => ({
    path,
    type: 'registry:component',
    target: `@components/effects/${path.replace('registry/effects/', '')}`,
    ...(withContent ? { content: shipped(readFileSync(join(web, path), 'utf8')) } : {}),
  })),
  cssVars: { theme: PACK_TOKENS },
  categories: ['effects'],
  meta: { group: e.group, client: true },
});

// A motion. One file plus the kit, like an effect; it needs no package.
const motionItem = (m, web, withContent) => ({
  $schema: ITEM_SCHEMA,
  name: m.slug,
  type: 'registry:ui',
  title: m.name,
  description: m.summary,
  author: 'designlang <https://designlang.app>',
  registryDependencies: ['utils'],
  files: [m.file, ...(m.kit ? [MOTION_KIT] : [])].map((path) => ({
    path,
    type: 'registry:component',
    target: `@components/motion/${path.replace('registry/motion/', '')}`,
    ...(withContent ? { content: shipped(readFileSync(join(web, path), 'utf8')) } : {}),
  })),
  cssVars: { theme: PACK_TOKENS },
  categories: ['motion'],
  meta: { group: m.group, client: true },
});

// A sound: its recipe and the kit every sound shares. Plain TypeScript with
// no imports beyond the kit, so it needs no package and works outside React.
const soundItem = (snd, web, withContent) => ({
  $schema: ITEM_SCHEMA,
  name: snd.registryName,
  type: 'registry:lib',
  title: snd.name,
  description: snd.summary,
  author: 'designlang <https://designlang.app>',
  files: [snd.file, SOUND_KIT].map((path) => ({
    path,
    type: 'registry:lib',
    target: `@components/sounds/${path.replace('registry/sounds/', '')}`,
    ...(withContent ? { content: shipped(readFileSync(join(web, path), 'utf8')) } : {}),
  })),
  categories: ['sounds'],
  meta: { group: snd.group, client: true },
});

// A gradient: one React component, written from its recipe (componentOf in
// gradients.js), with the recipe's own values as its defaults. Plain CSS
// inside, so it needs nothing beyond cn().
const gradientItem = (g, withContent) => ({
  $schema: ITEM_SCHEMA,
  name: g.registryName,
  type: 'registry:ui',
  title: g.name,
  description: g.summary,
  author: 'designlang <https://designlang.app>',
  files: [{
    path: g.file,
    type: 'registry:component',
    target: `@components/gradients/${g.id}.tsx`,
    ...(withContent ? { content: shipped(componentOf(g)) } : {}),
  }],
  categories: ['gradients'],
  meta: { group: g.group },
});

// A mobile app screen: one React Native file, plus the icon file the screens
// share. It goes into a React Native project that uses NativeWind.
const appItem = (a, web, withContent) => ({
  $schema: ITEM_SCHEMA,
  name: a.slug,
  type: 'registry:ui',
  title: a.name,
  description: a.summary,
  author: 'designlang <https://designlang.app>',
  dependencies: ['nativewind', ...(a.svg ? ['react-native-svg'] : [])],
  files: [a.file, ...(a.kit ? [APP_KIT] : [])].map((path) => ({
    path,
    type: 'registry:component',
    target: `@components/mobile/${path.replace('registry/mobile/', '')}`,
    ...(withContent ? { content: shipped(readFileSync(join(web, path), 'utf8')) } : {}),
  })),
  categories: ['mobile'],
  meta: { group: a.group, client: true },
});

// url: where the built items are served from, so the pack item can name them.
export function buildRegistry({ web = process.cwd(), url = REGISTRY_URL } = {}) {
  const sections = SECTIONS.map((s) => sectionItem(s, web, true));
  const pack = {
    $schema: ITEM_SCHEMA,
    name: 'website-pack',
    type: 'registry:block',
    title: 'Website pack',
    description: `All ${SECTIONS.length} website sections in one install.`,
    author: 'designlang <https://designlang.app>',
    registryDependencies: SECTIONS.map((s) => `${url}/${s.slug}.json`),
    categories: ['website-pack'],
  };
  const themes = fittedThemes().map(themeItem);
  const ui = UI_ITEMS.map((c) => uiItem(c, web, true));
  const fx = FX_ITEMS.map((e) => fxItem(e, web, true));
  const motion = MOTION_ITEMS.map((m) => motionItem(m, web, true));
  const apps = APP_ITEMS.map((a) => appItem(a, web, true));
  const sounds = SOUND_ITEMS.map((x) => soundItem(x, web, true));
  const gradients = GRADIENT_ITEMS.map((g) => gradientItem(g, true));
  const items = [...sections, pack, ...ui, ...fx, ...motion, ...apps, ...sounds, ...gradients, ...themes];
  const index = {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 'designlang',
    homepage: 'https://designlang.app/library',
    items: [...SECTIONS.map((s) => sectionItem(s, web, false)), pack, ...UI_ITEMS.map((c) => uiItem(c, web, false)), ...FX_ITEMS.map((e) => fxItem(e, web, false)), ...MOTION_ITEMS.map((m) => motionItem(m, web, false)), ...APP_ITEMS.map((a) => appItem(a, web, false)), ...SOUND_ITEMS.map((x) => soundItem(x, web, false)), ...GRADIENT_ITEMS.map((g) => gradientItem(g, false)), ...themes].map(({ $schema, ...item }) => item),
  };
  return { items, index };
}

// What the public site serves: everything, with its source. One rule decides:
// an item is published unless it is held. A held effect is not in the
// catalogue at all (HELD_EFFECTS in effects.js), so it never reaches here;
// the filter below is a second lock on the same door.
export const isPublished = (slug) => !HELD_EFFECTS.includes(slug);
export const isPublicItem = (item) => isPublished(item.name);
export function publicRegistry(opts) {
  const { items, index } = buildRegistry(opts);
  return { items: items.filter(isPublicItem), index: { ...index, items: index.items.filter(isPublicItem) } };
}

export const installCommand = (name, url = REGISTRY_URL) => `npx shadcn@latest add ${url}/${name}.json`;
