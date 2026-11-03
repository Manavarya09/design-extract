// The whole matrix against fixture pages served over http, with a request
// guard installed. Skipped when no browser is installed.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { launchChromium } from '../src/browser.js';
import { runRobustness, resultFiles, summaryLines, CONDITION_IDS } from '../src/robustness/index.js';
import { issueSpot, issuesFor, notApplied } from '../src/robustness/run.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'robustness');

let server, base, browserOk = false;
before(async () => {
  try { (await launchChromium({ headless: true })).close(); browserOk = true; } catch { browserOk = false; }
  server = http.createServer((req, res) => {
    try {
      const name = req.url.replace(/^\//, '').replace(/[^a-z]/g, '');
      const html = readFileSync(join(FIXTURES, `${name}.html`));
      res.writeHead(200, { 'content-type': 'text/html' }).end(html);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server?.close());

const guardFor = (calls) => async (url) => { calls.push(url); return true; };

describe('runRobustness', () => {
  it('scores a well-built page high and passes every condition', async (t) => {
    if (!browserOk) return t.skip('no browser');
    const out = await mkdtemp(join(tmpdir(), 'dl-rob-'));
    const calls = [];
    try {
      const r = await runRobustness(`${base}/solid`, { outDir: out, requestGuard: guardFor(calls) });
      assert.deepEqual(r.errors, []);
      assert.equal(r.conditions.length, 8);
      assert.deepEqual(r.conditions.map((c) => c.id), [...CONDITION_IDS]);
      for (const c of r.conditions) assert.equal(c.status, 'pass', `${c.id}: ${JSON.stringify(c.issues)}`);
      assert.equal(r.score.score, 100);
      assert.equal(r.score.grade, 'A');
      assert.equal(r.wcag22.pass, true, JSON.stringify(r.wcag22));
      assert.equal(r.cvd.pass, true);
      // Every request went through the guard, including the page itself.
      assert.ok(calls.includes(`${base}/solid`), calls.join(','));
      assert.ok(calls.length >= 9, `guard saw ${calls.length} requests`);
      // Files: nine screenshots (baseline and eight conditions) and four simulations.
      const shots = (await readdir(join(out, 'shots'))).sort();
      assert.equal(shots.length, 9);
      assert.equal((await readdir(join(out, 'cvd'))).length, 4);
      assert.equal(resultFiles(r).length, 13);
      const sim = PNG.sync.read(await readFile(join(out, 'cvd', 'achromatopsia.png')));
      assert.ok(sim.width <= 640);
    } finally { await rm(out, { recursive: true, force: true }); }
  });

  it('finds what a fragile page gets wrong, condition by condition', async (t) => {
    if (!browserOk) return t.skip('no browser');
    const r = await runRobustness(`${base}/fragile`, { requestGuard: guardFor([]) });
    const by = Object.fromEntries(r.conditions.map((c) => [c.id, c]));
    assert.equal(by.reflow320.status, 'fail');
    assert.ok(by.reflow320.issues.some((i) => i.type === 'overflow-x'));
    // A url() icon survives forced colours in its own colours: a warning, not a failure.
    assert.equal(by.forcedColors.status, 'warn');
    assert.ok(by.forcedColors.issues.some((i) => i.type === 'icon-hidden'));
    assert.equal(by.reducedMotion.status, 'fail');
    assert.ok(by.reducedMotion.issues.some((i) => i.type === 'motion-running'));
    assert.equal(by.zoom200.status, 'fail');
    assert.ok(by.zoom200.issues.some((i) => i.type === 'clipped' && /note/.test(i.selector)), JSON.stringify(by.zoom200.issues));
    assert.equal(by.longText.status, 'fail');
    assert.ok(by.longText.issues.some((i) => i.type === 'clipped' && /chip/.test(i.selector)), JSON.stringify(by.longText.issues));
    // The label that is clipped at desktop width is the baseline's own flaw, so
    // the stress conditions do not blame the stress for it.
    assert.ok(r.baseline.issues.some((i) => i.type === 'clipped'));
    assert.ok(!by.longText.issues.some((i) => i.type === 'clipped' && /label/.test(i.selector)));
    assert.ok(r.score.score < 90);
    assert.equal(r.wcag22.pass, false);
    assert.equal(r.wcag22.targetSize.pass, false);
    assert.ok(r.wcag22.focus.none >= 2);
    assert.equal(r.cvd.pass, false);
    assert.ok(r.cvd.findings.some((f) => f.kind === 'state-pair' && f.lostFor.includes('deuteranopia')));
    assert.ok(summaryLines(r).some((l) => /FAIL/.test(l)));
  });

  it('the free tier runs only the baseline, reflow, WCAG 2.2 and colour vision', async (t) => {
    if (!browserOk) return t.skip('no browser');
    const r = await runRobustness(`${base}/fragile`, { tier: 'free', requestGuard: guardFor([]), conditions: CONDITION_IDS });
    assert.deepEqual(r.conditions.map((c) => c.id), ['reflow320']);
    assert.equal(r.conditions[0].status, 'fail');
    assert.ok(r.wcag22 && r.cvd);
    assert.equal(r.tier, 'free');
  });

  it('a pro run can pick conditions', async (t) => {
    if (!browserOk) return t.skip('no browser');
    const r = await runRobustness(`${base}/solid`, { conditions: ['dark', 'rtl', 'nonsense'], requestGuard: guardFor([]) });
    assert.deepEqual(r.conditions.map((c) => c.id), ['rtl', 'dark']);
  });

  it('a guard that refuses everything stops the run at the baseline', async (t) => {
    if (!browserOk) return t.skip('no browser');
    const r = await runRobustness(`${base}/solid`, { requestGuard: async () => false });
    assert.equal(r.score, null);
    assert.equal(r.conditions.length, 0);
    assert.equal(r.errors[0].part, 'baseline');
  });

  it('skips conditions that do not fit the time budget instead of starting them', async (t) => {
    if (!browserOk) return t.skip('no browser');
    const r = await runRobustness(`${base}/solid`, { requestGuard: guardFor([]), limits: { totalMs: 1500 } });
    assert.ok(r.conditions.length > 0);
    assert.ok(r.conditions.every((c) => c.status === 'skipped'), JSON.stringify(r.conditions.map((c) => c.status)));
    assert.equal(r.score.score, null);
    assert.ok(r.ms < 20_000);
  });

  it('gives up on a condition that takes too long and carries on', async (t) => {
    if (!browserOk) return t.skip('no browser');
    const r = await runRobustness(`${base}/solid`, { requestGuard: guardFor([]), conditions: ['rtl', 'dark'], limits: { conditionMs: 1 } });
    assert.deepEqual(r.conditions.map((c) => c.status), ['error', 'error']);
    assert.match(r.conditions[0].note, /could not be measured/);
    assert.equal(r.score.score, null);
  });
});

describe('a page that re-renders', () => {
  // airbnb.com came back with "text only grew from 14px to 14px": the app
  // re-rendered and dropped the doubled sizes. They are applied once more.
  it('applies 200% text again when the first try was thrown away', async (t) => {
    if (!browserOk) return t.skip('no browser');
    const r = await runRobustness(`${base}/rerender`, { tier: 'pro', conditions: ['zoom200'], requestGuard: guardFor([]) });
    const zoom = r.conditions.find((c) => c.id === 'zoom200');
    assert.notEqual(zoom.status, 'error', zoom.note);
  });
});

describe('conditions take effect', () => {
  it('says when a condition did not apply', () => {
    assert.equal(notApplied('rtl', { direction: 'ltr' }, { direction: 'ltr' }), 'the page did not switch to right-to-left');
    assert.equal(notApplied('rtl', { direction: 'ltr' }, { direction: 'rtl' }), null);
    assert.match(notApplied('zoom200', { medianFont: 16 }, { medianFont: 17 }), /only grew from 16px to 17px/);
    assert.equal(notApplied('zoom200', { medianFont: 16 }, { medianFont: 32 }), null);
    assert.match(notApplied('forcedColors', {}, { forcedColors: false }), /forced colours/);
    assert.match(notApplied('reducedMotion', {}, { reducedMotion: false }), /reduced-motion/);
    assert.match(notApplied('longText', { text: 'a' }, { text: 'a' }), /no text/);
  });

  it('a failure the baseline already had is not blamed on a condition, even in new colours', () => {
    const baseline = { keys: new Set([issueSpot({ type: 'contrast', selector: 'span.mock' })]) };
    const inspected = { contrast: { groups: [{ fg: '#1c1d1f', bg: '#0b0c0d', large: false, count: 3, selector: 'span.mock', text: 'Pulse' }, { fg: '#777777', bg: '#ffffff', large: false, count: 1, selector: 'p.new', text: 'Fine print' }] } };
    const got = issuesFor({ diff: true }, inspected, baseline);
    assert.deepEqual(got.map((i) => i.selector), ['p.new']);
  });
});
