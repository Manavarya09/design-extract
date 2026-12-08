import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENTS, SECTION_COUNT } from '../packs/contents.js';
import { GROUPS, SECTIONS, THEME_KEYS } from './sections.js';
import { buildRegistry, publicRegistry, isPublicItem, isPublished, REGISTRY_URL, installCommand, shipped as shippedSource } from './registry.js';
import { FX_GROUPS, FX_ITEMS, FX_PLANNED, FX_KIT, FX_SOURCES, HELD_EFFECTS, checkControls } from './effects.js';
import { readdirSync } from 'node:fs';
import { creditsMarkdown, CREDITS } from './credits.js';
import { PACK_TOKENS } from '../packs/theme.js';
import { readabilityRows, readabilitySummary, tabThemes } from './view.js';
import { UI_GROUPS, UI_ITEMS } from './ui.js';
import { ALL_ITEMS, KINDS } from './catalog.js';
import { MOTION_ITEMS } from './motion.js';
import { lintSource, lintEffect } from './rules.js';
import { indexableRoutes } from '../seo/routes.js';
import { APP_GROUPS, APP_GROUP_NAMES, APP_ITEMS, checkScreen } from './mobile.js';
import { ALIASES } from './search.js';
import { SOUND_ITEMS, SOUND_GROUPS, SOUND_GROUP_NAMES, SOUND_MADE, checkSoundMeta } from './sounds.js';
import { GRADIENT_ITEMS, GRADIENT_GROUPS, GRADIENT_GROUP_NAMES, cssOf, tailwindOf, componentOf, gradientDefaults, inBrand, shuffled, svgOf } from './gradients.js';
import { stripTypeScriptTypes } from 'node:module';
import { SHADER_NAMES, RUNTIME_TS, fragmentOf as shaderFragment } from './shaders.js';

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
  assert.equal(items.length, SECTIONS.length + 1 + UI_ITEMS.length + FX_ITEMS.length + MOTION_ITEMS.length + APP_ITEMS.length + SOUND_ITEMS.length + GRADIENT_ITEMS.length + 3);
  const pub = publicRegistry({ web: WEB });
  for (const item of pub.items) assert.deepEqual(JSON.parse(read(`public/r/${item.name}.json`)), item, `${item.name} is stale: run node scripts/build-library.mjs`);
  assert.deepEqual(JSON.parse(read('public/r/registry.json')), pub.index);
  assert.deepEqual(JSON.parse(read('registry.json')), index);
});

