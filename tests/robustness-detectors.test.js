// The in-page detectors, run on fixture pages in a real Chromium. Skipped when
// no browser is installed (like the other browser tests).

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { launchChromium } from '../src/browser.js';
import {
  inspectPage, applyRtl, applyTextZoom, applyPseudoLoc, sampleFocus, freezeMotion, settleAnimations,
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

// Patterns from real sites that used to come back as false failures (the
// comment in fixtures/robustness/realworld.html says where each one is from).
describe('real-world patterns', () => {
  it('two inline runs sharing a line, and a card stacked over a card, are not overlaps', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('realworld');
    try {
      const { layout } = await page.evaluate(inspectPage, { checks: ['layout'] });
      assert.deepEqual(byType(layout.issues, 'overlap'), []);
    } finally { await close(); }
  });

  it('text pushed out of its box, visually hidden text and faded mock-ups are not contrast failures', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('realworld');
    try {
      await page.evaluate(settleAnimations);
      const { contrast } = await page.evaluate(inspectPage, { checks: ['contrast'] });
      const res = evaluateContrast(contrast);
      assert.deepEqual(res.failures.map((f) => f.text), [], JSON.stringify(res.failures));
      // The faded mock-up is listed apart, never counted.
      assert.ok(res.faint.some((f) => /Pulse|Inbox/.test(f.text)), JSON.stringify(res.faint));
      // The pill's colour comes from ::before, so it is not measured against white.
      assert.ok(!contrast.groups.some((g) => g.text === 'New'), JSON.stringify(contrast.groups.filter((g) => g.text === 'New')));
      assert.ok(contrast.uncertain >= 1);
    } finally { await close(); }
  });

  it('an entrance fade is measured where it comes to rest', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('realworld');
    try {
      const before = evaluateContrast((await page.evaluate(inspectPage, { checks: ['contrast'] })).contrast);
      assert.ok([...before.failures, ...before.faint].some((f) => /fading in/.test(f.text)), 'mid-fade text reads as faint');
      assert.ok(await page.evaluate(settleAnimations) >= 1);
      const after = evaluateContrast((await page.evaluate(inspectPage, { checks: ['contrast'] })).contrast);
      assert.ok(![...after.failures, ...after.faint].some((f) => /fading in/.test(f.text)));
    } finally { await close(); }
  });

  it('forced colours flag the filled button, not the text-style nav buttons', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('realworld', { forcedColors: 'active' });
    try {
      const { controls } = await page.evaluate(inspectPage, { checks: ['controls'] });
      const lost = byType(controls.issues, 'boundary-lost');
      assert.ok(lost.some((i) => /button\.fill/.test(i.selector)), JSON.stringify(lost));
      assert.ok(!lost.some((i) => /navbtn/.test(i.selector)), JSON.stringify(lost));
    } finally { await close(); }
  });

  it('reads focus drawn by shadows behind a transparent outline, and on a wrapper; only pinned bars obscure', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('realworld');
    try {
      await page.evaluate(freezeMotion);
      const stops = [];
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press('Tab');
        const s = await page.evaluate(sampleFocus);
        if (!s) break;
        stops.push(s);
      }
      const res = evaluateFocus(stops);
      const by = (re) => res.issues.filter((i) => re.test(`${i.selector} ${i.text}`));
      assert.deepEqual(by(/a\.gov/), [], JSON.stringify(res.issues));
      // vercel.com: the skip link shows itself, the nav button's ring is on its span.
      assert.deepEqual(by(/Skip to content/).filter((i) => i.type === 'focus-none'), [], JSON.stringify(res.issues));
      assert.deepEqual(by(/navgroup/).filter((i) => i.type === 'focus-none'), [], JSON.stringify(res.issues));
      assert.deepEqual(by(/Search Amazon/).filter((i) => i.type === 'focus-none'), [], JSON.stringify(res.issues));
      assert.deepEqual(by(/select/).filter((i) => i.type === 'focus-obscured'), [], JSON.stringify(res.issues));
      assert.ok(by(/a\.under/).some((i) => i.type === 'focus-obscured' && /div\.pinned/.test(i.detail)), JSON.stringify(res.issues));
    } finally { await close(); }
  });

  it('groups a loader\'s dots into one finding and tells pulsing from movement', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('realworld', { reducedMotion: 'reduce' });
    try {
      const { motion } = await page.evaluate(inspectPage, { checks: ['motion'] });
      const pulse = byType(motion.issues, 'pulse-running');
      const moving = byType(motion.issues, 'motion-running');
      assert.equal(pulse.length, 1, JSON.stringify(motion.issues));
      assert.equal(pulse[0].count, 3);
      assert.equal(pulse[0].severity, 'warn');
      assert.equal(moving.length, 1, JSON.stringify(motion.issues));
      assert.equal(moving[0].count, 4);
      assert.equal(moving[0].severity, 'error');
    } finally { await close(); }
  });

  it('a parked box and a sliding ticker are not overflow; a cut-off pricing table is', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('parked', { width: 320, height: 640 });
    try {
      await page.evaluate(applyRtl);
      const { layout } = await page.evaluate(inspectPage, { checks: ['layout'] });
      const over = byType(layout.issues, 'overflow-x').concat(byType(layout.issues, 'offscreen-start'));
      assert.ok(!over.some((i) => /survey|marquee/.test(i.selector)), JSON.stringify(over));
      assert.ok(over.some((i) => /pricing/.test(i.selector)), JSON.stringify(over));
    } finally { await close(); }
  });

  it('names the off-screen box that makes a flipped page scroll sideways', async (t) => {
    if (!browser) return t.skip('no browser');
    const { page, close } = await open('realworld');
    try {
      await page.evaluate(() => { const o = document.querySelector('.offscreen'); o.style.right = 'auto'; o.style.left = '-10000px'; o.style.opacity = '0'; });
      await page.evaluate(applyRtl);
      const { layout } = await page.evaluate(inspectPage, { checks: ['layout'] });
      const over = byType(layout.issues, 'overflow-x');
      assert.ok(over.some((i) => /offscreen/.test(i.selector) && /scrolls sideways/.test(i.detail)), JSON.stringify(over));
    } finally { await close(); }
  });
});
