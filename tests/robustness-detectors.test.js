// The in-page detectors, run on fixture pages in a real Chromium. Skipped when
// no browser is installed (like the other browser tests).

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { launchChromium } from '../src/browser.js';
import {
  inspectPage, applyRtl, applyTextZoom, applyPseudoLoc, sampleFocus, freezeMotion,
} from '../src/robustness/page-checks.js';
import { pseudoLocalize } from '../src/robustness/pseudo-loc.js';
import {
  evaluateContrast, evaluateFocus, evaluateTargetSize,
} from '../src/robustness/wcag22.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'robustness');
const url = (name) => pathToFileURL(join(FIXTURES, `${name}.html`)).href;

let browser;
before(async () => {
  try { browser = await launchChromium({ headless: true }); } catch { browser = null; }
});
after(async () => { if (browser) await browser.close(); });

async function open(name, { width = 1280, height = 800, ...ctx } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...ctx });
  const page = await context.newPage();
  await page.goto(url(name), { waitUntil: 'load' });
  return { page, close: () => context.close() };
}

const byType = (issues, type) => issues.filter((i) => i.type === type);

describe('horizontal overflow', () => {
  it('finds the box that sticks out of a 320px window, not the one in its own scroller', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('overflow', { width: 320, height: 640 });
    try {
      const { layout } = await page.evaluate(inspectPage, { checks: ['layout'] });
      assert.equal(layout.horizontal, true);
      const over = byType(layout.issues, 'overflow-x');
      assert.equal(over.length, 1, JSON.stringify(over));
      assert.match(over[0].selector, /div\.wide/);
      assert.ok(over[0].amount >= 270, `amount ${over[0].amount}`);
      assert.equal(over[0].severity, 'error');
    } finally { await close(); }
  });

  it('finds nothing at desktop width', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('overflow');
    try {
      const { layout } = await page.evaluate(inspectPage, { checks: ['layout'] });
      assert.equal(layout.horizontal, false);
      assert.deepEqual(byType(layout.issues, 'overflow-x'), []);
    } finally { await close(); }
  });

  it('applyRtl flips the document direction', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('solid');
    try {
      await page.evaluate(applyRtl);
      assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).direction), 'rtl');
      const { layout } = await page.evaluate(inspectPage, { checks: ['layout'] });
      assert.deepEqual(layout.issues, []);
    } finally { await close(); }
  });
});

describe('clipped and truncated text', () => {
  it('separates a hard cut from an ellipsis, and ignores scrollers and off-screen slides', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('clipping');
    try {
      const { layout } = await page.evaluate(inspectPage, { checks: ['layout'] });
      const clipped = byType(layout.issues, 'clipped');
      const truncated = byType(layout.issues, 'truncated');
      assert.equal(clipped.length, 1, JSON.stringify(layout.issues));
      assert.match(clipped[0].selector, /#cut/);
      assert.equal(clipped[0].severity, 'error');
      assert.equal(truncated.length, 1);
      assert.match(truncated[0].selector, /#ell/);
      assert.equal(truncated[0].severity, 'warn');
      const named = layout.issues.map((i) => i.selector).join(' ');
      for (const quiet of ['#scroll', '#slider', '#fine']) assert.ok(!named.includes(quiet), `${quiet} was flagged`);
    } finally { await close(); }
  });
});

describe('overlapping text', () => {
  it('flags two lines stacked on each other and not ordinary paragraphs', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('overlap');
    try {
      const { layout } = await page.evaluate(inspectPage, { checks: ['layout'] });
      const overlaps = byType(layout.issues, 'overlap');
      assert.equal(overlaps.length, 1, JSON.stringify(layout.issues));
      const pair = `${overlaps[0].selector} ${overlaps[0].other}`;
      assert.ok(pair.includes('span.a') && pair.includes('span.b'), pair);
    } finally { await close(); }
  });

  it('a well-built page has no layout issues in any stress', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('solid', { width: 320, height: 640 });
    try {
      await page.evaluate(applyTextZoom, 2);
      await page.evaluate(`(${applyPseudoLoc})(${pseudoLocalize}, 0.4)`);
      const { layout } = await page.evaluate(inspectPage, { checks: ['layout'] });
      assert.deepEqual(layout.issues, []);
    } finally { await close(); }
  });
});

describe('stress transforms', () => {
  it('doubles text sizes', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('solid');
    try {
      const before = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('main p')).fontSize));
      await page.evaluate(applyTextZoom, 2);
      const after = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('main p')).fontSize));
      assert.equal(after, before * 2);
    } finally { await close(); }
  });

  it('pseudo-localises visible text to at least 40% longer', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('solid');
    try {
      const sample = 'Clear states';
      const before = await page.evaluate(() => document.querySelector('.card:nth-child(2) h2').textContent);
      assert.equal(before, sample);
      const changed = await page.evaluate(`(${applyPseudoLoc})(${pseudoLocalize}, 0.4)`);
      assert.ok(changed > 5);
      const after = await page.evaluate(() => document.querySelector('.card:nth-child(2) h2').textContent);
      assert.ok([...after].length >= Math.ceil(sample.length * 1.4), after);
      assert.equal(after, pseudoLocalize(sample));
    } finally { await close(); }
  });
});