test('everything is published with source, except what is held', () => {
  const served = readdirSync(new URL('../../public/r/', import.meta.url)).filter((f) => f !== 'registry.json').map((f) => f.replace('.json', '')).sort();
  const all = [...ALL_ITEMS.map((x) => x.slug), ...SOUND_ITEMS.map((x) => x.registryName), ...GRADIENT_ITEMS.map((x) => x.registryName), 'website-pack', 'theme-linear', 'theme-posthog', 'theme-stripe'].sort();
  assert.deepEqual(served, all);
  for (const slug of HELD_EFFECTS) {
    assert.equal(isPublished(slug), false, slug);
    assert.ok(!served.includes(slug), `${slug} is held and must not be in public/r`);
  }
  for (const x of ALL_ITEMS) {
    const shipped = JSON.parse(read(`public/r/${x.slug}.json`));
    assert.equal(shipped.files[0].content, shippedSource(read(x.file)), `${x.slug}: the shipped file is not the source`);
    for (const f of shipped.files) assert.ok(f.content && f.content.length > 40, `${x.slug}: ${f.path} ships empty`);
  }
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
    assert.match(item.type, /^registry:(block|ui|theme|lib)$/);
  }
  for (const s of SECTIONS) {
    const item = items.find((i) => i.name === s.slug);
    assert.deepEqual(item.registryDependencies, ['utils']);
    assert.equal(item.files.length, 1);
    assert.equal(item.files[0].type, 'registry:component');
    assert.equal(item.files[0].target, `@components/website-pack/${s.slug}.tsx`);
    assert.equal(item.files[0].content, shippedSource(read(s.file)));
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

test('the UI half of the library: 42 items in six groups, none sharing a name with a section', () => {
  assert.equal(UI_ITEMS.length, 42);
  assert.deepEqual(UI_GROUPS.map((g) => g.group), ['Buttons and inputs', 'Overlays', 'Navigation', 'Data display', 'AI', 'App screens']);
  assert.equal(new Set(ALL_ITEMS.map((s) => s.slug)).size, ALL_ITEMS.length);
  assert.deepEqual(KINDS.map((k) => k.label), ['Website sections', 'UI components', 'Effects', 'Motion', 'Mobile app screens']);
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

test('UI components are in the registry and published', () => {
  const { items } = buildRegistry({ web: WEB });
  for (const c of UI_ITEMS) {
    const item = items.find((i) => i.name === c.slug);
    assert.equal(item.files[0].target, `@components/designlang/${c.slug}.tsx`);
    assert.deepEqual(item.dependencies, c.radix ? ['radix-ui'] : undefined);
    assert.equal(isPublicItem(item), true, c.slug);
    assert.equal(existsSync(join(WEB, `public/r/${c.slug}.json`)), true, `${c.slug} must be in public/r`);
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

// ---------------------------------------------------------------------------
// Effects.

test('the effects: six groups, at least 45, every one complete, no slug or name used twice', () => {
  assert.deepEqual(FX_GROUPS.map((g) => g.group), ['Text', 'Motion and interaction', 'Backgrounds', 'Page showpieces', 'Premium sections', 'Animated components']);
  for (const g of FX_GROUPS) assert.ok(g.items.length >= 6, `${g.group} has ${g.items.length}`);
  assert.ok(FX_ITEMS.length >= 45, `${FX_ITEMS.length} effects`);
  assert.ok(FX_GROUPS.find((g) => g.group === 'Backgrounds').items.length >= 14);
  // Every effect in the planned list is written; nothing is listed and missing.
  for (const slug of FX_PLANNED) assert.ok(FX_ITEMS.some((e) => e.slug === slug), `${slug} is planned but not written`);
  assert.equal(new Set(ALL_ITEMS.map((s) => s.slug)).size, ALL_ITEMS.length);
  assert.equal(new Set(FX_ITEMS.map((e) => e.name)).size, FX_ITEMS.length);
  assert.ok(KINDS.some((k) => k.key === 'fx' && k.label === 'Effects'));
});

test('an adapted effect names an allowed source, keeps its notice, and is credited; the rest say they are ours', () => {
  for (const e of FX_ITEMS) {
    const src = read(e.file);
    const meta = JSON.parse(read(`registry/effects/meta/${e.slug}.json`));
    if (meta.source) {
      assert.ok(FX_SOURCES[meta.source.library], `${e.slug}: ${meta.source.library} is not an allowed source`);
      assert.ok(src.includes(FX_SOURCES[meta.source.library].copyright), `${e.slug} keeps the copyright line`);
      assert.match(src, /Permission is hereby granted, free of charge/, e.slug);
      // The notice travels with the file that is served for installing.
      const shipped = JSON.parse(read(`public/r/${e.slug}.json`)).files[0].content;
      assert.ok(shipped.includes(FX_SOURCES[meta.source.library].copyright) && /Permission is hereby granted, free of charge/.test(shipped), `${e.slug}: the shipped file lost its notice`);
      assert.ok(CREDITS.some((c) => c.name === meta.source.library && c.used.includes(e.name)), `${e.slug} is in the credits`);
    } else {
      assert.match(src.split('\n').slice(0, 40).join('\n'), /no third-party code/, e.slug);
    }
    assert.doesNotMatch(src, /react ?bits|aceternity|hover\.dev|21st\.dev|catalyst/i, e.slug);
  }
});

test('each effect keeps the source rules, exports its component and has a demo', () => {
  for (const e of FX_ITEMS) {
    const src = read(e.file);
    assert.deepEqual(lintEffect(src), [], e.slug);
    assert.match(src, new RegExp(`export function ${e.component}\\(`), e.slug);
    const demo = read(`registry/effects/demos/${e.slug}.tsx`);
    assert.deepEqual(lintSource(demo), [], `${e.slug} demo`);
    assert.match(demo, /export default function Demo\(/, e.slug);
    assert.ok(e.summary && e.summary.length <= 200, `${e.slug} summary`);
    assert.ok(e.access, `${e.slug} access notes`);
  }
  assert.deepEqual(lintEffect(read(FX_KIT)).filter((p) => !/reduced motion/.test(p)), []);
});

test('each effect has controls that name real props, with defaults inside their limits', () => {
  for (const e of FX_ITEMS) {
    assert.deepEqual(checkControls(e.slug, e.controls), []);
    const src = read(e.file);
    for (const c of e.controls) assert.match(src, new RegExp(`\\b${c.prop}\\b`), `${e.slug}: ${c.prop}`);
  }
});

test('effects: in the registry index without source, and served with it', () => {
  const { items, index } = buildRegistry({ web: WEB });
  const pub = publicRegistry({ web: WEB });
  for (const e of FX_ITEMS) {
    const item = items.find((i) => i.name === e.slug);
    assert.equal(item.type, 'registry:ui');
    assert.deepEqual(item.categories, ['effects']);
    assert.equal(item.files[0].content, shippedSource(read(e.file)));
    assert.equal(item.files.length, e.kit ? 2 : 1, `${e.slug} brings the kit when it uses it`);
    assert.ok(index.items.find((i) => i.name === e.slug && !i.files[0].content), `${e.slug} is in the index without source`);
    assert.equal(isPublished(e.slug), true);
    assert.ok(pub.items.find((i) => i.name === e.slug), `${e.slug} is not published`);
    assert.ok(existsSync(join(WEB, `public/r/${e.slug}.json`)), `${e.slug} is not in public/r`);
  }
  assert.ok(!existsSync(join(WEB, 'public/r/fx.json')));
});

test('effects only depend on what the credits list', () => {
  const credited = CREDITS.map((c) => c.name.toLowerCase());
  for (const e of FX_ITEMS) for (const dep of e.deps) assert.ok(credited.includes(dep), `${e.slug} imports ${dep}, which the credits do not list`);
});

test('effect previews: their own script, a page each, measured in the still state, in the sitemap', () => {
  assert.ok(existsSync(join(WEB, 'public/library-preview/fx/preview-fx.mjs')));
  const ui = read('public/library-preview/preview-ui.js');
  for (const e of FX_ITEMS) {
    const html = read(`public/library-preview/${e.slug}.html`);
    assert.match(html, /data-script="fx\/preview-fx\.mjs\?v=[0-9a-f]{10}"/, e.slug);
    const rows = readabilityRows(e.slug);
    assert.deepEqual(rows.map((r) => r.key), ['dl', ...THEME_KEYS], e.slug);
    for (const r of rows.filter((x) => x.key !== 'none')) {
      assert.ok(r.pass, `${e.slug} in ${r.key}`);
      assert.equal(r.cells[4].text, 'Yes', `${e.slug} in ${r.key} fits 360px`);
    }
    assert.ok(indexableRoutes().some((r) => r.path === `/library/${e.slug}`), `${e.slug} in the sitemap`);
  }
  // The UI script must not have grown by taking the effects in.
  assert.ok(!ui.includes('dlFx'), 'the effects host is not in the UI script');
});

// ---------------------------------------------------------------------------
// Mobile app screens.

test('mobile screens: complete, in a known group, runnable in React Native, previews only', () => {
  assert.ok(KINDS.some((k) => k.key === 'app' && k.label === 'Mobile app screens'));
  assert.deepEqual(APP_GROUPS.map((g) => g.group), APP_GROUP_NAMES);
  assert.ok(APP_ITEMS.length >= 1);
  assert.equal(new Set(APP_ITEMS.map((s) => s.name)).size, APP_ITEMS.length);
  const metas = readdirSync(join(WEB, 'registry/mobile/meta')).length;
  assert.equal(APP_ITEMS.length, metas, 'every screen with a meta file is listed (its group is a known one, and its files exist)');
  const { index } = buildRegistry({ web: WEB });
  for (const s of APP_ITEMS) {
    assert.match(s.slug, /^mobile-[a-z0-9-]+$/);
    const src = read(s.file);
    assert.deepEqual(checkScreen(s.file, src), []);
    assert.deepEqual(checkScreen(s.demo, read(s.demo)), []);
    assert.match(src, new RegExp(`export function ${s.component}\\(`), s.slug);
    assert.match(src, /^\/\/ designlang mobile: /, s.slug);
    for (const key of ['name', 'summary', 'access']) assert.ok(s[key], `${s.slug} needs ${key}`);
    assert.doesNotMatch(`${s.summary} ${s.access} ${src}`, /[\u2014\u{1F300}-\u{1FAFF}]/u, `${s.slug} copy`);
    // Published like everything else, as one React Native file and the icons.
    const item = index.items.find((i) => i.name === s.slug);
    assert.ok(item, s.slug);
    assert.equal(item.files[0].target, `@components/mobile/${s.id}.tsx`);
    assert.ok(existsSync(join(WEB, `public/r/${s.slug}.json`)));
  }
  // The stand-ins are only for the previews: nothing installable imports them.
  for (const s of APP_ITEMS) assert.ok(!/preview\/shims/.test(read(s.file)));
});

test('mobile previews: a page each in the phone frame, their own script, measured, in the sitemap', () => {
  assert.ok(existsSync(join(WEB, 'public/library-preview/preview-app.js')));
  for (const s of APP_ITEMS) {
    const html = read(`public/library-preview/${s.slug}.html`);
    assert.match(html, /data-script="preview-app\.js\?v=[0-9a-f]{10}"/, s.slug);
    assert.match(html, /class="rn-view/, s.slug);
    const rows = readabilityRows(s.slug);
    assert.deepEqual(rows.map((r) => r.key), ['stripe', 'linear', 'posthog', 'dl', 'none'], s.slug);
    for (const r of rows.filter((x) => x.key !== 'none')) {
      assert.ok(r.pass, `${s.slug} in ${r.key}`);
      assert.equal(r.cells[4].text, 'Yes', `${s.slug} in ${r.key} fits 360px`);
    }
    assert.ok(indexableRoutes().some((r) => r.path === `/library/${s.slug}`), `${s.slug} in the sitemap`);
  }
  // The other scripts did not take React Native's stand-ins in.
  for (const f of ['preview.js', 'preview-ui.js']) assert.ok(!read(`public/library-preview/${f}`).includes('rn-view'), f);
});

test('your brand: every reading on file gets a theme whose pairs meet their ratios', async () => {
  const { parseBrand } = await import('../brands/parse.js');
  const { liveTheme, hostOf, slugOf } = await import('./yours.js');
  const { readdirSync } = await import('node:fs');
  const dir = join(WEB, 'public/gallery');
  const slugs = readdirSync(dir).filter((d) => !d.startsWith('_') && !d.includes('.'));
  assert.ok(slugs.length >= 30);
  for (const slug of slugs) {
    const md = read(`public/gallery/${slug}/${slug}-design-language.md`);
    let tokens = null;
    try { tokens = JSON.parse(read(`public/gallery/${slug}/${slug}-design-tokens.json`)); } catch { /* optional */ }
    const t = liveTheme(parseBrand(slug, md, tokens));
    assert.ok(t.pass, `${slug}: ${JSON.stringify(t.checks.filter((k) => !k.pass))}`);
    // Only names and values the preview's boot script will accept.
    for (const [k, v] of Object.entries(t.vars)) { assert.match(k, /^--[a-z-]+$/, slug); assert.match(v, /^[#\w\s.,()%'-]+$/, `${slug} ${k}`); }
    assert.notEqual(t.colours.primary, '#0000ee', `${slug}: the browser's link blue is not a brand colour`);
  }
  // A reading with almost nothing in it still gets a readable theme.
  const bare = liveTheme({ host: 'x.test', colors: { roles: [], neutrals: [], backgrounds: [], text: [] }, typeScale: [], radii: [], fonts: [] });
  assert.ok(bare.pass);
  assert.equal(hostOf('https://www.Stripe.com/pricing'), 'stripe.com');
  assert.equal(hostOf('not a site'), null);
  assert.equal(slugOf('stripe.com'), 'stripe-com');
});

test('the switch offers Not fitted first and Your brand, and no other company', () => {
  assert.deepEqual(tabThemes('section').map((t) => t.key), ['none', 'yours']);
  assert.deepEqual(tabThemes('fx').map((t) => t.key), ['dl', 'none', 'yours']);
  assert.deepEqual(tabThemes('app').map((t) => t.key), ['none', 'dl', 'yours']);
});

test('held effects: source kept, absent from the catalogue, the routes, the registry and everything under public/', () => {
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
  const shipped = [...walk('public/library-preview'), ...walk('public/library-poster'), ...walk('public/r'), ...walk('public/library-prompt')];
  const routes = indexableRoutes().map((r) => r.path);
  const registry = readFileSync('registry.json', 'utf8');
  const measured = Object.keys(JSON.parse(readFileSync('lib/library/readability.json', 'utf8')).sections);
  for (const slug of HELD_EFFECTS) {
    assert.ok(existsSync(`registry/effects/${slug}.tsx`), `${slug}: the source stays in the repo`);
    assert.ok(!ALL_ITEMS.some((x) => x.slug === slug), `${slug} is in the catalogue`);
    assert.ok(!FX_PLANNED.includes(slug), `${slug} is in the planned list`);
    assert.ok(!routes.includes(`/library/${slug}`), `${slug} has a route`);
    assert.ok(!registry.includes(slug), `${slug} is in registry.json`);
    assert.ok(!measured.includes(slug), `${slug} is in the measurements`);
    assert.ok(!creditsMarkdown().includes(slug), `${slug} is in the credits`);
    assert.ok(!(slug in JSON.parse(readFileSync('lib/library/posters.json', 'utf8'))), `${slug} has a card picture`);
    assert.ok(!(slug in ALIASES), `${slug} is in the search's other names`);
    for (const f of shipped) {
      assert.ok(!f.includes(slug), `${slug}: ${f} ships`);
      if (/\.(html|json|md)$/.test(f) || f.endsWith('preview-fx.mjs')) assert.ok(!readFileSync(f, 'utf8').includes(slug), `${slug} is named in ${f}`);
    }
  }
});

test('card pictures: one for every item, small, and every preview file is addressed with a version', () => {
  const posters = JSON.parse(readFileSync('lib/library/posters.json', 'utf8'));
  for (const item of ALL_ITEMS) {
    assert.ok(posters[item.slug], `${item.slug} has no card picture`);
    const file = `public/library-poster/${item.slug}.webp`;
    assert.ok(existsSync(file), `${file} is missing`);
    assert.ok(readFileSync(file).length < 64 * 1024, `${file} is over 64 KB`);
    const html = readFileSync(`public/library-preview/${item.slug}.html`, 'utf8');
    assert.match(html, /href="preview\.css\?v=[0-9a-f]{10}"/, `${item.slug}: the stylesheet has no version`);
    assert.match(html, /data-script="[\w/.-]+\?v=[0-9a-f]{10}"/, `${item.slug}: the script has no version`);
  }
  assert.equal(Object.keys(posters).length, ALL_ITEMS.length, 'a picture with no item');
  const css = readFileSync('public/library-preview/preview.css', 'utf8');
  for (const m of css.matchAll(/url\(["']?(fonts\/[^"')]+)/g)) assert.match(m[1], /\?v=[0-9a-f]{10}$/, `${m[1]} has no version`);
});

test('the sounds: 34 recipes in six groups, each with its meta, its material and a registry item', () => {
  assert.equal(SOUND_ITEMS.length, 34);
  assert.deepEqual(SOUND_GROUPS.map((g) => g.group), SOUND_GROUP_NAMES);
  const { items } = buildRegistry({ web: WEB });
  for (const s of SOUND_ITEMS) {
    const meta = JSON.parse(read(`registry/sounds/meta/${s.id}.json`));
    assert.deepEqual(checkSoundMeta(s.id, meta, read(s.file)), [], s.id);
    assert.ok(SOUND_MADE[s.id], `${s.id} says what it is made of`);
    assert.match(read(s.file), new RegExp(`export function ${s.play}\\(`), `${s.id} exports ${s.play}`);
    const item = items.find((i) => i.name === s.registryName);
    assert.ok(item, `${s.registryName} is in the registry`);
    assert.equal(item.type, 'registry:lib');
    assert.deepEqual(item.files.map((f) => f.target), [`@components/sounds/${s.id}.ts`, '@components/sounds/lib/sound.ts']);
  }
  const bundle = read('public/library-sound/sounds.js');
  for (const s of SOUND_ITEMS) assert.ok(bundle.includes(s.play) || bundle.includes(`"${s.id}"`) || bundle.includes(s.id), `${s.id} is in the preview bundle`);
});

test('every shipped file keeps its header where the shadcn CLI keeps it: after the imports, never above the first statement', () => {
  const { items } = buildRegistry({ web: WEB });
  for (const item of items) for (const f of item.files || []) {
    if (!f.content || !/\.tsx?$/.test(f.path)) continue;
    const first = f.content.split('\n').find((l) => l.trim() && !/^\s*["']use client["']/.test(l));
    assert.doesNotMatch(first, /^\s*(\/\/|\/\*)/, `${item.name}: ${f.path} starts with a comment, which the CLI would delete`);
  }
});

test('the gradients: 52 recipes in nine groups, each writing CSS, Tailwind and a component', () => {
  assert.equal(GRADIENT_ITEMS.length, 52);
  assert.deepEqual(GRADIENT_GROUPS.map((g) => g.group), GRADIENT_GROUP_NAMES);
  for (const g of GRADIENT_GROUPS) assert.ok(g.items.length >= 3, `${g.group} has at least three`);
  const names = new Set();
  for (const g of GRADIENT_ITEMS) {
    assert.ok(!names.has(g.name), `${g.id}: name is unique`);
    names.add(g.name);
    assert.ok(g.summary.length <= 200 && !/[\u2014\u{1F300}-\u{1FAFF}]/u.test(`${g.name} ${g.summary}`), `${g.id}: summary is short, with no em dash or emoji`);
    const v = gradientDefaults(g);
    const css = cssOf(g, v, 'x');
    assert.ok(!/undefined|null|NaN/.test(css), `${g.id}: CSS has no holes`);
    if (g.render === 'webgl') assert.ok(SHADER_NAMES.includes(g.shader) && g.colours.length === 4, `${g.id}: a known shader and four colours`);
    else if (g.render === 'svg') for (let i = 0; i < g.colours.length; i += 1) assert.ok(svgOf(g, v).includes(`fill="${v.colours[i]}"`), `${g.id}: every colour is drawn`);
    else for (let i = 1; i <= g.colours.length; i += 1) assert.ok(css.includes(`var(--g${i})`), `${g.id}: every stop is used`);
    if (g.motion && g.render !== 'webgl') {
      assert.match(css, /prefers-reduced-motion: reduce/, `${g.id}: stops for reduced motion`);
      assert.ok(!/animation/.test(cssOf(g, { ...v, motion: 'off' }, 'x')), `${g.id}: still means still`);
    }
    assert.match(tailwindOf(g, v), new RegExp(`@utility gradient-${g.id} \\{`));
    const tsx = componentOf(g);
    assert.match(tsx, new RegExp(`export function ${g.component}\\(`));
    assert.match(tsx, g.render ? /\n\/\/ designlang gradient: / : /^\/\/ designlang gradient: /);
    if (g.render === 'webgl') {
      assert.ok(tsx.startsWith('"use client"'), `${g.id}: a client component`);
      assert.ok(tsx.includes(shaderFragment(g.shader)), `${g.id}: carries its shader`);
      assert.ok(tsx.includes(RUNTIME_TS), `${g.id}: carries the runtime`);
    }
    if (g.render === 'svg') {
      // The component draws the same SVG as the site, from its props.
      const src = stripTypeScriptTypes(tsx.slice(tsx.indexOf('const ALIGN'), tsx.indexOf('const CSS')));
      const paint = new Function(`${src}; return paint;`)();
      const w = { ...v, colours: shuffled(v, 140).colours, blur: 40, warp: 90, seed: 321, angle: g.angle == null ? 0 : 12 };
      assert.equal(paint(w.colours, v.base, w.blur, w.warp, w.seed, w.angle), svgOf(g, w), `${g.id}: the component's drawing matches the site's`);
    }
    assert.equal(read(g.file), tsx, `${g.file} is stale: run node scripts/build-library.mjs`);
    // Brand fitting and shuffling keep the shape of the values.
    const b = inBrand(g, v, { colours: { primary: '#0f766e', background: '#ffffff' } });
    assert.equal(b.colours.length, v.colours.length);
    assert.ok(b.colours.every((c) => /^#[0-9a-f]{6}$/.test(c)), `${g.id}: brand colours are hex`);
    assert.ok(shuffled(v, 90).colours.every((c) => /^#[0-9a-f]{6}$/.test(c)));
  }
});

test('the WebGL runtime the components carry is the one the site runs, with types', () => {
  const js = read('lib/library/shader-runtime.js').split('// runtime:start')[1].split('// runtime:end')[0];
  const flat = (x) => x.replace(/\s+/g, '');
  assert.equal(flat(stripTypeScriptTypes(RUNTIME_TS)), flat(js), 'shaders.js RUNTIME_TS and shader-runtime.js have drifted apart');
});

test('every WebGL shader is GLSL ES 1.0 that reads only the uniforms the runtime sets', () => {
  const set = ['uTime', 'uRes', 'uColors', 'uBase', 'uScale', 'uFlow', 'uSeed', 'uGrain'];
  for (const name of SHADER_NAMES) {
    const src = shaderFragment(name);
    assert.match(src, /^precision highp float;/, `${name}: sets a precision`);
    assert.match(src, /void main\(\)/, `${name}: has a main`);
    assert.match(src, /gl_FragColor = vec4\(finish\(/, `${name}: ends through finish(), which adds the grain`);
    for (const [, u] of src.matchAll(/uniform \w+ (\w+)/g)) assert.ok(set.includes(u.replace(/\[.*$/, '')), `${name}: ${u} is set by the runtime`);
    assert.ok(!/texture2D|#version|\bin\s+vec|\bout\s+vec/.test(src), `${name}: stays WebGL 1`);
  }
});

test('sections, components and screens get live controls from their own types', async () => {
  const { liveControls } = await import('./live-controls.js');
  let withControls = 0;
  for (const s of ALL_ITEMS.filter((x) => ['section', 'ui', 'app'].includes(x.kind))) {
    const src = read(s.file);
    const controls = liveControls(src, s.component);
    if (controls.length) withControls += 1;
    for (const c of controls) {
      assert.ok(new RegExp(`\\b${c.prop}\\??:`).test(src), `${s.slug}: ${c.prop} is a real prop`);
      if (c.type === 'range') assert.ok(c.min < c.max && c.default >= c.min && c.default <= c.max && c.step > 0, `${s.slug}: ${c.prop} range holds its default`);
      if (c.type === 'select') assert.ok(c.options.some((o) => o.value === c.default), `${s.slug}: ${c.prop} default is an option`);
      if (c.type === 'toggle') assert.equal(typeof c.default, 'boolean');
      if (c.type === 'text') assert.equal(typeof c.default, 'string');
    }
  }
  assert.ok(withControls >= 100, `${withControls} items have live controls`);
});

test('a prompt names every part its file exports and spells out keyof types', async () => {
  const { promptFor, exportsOf } = await import('./prompt.js');
  const { sourceOf, demoSourceOf, installedFileOf } = await import('./view.js');
  for (const item of ALL_ITEMS) {
    const src = sourceOf(item);
    const text = promptFor(item, src, { demo: demoSourceOf(item), install: 'npx shadcn@latest add x', file: installedFileOf(item) });
    for (const name of exportsOf(src)) assert.ok(text.includes(`\`${name}\``), `${item.slug}: names ${name}`);
    assert.doesNotMatch(text, /keyof typeof/, `${item.slug}: no unresolved keyof typeof`);
    assert.match(text, /## Quickest route/, item.slug);
  }
});
