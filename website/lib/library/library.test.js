import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENTS, SECTION_COUNT } from '../packs/offer.js';
import { GROUPS, SECTIONS, THEME_KEYS } from './sections.js';
import { buildRegistry, publicRegistry, isPublicItem, FREE_SECTIONS, REGISTRY_URL, installCommand } from './registry.js';
import { readdirSync } from 'node:fs';
import { creditsMarkdown, CREDITS } from './credits.js';
import { PACK_TOKENS } from '../packs/theme.js';
import { readabilityRows, readabilitySummary } from './view.js';
import { UI_GROUPS, UI_ITEMS } from './ui.js';
import { ALL_ITEMS, KINDS } from './catalog.js';
import { lintSource } from './rules.js';
import { indexableRoutes } from '../seo/routes.js';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');
const read = (rel) => readFileSync(join(WEB, rel), 'utf8');

test('every section promised on /packs exists, in the same groups and order', () => {
  assert.equal(SECTIONS.length, SECTION_COUNT);
  assert.deepEqual(GROUPS.map((g) => [g.group, g.sections.map((s) => s.name)]), CONTENTS);
  assert.equal(new Set(SECTIONS.map((s) => s.slug)).size, SECTIONS.length);
});

test('each section file exports its component and says whether it runs in the browser', () => {
  for (const s of SECTIONS) {
    const src = read(s.file);
    assert.match(src, new RegExp(`export function ${s.component}\\(`), s.slug);
    assert.equal(src.startsWith('"use client"'), s.client, `${s.slug} client flag`);
    assert.match(src, /from "@\/lib\/utils"/, `${s.slug} uses cn()`);
    assert.match(src, /no third-party code/, `${s.slug} states its origin`);
  }
});

