import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { THEME_KEYS } from './sections.js';
import { buildRegistry, publicRegistry, isPublished, shipped } from './registry.js';
import { MOTION_GROUPS, MOTION_GROUP_NAMES, MOTION_ITEMS, MOTION_KIT, MOTION_SOURCES, checkMotionMeta, expandControls } from './motion.js';
import { fillTemplate, templateText, resolveFeel, CODE_TARGETS } from './motion-code.js';
import { bezier, easingFn, isEasing, springAt, springRest, springEasing, springFrom, overshoot, dampingRatio, EASINGS, SPRINGS } from './motion-math.js';
import { ALL_ITEMS, KINDS } from './catalog.js';
import { siteMotion, applySiteMotion } from './motion-site.js';
import { parseBrand } from '../brands/parse.js';
import { lintMotion } from './rules.js';
import { readabilityRows, tabThemes } from './view.js';
import { CREDITS, ORIGINAL } from './credits.js';
import { indexableRoutes } from '../seo/routes.js';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');
const read = (rel) => readFileSync(join(WEB, rel), 'utf8');
const meta = (m) => JSON.parse(read(`registry/motion/meta/${m.id}.json`));
// Catalogue numbers that an existing effect already covers.
const OVERLAP = [75, 81, 91, 103, 118, 119, 138, 144];

test('motion is a kind of its own, after Effects, with fourteen groups', () => {
  const keys = KINDS.map((k) => k.key);
  assert.equal(keys.indexOf('motion'), keys.indexOf('fx') + 1);
  assert.equal(KINDS.find((k) => k.key === 'motion').label, 'Motion');
  assert.equal(MOTION_GROUP_NAMES.length, 14);
  assert.deepEqual(MOTION_GROUPS.map((g) => g.group), MOTION_GROUP_NAMES);
  assert.ok(MOTION_ITEMS.length >= 60, `${MOTION_ITEMS.length} motions`);
  for (const g of MOTION_GROUPS) assert.ok(g.items.length >= 3, `${g.group} has ${g.items.length}`);
  assert.equal(new Set(MOTION_ITEMS.map((m) => m.slug)).size, MOTION_ITEMS.length);
  assert.equal(new Set(MOTION_ITEMS.map((m) => m.name)).size, MOTION_ITEMS.length);
  assert.equal(new Set(MOTION_ITEMS.map((m) => m.component)).size, MOTION_ITEMS.length);
  assert.equal(new Set(ALL_ITEMS.map((s) => s.slug)).size, ALL_ITEMS.length);
  for (const m of MOTION_ITEMS) {
    assert.match(m.slug, /^motion-[a-z0-9-]+$/);
    assert.ok(!OVERLAP.includes(m.no), `${m.id} is catalogue no. ${m.no}, which an effect already covers`);
  }
  assert.deepEqual(tabThemes('motion'), tabThemes('fx'));
});