describe('contrast, targets, focus, colour cues', () => {
  it('measures the pale grey text and the pass on the dark text', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('fragile');
    try {
      const { contrast } = await page.evaluate(inspectPage, { checks: ['contrast'] });
      const r = evaluateContrast(contrast);
      assert.equal(r.pass, false);
      assert.ok(r.failures.some((f) => f.foreground === '#bbbbbb' && f.background === '#ffffff'), JSON.stringify(r.failures));
      assert.ok(r.failures.every((f) => f.ratio < f.needed));
    } finally { await close(); }
  });

  it('applies the 24px target rule with the spacing exception', async (t) => {
    if (!browser) return t.skip('no browser');
    const bad = await open('fragile');
    const good = await open('solid');
    try {
      const a = evaluateTargetSize((await bad.page.evaluate(inspectPage, { checks: ['targets'] })).targets.items);
      assert.equal(a.pass, false);
      assert.ok(a.failures.some((f) => f.selector.includes('div.tiny')), JSON.stringify(a.failures));
      const b = evaluateTargetSize((await good.page.evaluate(inspectPage, { checks: ['targets'] })).targets.items);
      assert.equal(b.pass, true);
      assert.equal(b.undersized, 0);
    } finally { await bad.close(); await good.close(); }
  });

  it('walks the focus order and finds controls with no focus indicator', async (t) => {
    if (!browser) return t.skip('no browser');
    const bad = await open('fragile');
    const good = await open('solid');
    const walk = async (page) => {
      await page.evaluate(freezeMotion);
      const stops = [];
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab');
        const s = await page.evaluate(sampleFocus);
        if (!s) break;
        stops.push(s);
      }
      return stops;
    };
    try {
      const a = evaluateFocus(await walk(bad.page));
      assert.equal(a.pass, false);
      assert.ok(a.none >= 2, `none ${a.none}`);
      assert.ok(a.issues.some((i) => i.type === 'focus-none' && /button\.go|input\.field/.test(i.selector)), JSON.stringify(a.issues));
      const b = evaluateFocus(await walk(good.page));
      assert.equal(b.pass, true, JSON.stringify(b.issues));
      assert.equal(b.none, 0);
      assert.ok(b.stops >= 4);
    } finally { await bad.close(); await good.close(); }
  });

  it('collects colour-only candidates', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('fragile');
    try {
      const { signals } = await page.evaluate(inspectPage, { checks: ['signals'] });
      assert.ok(signals.signals.some((s) => /success/.test(s.selector) && s.cue === false), JSON.stringify(signals.signals));
      assert.ok(signals.signals.some((s) => /danger/.test(s.selector) && s.cue === false));
      const link = signals.links.find((l) => /plain/.test(l.selector));
      assert.ok(link && link.cue === false, JSON.stringify(signals.links));
    } finally { await close(); }
  });
});

describe('forced colours and reduced motion', () => {
  it('flags the icon-only control that can vanish, and borderless controls', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('fragile', { forcedColors: 'active' });
    try {
      const { controls } = await page.evaluate(inspectPage, { checks: ['controls'] });
      assert.equal(controls.forcedColors, true);
      assert.ok(byType(controls.issues, 'icon-hidden').some((i) => i.selector.includes('iconbtn')), JSON.stringify(controls.issues));
      assert.ok(byType(controls.issues, 'boundary-lost').length >= 1);
    } finally { await close(); }
  });

  it('a control with a border and a labelled button pass in forced colours', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('solid', { forcedColors: 'active' });
    try {
      const { controls } = await page.evaluate(inspectPage, { checks: ['controls'] });
      assert.deepEqual(controls.issues, []);
    } finally { await close(); }
  });

  it('finds the animation that ignores reduced motion; a respectful page is clean', async (t) => {
    if (!browser) return t.skip('no browser');
    const bad = await open('fragile', { reducedMotion: 'reduce' });
    const good = await open('solid', { reducedMotion: 'reduce' });
    try {
      const a = (await bad.page.evaluate(inspectPage, { checks: ['motion'] })).motion;
      assert.equal(a.matches, true);
      const running = byType(a.issues, 'motion-running');
      assert.ok(running.some((i) => i.severity === 'error' && i.text === 'spin'), JSON.stringify(a.issues));
      const b = (await good.page.evaluate(inspectPage, { checks: ['motion'] })).motion;
      assert.deepEqual(b.issues, []);
    } finally { await bad.close(); await good.close(); }
  });
});