test('sections take every colour from the theme, and never set the accent as text', () => {
  for (const s of SECTIONS) {
    const src = read(s.file);
    assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b(?!["a-z-])/, `${s.slug} has a literal colour`);
    assert.doesNotMatch(src, /\b(?:bg|text|border|fill|stroke|outline)-(?:white|black|(?:gray|slate|zinc|neutral|stone|red|blue|green|amber|violet|indigo)-\d+)/, `${s.slug} uses a fixed palette colour`);
    // The accent is only ever a fill with its own ink on top: as text on the
    // page it fails contrast for brands such as PostHog.
    assert.doesNotMatch(src, /\btext-primary(?!-foreground)/, `${s.slug} sets text in the accent`);
    assert.doesNotMatch(src, /\bdark:/, `${s.slug} has a dark: variant; the theme decides`);
  }
});

test('interactive sections respect reduced motion wherever they animate', () => {
  for (const s of SECTIONS) {
    for (const line of read(s.file).split('\n')) {
      if (/\btransition-/.test(line)) assert.match(line, /motion-reduce:transition-none/, `${s.slug}: ${line.trim().slice(0, 60)}`);
      // Keyframe animations only ever run behind motion-safe:.
      for (const m of line.matchAll(/(\S*)animate-[a-z-]+/g)) assert.match(m[1], /motion-safe:$/, `${s.slug}: ${m[0]}`);
    }
  }
});

test('the registry on disk is what the sources build to', () => {
  const { items, index } = buildRegistry({ web: WEB });
  assert.equal(items.length, SECTIONS.length + 1 + UI_ITEMS.length + 3);
  const pub = publicRegistry({ web: WEB });
  for (const item of pub.items) assert.deepEqual(JSON.parse(read(`public/r/${item.name}.json`)), item, `${item.name} is stale: run node scripts/build-library.mjs`);
  assert.deepEqual(JSON.parse(read('public/r/registry.json')), pub.index);
  assert.deepEqual(JSON.parse(read('registry.json')), index);
});

test('only the free sections and the themes are published with source', () => {
  const served = readdirSync(new URL('../../public/r/', import.meta.url)).filter((f) => f !== 'registry.json').map((f) => f.replace('.json', '')).sort();
  assert.deepEqual(served, [...FREE_SECTIONS, 'theme-linear', 'theme-posthog', 'theme-stripe'].sort());
  const { items } = buildRegistry({ web: WEB });
  for (const item of items.filter(isPublicItem)) {
    for (const dep of item.registryDependencies || []) {
      const m = String(dep).match(/designlang\.app\/r\/(.+)\.json/);
      if (m) assert.ok(served.includes(m[1]), `${item.name} depends on unpublished ${m[1]}`);
    }
  }
});

test('registry items follow the shadcn schema fields the CLI reads', () => {
  const { items } = buildRegistry({ web: WEB });
  for (const item of items) {
    assert.equal(item.$schema, 'https://ui.shadcn.com/schema/registry-item.json');
    assert.match(item.name, /^[a-z0-9-]+$/);
    assert.match(item.type, /^registry:(block|ui|theme)$/);
  }
  for (const s of SECTIONS) {
    const item = items.find((i) => i.name === s.slug);
    assert.deepEqual(item.registryDependencies, ['utils']);
    assert.equal(item.files.length, 1);
    assert.equal(item.files[0].type, 'registry:component');
    assert.equal(item.files[0].target, `@components/website-pack/${s.slug}.tsx`);
    assert.equal(item.files[0].content, read(s.file));
    assert.deepEqual(item.cssVars.theme, PACK_TOKENS);
  }
  const pack = items.find((i) => i.name === 'website-pack');
  assert.deepEqual(pack.registryDependencies, SECTIONS.map((s) => `${REGISTRY_URL}/${s.slug}.json`));
  assert.equal(installCommand('navbar'), 'npx shadcn@latest add https://designlang.app/r/navbar.json');
});

test('every class a pack token creates is one the sections use, and the other way round', () => {
  const all = SECTIONS.map((s) => read(s.file)).join('\n');
  for (const cls of ['text-display', 'text-title', 'text-body', 'font-pack-display', 'font-pack-heading', 'tracking-display', 'rounded-button', 'rounded-card']) assert.ok(all.includes(cls), cls);
  // shadcn's own theme defines --font-heading as a family; these would clash.
  assert.doesNotMatch(all, /\bfont-(?:heading|display)\b/);
});

test('a preview page exists for every section and component, and for the whole pack', () => {
  for (const slug of [...ALL_ITEMS.map((s) => s.slug), 'all']) {
    const html = read(`public/library-preview/${slug}.html`);
    assert.match(html, new RegExp(`data-slug="${slug}"`));
    assert.match(html, /name="robots" content="noindex"/);
  }
  for (const key of THEME_KEYS.filter((k) => k !== 'none')) assert.ok(read('public/library-preview/preview.css').includes(`[data-theme=${key}]`) || read('public/library-preview/preview.css').includes(`[data-theme="${key}"]`), key);
});

test('measured readability: every section passes in every fitted theme and fits 360px', () => {
  for (const s of SECTIONS) {
    const rows = readabilityRows(s.slug);
    assert.deepEqual(rows.map((r) => r.key), THEME_KEYS, s.slug);
    for (const r of rows.filter((x) => x.key !== 'none')) {
      assert.ok(r.pass, `${s.slug} in ${r.key}`);
      assert.equal(r.cells[4].text, 'Yes', `${s.slug} in ${r.key} fits 360px`);
    }
    assert.equal(rows.find((r) => r.key === 'none').cells[4].text, 'Yes', `${s.slug} unfitted fits 360px`);
  }
  const sum = readabilitySummary();
  assert.equal(readabilitySummary('section').fittedChecks, SECTIONS.length * 3);
  assert.equal(sum.fittedChecks, ALL_ITEMS.length * 3);
  assert.equal(sum.fittedPass, sum.fittedChecks);
});

test('credits: the file matches the list, and every source has a licence and a link', () => {
  assert.equal(read('registry/CREDITS.md'), creditsMarkdown());
  for (const c of CREDITS) {
    assert.ok(c.licence && /^https:\/\//.test(c.url), c.name);
  }
});

// The UI components and app screens.

test('the UI half of the library: 31 items in five groups, none sharing a name with a section', () => {
  assert.equal(UI_ITEMS.length, 31);
  assert.deepEqual(UI_GROUPS.map((g) => g.group), ['Buttons and inputs', 'Overlays', 'Navigation', 'Data display', 'App screens']);
  assert.equal(new Set(ALL_ITEMS.map((s) => s.slug)).size, ALL_ITEMS.length);
  assert.deepEqual(KINDS.map((k) => k.label), ['Website sections', 'UI components']);
  for (const c of UI_ITEMS) {
    assert.ok(c.name && c.summary.length > 30 && c.access.length > 30, `${c.slug} is described`);
    assert.doesNotMatch(`${c.summary} ${c.access}`, /[\u2014\u{1F300}-\u{1FAFF}]/u, `${c.slug} copy`);
  }
});

test('each UI file exports its component, follows the colour and motion rules, and credits Radix where it uses it', () => {
  for (const c of UI_ITEMS) {
    const src = read(c.file);
    assert.match(src, new RegExp(`export (?:function|const) ${c.component}\\b`), `${c.slug} exports ${c.component}`);
    assert.equal(src.startsWith('"use client"'), c.client, `${c.slug} client flag`);
    assert.deepEqual(lintSource(src), [], c.slug);
    assert.deepEqual(lintSource(read(`registry/ui/demos/${c.slug}.tsx`)), [], `${c.slug} demo`);
    const radix = /from "radix-ui"/.test(src);
    assert.equal(radix, c.radix, `${c.slug} radix flag`);
    if (radix) assert.match(src, /Built on Radix/, `${c.slug} credits Radix`);
    // One file each: nothing imported from a sibling, so it installs alone.
    assert.doesNotMatch(src, /from "\.\.?\//, `${c.slug} imports a sibling file`);
  }
});

test('UI components are in the registry index but none is published', () => {
  const { items } = buildRegistry({ web: WEB });
  for (const c of UI_ITEMS) {
    const item = items.find((i) => i.name === c.slug);
    assert.equal(item.files[0].target, `@components/designlang/${c.slug}.tsx`);
    assert.deepEqual(item.dependencies, c.radix ? ['radix-ui'] : undefined);
    assert.equal(isPublicItem(item), false, c.slug);
    assert.equal(existsSync(join(WEB, `public/r/${c.slug}.json`)), false, `${c.slug} must not be in public/r`);
  }
});

test('measured readability: every UI component passes in every fitted theme and fits 360px', () => {
  for (const c of UI_ITEMS) {
    const rows = readabilityRows(c.slug);
    assert.deepEqual(rows.map((r) => r.key), THEME_KEYS, c.slug);
    for (const r of rows.filter((x) => x.key !== 'none')) {
      assert.ok(r.pass, `${c.slug} in ${r.key}`);
      assert.equal(r.cells[4].text, 'Yes', `${c.slug} in ${r.key} fits 360px`);
    }
  }
});

test('every section and component page is in the sitemap', () => {
  const paths = indexableRoutes().map((r) => r.path);
  for (const s of ALL_ITEMS) assert.ok(paths.includes(`/library/${s.slug}`), s.slug);
});