test('each motion keeps the source rules, exports its component and has a demo that can be played', () => {
  for (const m of MOTION_ITEMS) {
    const src = read(m.file);
    assert.deepEqual(lintMotion(src), [], m.id);
    assert.match(src, new RegExp(`export function ${m.component}\\(`), m.id);
    assert.match(src.split('\n').slice(0, 40).join('\n'), /no third-party code/, m.id);
    const demo = read(m.demo);
    assert.deepEqual(lintMotion(demo, { demo: true }), [], `${m.id} demo`);
    assert.match(demo, /export default function Demo\(/, m.id);
    assert.match(demo, /usePlay\(|useReplay\(|usePlayScroll\(/, `${m.id} demo answers Play`);
    assert.match(`${demo}\n${src}`, /data-motion-track/, `${m.id} marks what moves`);
    assert.deepEqual(m.deps, [], `${m.id} imports no package`);
  }
  assert.deepEqual(lintMotion(read(MOTION_KIT), { kit: true }), []);
  assert.deepEqual(Object.keys(MOTION_SOURCES), [], 'nothing is adapted; add the source to the credits when that changes');
  assert.match(ORIGINAL, /interface motions/);
});

test('each motion carries its feel with the authority named, and controls that change it', () => {
  for (const m of MOTION_ITEMS) {
    assert.deepEqual(checkMotionMeta(m.id, meta(m), read(m.file)), []);
    assert.ok(m.controls.length >= 1 && m.controls.length <= 8, `${m.id} controls`);
    assert.ok(m.reduced && m.reduced.length > 20, `${m.id} says what reduced motion gets`);
    const defaults = Object.fromEntries(m.controls.map((c) => [c.prop, c.default]));
    for (const part of resolveFeel(m.feel, defaults)) {
      if (part.kind === 'curve') assert.ok(part.duration > 0 && part.duration <= 5000 && isEasing(part.easing), `${m.id} ${part.key}`);
      else assert.ok(dampingRatio(part) > 0.2 && springRest(part) < 2, `${m.id} ${part.key} settles`);
    }
  }
});

test('the checks catch a motion that breaks a rule', () => {
  const good = meta(MOTION_ITEMS.find((m) => m.id === 'dialog'));
  const src = read('registry/motion/dialog.tsx');
  assert.deepEqual(checkMotionMeta('dialog', good, src), []);
  const slow = structuredClone(good);
  slow.controls.find((c) => c.prop === 'exitDuration').default = 400;
  assert.ok(checkMotionMeta('dialog', slow, src).some((p) => /slower than enter/.test(p)));
  const bare = structuredClone(good);
  bare.feel.forEach((p) => { delete p.authority; });
  assert.ok(checkMotionMeta('dialog', bare, src).some((p) => /authority/.test(p)));
  assert.ok(checkMotionMeta('dialog', { ...good, group: 'Other' }, src).some((p) => /group/.test(p)));
  assert.ok(lintMotion('"use client"\nimport { motion } from "motion/react"\n').length > 0);
  assert.ok(lintMotion(`${src}\nconst x = "transition-all"\n`).some((p) => /transition-all/.test(p)));
  assert.ok(lintMotion(`${src}\nsetTimeout(() => {}, 10)\n`).length > 0);
});

test('Copy as: every template fills from the controls and leaves nothing unfilled', () => {
  for (const m of MOTION_ITEMS) {
    const defaults = Object.fromEntries(m.controls.map((c) => [c.prop, c.default]));
    for (const { key } of CODE_TARGETS) {
      if (!m.code[key]) continue;
      const out = fillTemplate(m.code[key], defaults);
      assert.doesNotMatch(out, /\{\{\s*[a-zA-Z]\w*\s*(\|\s*\w+\s*)?\}\}/, `${m.id} ${key}`);
      assert.doesNotMatch(out, /\bNaN\b/, `${m.id} ${key}`);
      // The output follows the controls: a changed value changes the code.
      const moved = Object.fromEntries(m.controls.map((c) => [c.prop, c.type === 'range' ? c.max : c.default]));
      if (m.controls.some((c) => c.type === 'range' && c.max !== c.default && templateText(m.code[key]).includes(`{{${c.prop}`))) assert.notEqual(fillTemplate(m.code[key], moved), out, `${m.id} ${key} follows its controls`);
    }
    assert.ok(m.code.css && m.code.motion, `${m.id} has CSS and Motion output`);
  }
  assert.equal(fillTemplate('{{duration|s}}s {{easing|motion}} {{easing|rn}}', { duration: 250, easing: 'cubic-bezier(0.2, 0, 0, 1)' }), '0.25s [0.2, 0, 0, 1] Easing.bezier(0.2, 0, 0, 1)');
  assert.match(fillTemplate('{{springLinear}} {{springMs}}', { stiffness: 400, damping: 30 }), /^linear\(0, [\d., ]+1\) \d+$/);
  assert.equal(expandControls([{ prop: 'easing', type: 'select', options: 'EASINGS' }])[0].options.length, EASINGS.length);
});

test('the arithmetic: curves and springs', () => {
  const ease = bezier(0.25, 0.1, 0.25, 1);
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  assert.ok(Math.abs(ease(0.5) - 0.8024) < 0.002);
  assert.ok(Math.abs(easingFn('linear(0, 0.5 25%, 1)')(0.25) - 0.5) < 1e-9);
  assert.equal(easingFn('steps(4)')(0.6), 0.5);
  for (const e of EASINGS) assert.ok(isEasing(e.value), e.value);
  assert.ok(!isEasing('bounce(1)'));
  // A spring starts where it is, ends at its target, and keeps its velocity when retargeted.
  const s = { stiffness: 439, damping: 36 };
  assert.deepEqual(springAt(s, 0, 1, 0, 0), [0, 0]);
  assert.ok(Math.abs(springAt(s, 0, 1, 0, springRest(s))[0] - 1) < 0.002);
  const [x, v] = springAt(s, 0, 1, 0, 0.1);
  const [x2, v2] = springAt(s, x, 0, v, 0);
  assert.ok(Math.abs(x2 - x) < 1e-9 && Math.abs(v2 - v) < 1e-9);
  assert.equal(overshoot({ stiffness: 100, damping: 20 }), 0);
  assert.ok(overshoot({ stiffness: 180, damping: 12 }) > 0.1);
  const from = springFrom(0.3, 0);
  assert.ok(Math.abs(dampingRatio(from) - 1) < 1e-9);
  const lin = springEasing(s);
  assert.ok(lin.duration > 200 && lin.duration < 900 && isEasing(lin.easing));
  for (const p of SPRINGS) assert.ok(p.stiffness > 0 && p.damping > 0 && p.from, p.name);
});

test('the kit solves the same spring as the page draws', async () => {
  const { transformSync } = await import('esbuild');
  const kit = read(MOTION_KIT);
  const text = kit.slice(kit.indexOf('export function springAt('));
  const js = transformSync(text.slice(0, text.indexOf('\n}\n') + 3).replace('export ', ''), { loader: 'ts' }).code;
  const kitSpringAt = new Function(`${js}; return springAt`)();
  for (const spring of [...SPRINGS, { stiffness: 100, damping: 20 }, { stiffness: 100, damping: 40 }]) {
    for (const t of [0, 0.03, 0.1, 0.25, 0.6]) {
      const a = kitSpringAt(spring, 0.2, 1, 3, t);
      const b = springAt(spring, 0.2, 1, 3, t);
      assert.ok(Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9, `${spring.stiffness}/${spring.damping} at ${t}`);
    }
  }
});

test('motions: in the registry index without source, and served with it', () => {
  const { items, index } = buildRegistry({ web: WEB });
  const pub = publicRegistry({ web: WEB });
  for (const m of MOTION_ITEMS) {
    const item = items.find((i) => i.name === m.slug);
    assert.deepEqual(item.categories, ['motion']);
    assert.equal(item.files[0].content, shipped(read(m.file)));
    assert.ok(index.items.find((i) => i.name === m.slug && !i.files[0].content), m.slug);
    assert.equal(isPublished(m.slug), true);
    assert.ok(pub.items.some((i) => i.name === m.slug));
    assert.ok(existsSync(join(WEB, `public/r/${m.slug}.json`)));
  }
});

test('motion previews: their own script, a page each, measured in the still state, in the sitemap', () => {
  assert.ok(existsSync(join(WEB, 'public/library-preview/fx/preview-motion.mjs')));
  for (const m of MOTION_ITEMS) {
    const html = read(`public/library-preview/${m.slug}.html`);
    assert.match(html, /data-script="fx\/preview-motion\.mjs\?v=[0-9a-f]{10}"/, m.slug);
    const rows = readabilityRows(m.slug);
    assert.deepEqual(rows.map((r) => r.key), ['dl', ...THEME_KEYS], m.slug);
    for (const r of rows.filter((x) => x.key !== 'none')) {
      assert.ok(r.pass, `${m.slug} in ${r.key}`);
      assert.equal(r.cells[4].text, 'Yes', `${m.slug} in ${r.key} fits 360px`);
    }
    assert.ok(indexableRoutes().some((r) => r.path === `/library/${m.slug}`), `${m.slug} in the sitemap`);
  }
  assert.ok(!read('public/library-preview/preview-ui.js').includes('dlMotion'));
  assert.ok(CREDITS.length > 0);
});

test('use my site motion: the durations and usual curve of a reading are set over the controls', () => {
  const md = read('public/gallery/stripe-com/stripe-com-design-language.md');
  const site = siteMotion(parseBrand('stripe-com', md, null).motion);
  assert.ok(site.durations.length >= 2 && site.durations.every((d, i, a) => !i || d > a[i - 1]));
  assert.match(site.easing, /^cubic-bezier\(/);
  const controls = [
    { prop: 'duration', label: 'Enter, ms', type: 'range', min: 80, max: 600, step: 10, default: 210 },
    { prop: 'exitDuration', label: 'Exit, ms', type: 'range', min: 60, max: 600, step: 10, default: 150 },
    { prop: 'easing', label: 'Curve', type: 'select', options: [{ value: 'ease-out', label: 'ease-out' }], default: 'ease-out' },
    { prop: 'stiffness', label: 'Stiffness', type: 'range', min: 50, max: 1500, step: 1, default: 439 },
  ];
  const { patch, changed } = applySiteMotion(controls, site);
  assert.ok(site.durations.includes(patch.duration));
  assert.ok(patch.exitDuration <= patch.duration, 'exit is never slower than enter');
  assert.equal(patch.easing, site.easing);
  assert.ok(!('stiffness' in patch), 'springs are left alone');
  assert.ok(changed.length >= 1);
  assert.deepEqual(applySiteMotion(controls, { durations: [900], easing: null }).patch, { duration: 600, exitDuration: 600 });
  assert.equal(siteMotion({ durations: [], easings: [{ family: 'linear', uses: 9, value: 'linear' }] }), null);
  assert.equal(siteMotion(null), null);
});

test('every item has a Copy prompt brief: a specification, not the source', async () => {
  const { promptFor, headNote, exportedTypes } = await import('./prompt.js');
  const { sourceOf } = await import('./view.js');
  for (const item of ALL_ITEMS) {
    const text = promptFor(item, sourceOf(item));
    assert.ok(text.length > 1500 && text.length < 12000, `${item.slug}: ${text.length} characters`);
    assert.ok(text.includes(`\`${item.component}\``), `${item.slug} names its component`);
    assert.ok(text.includes(item.summary), `${item.slug} says what it is`);
    assert.match(text, /## Done when/, item.slug);
    assert.doesNotMatch(text, /—|NaN|\[object Object\]|\{\{/u, item.slug);
    // The brief carries types and prose, never the implementation.
    assert.doesNotMatch(text, /\breturn \(|className=\{cn\(|React\.useEffect\(/, `${item.slug} leaks source`);
  }
  assert.equal(headNote('"use client"\n\n// designlang motion: X.\n// Written for the library; no third-party code.\n// It moves.\n\nimport'), 'It moves.');
  assert.deepEqual(exportedTypes('export type AProps = {\n  a: string\n}\n\nconst x = 1\n'), ['export type AProps = {\n  a: string\n}']);
});
