import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { summarizeVariant, diffStyles } from '../src/deep/component-states.js';
import { processObservations, liftEasing, mergeTransitions, cleanKeyframes } from '../src/deep/scroll-motion.js';
import { captureResponsiveDeep } from '../src/deep/responsive-capture.js';
import { captureInteractionsDeep } from '../src/deep/interaction-capture.js';
import { buildDeepManifest, deepArtifacts } from '../src/deep/index.js';

// ---- pure ----

const base = { color: 'rgb(0, 0, 0)', backgroundColor: 'rgb(108, 71, 255)', outlineStyle: 'none', outlineWidth: '0px', boxShadow: 'none', opacity: '1' };

test('summarizeVariant makes a chip for every state that changes something', () => {
  const v = summarizeVariant({
    type: 'button', label: 'Go', default: base,
    hover: { ...base, backgroundColor: 'rgb(79, 47, 214)' },
    focus: { ...base, outlineStyle: 'solid', outlineWidth: '3px', outlineColor: 'rgb(200, 241, 105)' },
    active: { ...base },
    disabled: { style: { ...base, opacity: '0.45' }, synthetic: false },
  });
  assert.deepEqual(v.chips, ['hover', 'focus', 'disabled']);
  assert.equal(v.states.active.present, false);
  assert.equal(v.states.focus.ring.source, 'outline');
  assert.equal(v.states.focus.ring.browserDefault, false);
  assert.equal(v.states.hover.changes.backgroundColor.to, 'rgb(79, 47, 214)');
});

test('a disabled look invented from a detached copy is not a state', () => {
  const v = summarizeVariant({ type: 'tab', default: base, disabled: { style: { ...base, color: 'rgb(120,120,120)' }, synthetic: true } });
  assert.deepEqual(v.chips, []);
  assert.equal(v.states.disabled.synthetic, true);
  assert.ok(v.states.disabled.browserDefault.color);
});

test('diffStyles ignores unchanged properties and null readings', () => {
  assert.equal(diffStyles(base, { ...base }), null);
  assert.equal(diffStyles(base, null), null);
});

test('liftEasing moves a shared per-keyframe easing onto the animation', () => {
  const kf = [{ offset: 0, opacity: '0', easing: 'ease-out' }, { offset: 1, opacity: '1', easing: 'ease-out' }];
  const r = liftEasing(kf, 'linear');
  assert.equal(r.easing, 'ease-out');
  assert.ok(r.keyframes.every((f) => !('easing' in f)));
  assert.equal(liftEasing([{ offset: 0 }, { offset: 1 }], 'cubic-bezier(0.2, 0, 0, 1)').easing, 'cubic-bezier(0.2, 0, 0, 1)');
});

test('transitions that ran together on one element become one animation', () => {
  const t = (name, a, b) => ({ kind: 'css-transition', name, selector: '.card', durationMs: 700, delayMs: 0, easing: 'ease', phase: 'scroll', keyframes: [{ offset: 0, [name]: a }, { offset: 1, [name]: b }] });
  const merged = mergeTransitions([t('opacity', '0', '1'), t('transform', 'translateY(32px)', 'none')]);
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0].keyframes[0], { offset: 0, opacity: '0', transform: 'translateY(32px)' });
});

test('processObservations dedupes, drops non-visual keyframes and attaches code', () => {
  const obs = [
    { kind: 'css-animation', name: 'pop-in', phase: 'scroll', selector: '.a', durationMs: 600, easing: 'linear', iterations: 1, fill: 'both', keyframes: [{ offset: 0, opacity: '0', width: '10px', easing: 'ease-out' }, { offset: 1, opacity: '1', easing: 'ease-out' }] },
    { kind: 'css-animation', name: 'pop-in', phase: 'scroll', selector: '.b', durationMs: 600, easing: 'linear', iterations: 1, fill: 'both', keyframes: [{ offset: 0, opacity: '0', easing: 'ease-out' }, { offset: 1, opacity: '1', easing: 'ease-out' }] },
    { kind: 'style-reveal', phase: 'scroll', selector: '.a', durationMs: 600, easing: 'ease', keyframes: [{ offset: 0, opacity: '0' }, { offset: 1, opacity: '1' }] },
    { kind: 'waapi', phase: 'scroll', selector: '.z', durationMs: 300, keyframes: [{ offset: 0, width: '1px' }, { offset: 1, width: '2px' }] },
  ];
  const out = processObservations(obs);
  assert.equal(out.length, 1);
  assert.equal(out[0].easing, 'ease-out');
  assert.deepEqual(out[0].properties, ['opacity']);
  assert.match(out[0].code.css, /@keyframes pop-in/);
  assert.match(out[0].code.framer, /whileInView/);
  assert.deepEqual(cleanKeyframes([{ offset: 0, width: '1px' }]), []);
});

test('manifest and CLI artifacts are built from a deep result', () => {
  const deep = {
    responsive: { devices: [], summary: 's', deltas: [], boundaries: {}, screenshots: {}, measures: {}, errors: [], ms: 1, tokens: { dtcg: { a: 1 }, tailwind: { config: 'cfg', css: 'css' } } },
    interactions: { opened: [], skipped: [], states: [], usage: {}, caps: {}, errors: [], scroll: { video: null, animations: [{ selector: '.x', trigger: 'scroll', code: { css: '@keyframes x {}', framer: '<motion.div />' } }], steps: 1 } },
    errors: [],
  };
  const m = buildDeepManifest(deep);
  assert.equal(m.version, 1);
  assert.ok(m.responsive && m.interactions.scroll.animations.length === 1);
  const names = deepArtifacts(deep, 'site').map((f) => f.name);
  assert.ok(names.includes('site-responsive.tokens.json'));
  assert.ok(names.includes('site-responsive.tailwind.config.js'));
  assert.ok(names.includes('site-scroll-motion.framer.jsx'));
  assert.deepEqual(deepArtifacts(null), []);
});

// ---- browser (skipped when no Chromium is installed) ----

let server;
let url;
let hits = [];
let out;
let canRun = false;

before(async () => {
  try {
    const b = await chromium.launch();
    await b.close();
    canRun = true;
  } catch { canRun = false; }
  const html = readFileSync(new URL('./fixtures/deep/site.html', import.meta.url));
  server = http.createServer((req, res) => {
    hits.push(`${req.method} ${req.url}`);
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(html);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}/`;
  out = mkdtempSync(join(tmpdir(), 'dl-deep-test-'));
});

after(() => {
  server?.close();
  if (out) rmSync(out, { recursive: true, force: true });
});

test('responsive capture finds the fixture breakpoints', { timeout: 90_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  const r = await captureResponsiveDeep(url, { outDir: out });
  assert.deepEqual(r.errors, []);
  assert.equal(r.measures.mobile.viewport.w, 390);
  assert.equal(r.measures.tablet.viewport.w, 834);
  assert.equal(r.measures.desktop.viewport.w, 1440);
  assert.equal(r.measures.desktop.type.h1.px, 56);
  assert.equal(r.measures.tablet.type.h1.px, 36);
  assert.equal(r.measures.mobile.type.h1.px, 32);
  assert.equal(r.measures.desktop.layout.columns, 3);
  assert.equal(r.measures.mobile.layout.columns, 1);
  assert.equal(r.measures.desktop.nav.state, 'inline');
  assert.equal(r.measures.mobile.nav.state, 'burger');
  const texts = r.deltas.map((d) => d.text);
  assert.ok(texts.includes('nav collapses to a burger at 768'), texts.join(' | '));
  assert.ok(texts.includes('h1 56→36px at 1023'));
  assert.ok(texts.includes('grid 3→2 columns at 1023'));
  for (const id of ['mobile', 'tablet', 'desktop']) assert.ok(existsSync(join(out, r.screenshots[id])));
  assert.equal(r.tokens.dtcg.responsive.type.h1.fontSize.$value, '56px');
  assert.deepEqual(r.tokens.dtcg.responsive.type.h1.fontSize.$extensions['com.designlang.mode'], { mobile: '32px', tablet: '36px', desktop: '56px' });
  assert.match(r.tokens.tailwind.config, /screens: \{ tablet: '601px', desktop: '1024px' \}/);
  assert.match(r.tokens.tailwind.classes.h1, /^text-\[32px\] tablet:text-\[36px\] desktop:text-\[56px\]$/);
});

test('interaction capture opens the safe triggers and never submits or leaves', { timeout: 120_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  hits = [];
  const r = await captureInteractionsDeep(url, { outDir: out });
  const kinds = new Set(r.opened.filter((o) => o.opened).map((o) => o.kind));
  for (const k of ['menu', 'modal', 'tab', 'accordion', 'tooltip']) assert.ok(kinds.has(k), `missing ${k}`);
  // The accordion button whose label says "submit" was refused, not pressed.
  assert.ok(r.skipped.some((s) => /submit/.test(s.reason)));
  assert.ok(hits.every((h) => h.startsWith('GET /')), hits.join(','));
  assert.ok(!hits.some((h) => /submit-should-never-happen/.test(h)));
  assert.equal(r.usage.blockedNavigations, 0);
  assert.ok(r.usage.actions <= 24);
  const button = r.states.find((g) => g.type === 'button');
  assert.ok(button.chips.includes('hover') && button.chips.includes('focus') && button.chips.includes('active') && button.chips.includes('disabled'));
  assert.ok(r.scroll.video, 'video recorded');
  assert.ok(statSync(join(out, r.scroll.video.file)).size <= 8 * 1024 * 1024);
  const names = r.scroll.animations.map((a) => a.kind);
  assert.ok(names.includes('css-animation'));
  assert.ok(r.scroll.animations.every((a) => a.code.css.includes('@keyframes')));
});

test('a video over the byte cap is dropped but the animations are kept', { timeout: 60_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  const { captureScrollMotion } = await import('../src/deep/scroll-motion.js');
  const r = await captureScrollMotion(url, { outDir: out, limits: { maxVideoBytes: 10 } });
  assert.equal(r.video, null);
  assert.equal(r.videoSkipped, 'too_large');
  assert.ok(r.animations.length > 0);
});

test('the request guard applies: a guard that refuses everything stops the capture', { timeout: 60_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  await assert.rejects(captureInteractionsDeep(url, { requestGuard: async () => false }));
  await assert.rejects(captureResponsiveDeep(url, { requestGuard: async () => false }));
});
