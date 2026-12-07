// Runs the capture, the render and the score in a real Chromium, on a fixture
// page set with setContent (no network). Skipped when no browser is installed.

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { captureFromPage } from './capture.js';
import { buildFacts } from '../assistant/facts.js';
import { buildSpec } from './spec.js';
import { baselineDefs } from './baseline.js';
import { openRenderer, localOnlyGuard } from './render.js';
import { runLoop } from './loop.js';
import { createRequestGuard } from '../net-guard.js';
import { extractButtonVariants } from '../../../src/extractors/button-variants.js';
import { captureComponentStates } from '../../../src/deep/component-states.js';
import { installRequestGuard } from '../../../src/crawler.js';

const FIXTURE = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#1a1f36;background:#fff}
nav{display:flex;align-items:center;justify-content:space-between;padding:14px 32px;border-bottom:1px solid #e3e8ee}
nav .brand{font-weight:700;font-size:20px;color:#1a1f36;text-decoration:none}
nav ul{display:flex;gap:24px;list-style:none;margin:0;padding:0}nav ul a{color:#4a5568;text-decoration:none;font-size:14px}
nav .cta{color:#635bff;font-weight:600;text-decoration:none;font-size:14px}
.hero{padding:96px 32px;text-align:center;background:#f6f9fc}.hero h1{font-size:52px;margin:0 0 16px;line-height:1.1}
.hero p{font-size:18px;color:#4a5568;max-width:560px;margin:0 auto 28px}
.btn{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 20px;border-radius:8px;font-size:15px;font-weight:600;border:0;cursor:pointer;text-decoration:none}
.btn.primary{background:#635bff;color:#fff}.btn.primary:hover{background:#4f46e5}.btn.outline{background:transparent;border:1px solid #cbd5e1;color:#1a1f36}
.btn.ghost{background:transparent;color:#635bff}.btn.sm{height:34px;padding:0 12px;font-size:13px}
.btn:focus-visible{outline:2px solid #00d4ff;outline-offset:2px}
section.features{padding:64px 32px}section.features h2{text-align:center;font-size:34px;margin:0 0 8px}
section.features>p{text-align:center;color:#4a5568;margin:0 0 32px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;max-width:960px;margin:0 auto}
.grid>div{background:#f6f9fc;border-radius:12px;padding:24px}.grid h3{margin:0 0 8px;font-size:18px}.grid p{margin:0;color:#4a5568;font-size:14px}
.card{width:360px;border:1px solid #e3e8ee;border-radius:12px;padding:24px;margin:32px}.card h3{margin:0 0 6px;font-size:20px}.card p{margin:0;color:#4a5568;font-size:14px}
input.field{height:40px;width:300px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;margin:0 32px}
.badge{display:inline-block;padding:2px 10px;border-radius:999px;background:#e6e4ff;color:#4f46e5;font-size:12px;font-weight:600;margin:0 32px}
</style></head><body>
<nav><a class="brand" href="#">Acme</a><ul><li><a href="#">Product</a></li><li><a href="#">Pricing</a></li><li><a href="#">Docs</a></li></ul><a class="cta" href="#">Sign in</a></nav>
<div class="hero"><h1>Payments for the internet</h1><p>Millions of companies use Acme to accept payments and grow revenue online.</p>
<a class="btn primary" href="#">Start now</a> <a class="btn outline" href="#">Contact sales</a></div>
<section class="features"><h2>Built for scale</h2><p>Everything you need, nothing you do not.</p><div class="grid"><div><h3>Fast</h3><p>Responses in milliseconds.</p></div><div><h3>Safe</h3><p>Encrypted at rest.</p></div><div><h3>Open</h3><p>Documented APIs.</p></div></div></section>
<div class="card"><h3>Starter plan</h3><p>For small teams getting going with the basics.</p></div>
<p style="margin:0 32px 24px"><button class="btn primary sm">Buy</button> <button class="btn ghost">Learn more</button> <button class="btn primary" disabled>Disabled</button></p>
<p><input class="field" placeholder="you@example.com"></p>
<p><span class="badge">Beta</span></p>
</body></html>`;

const snapshot = {
  v: 1, url: 'https://acme.test', capturedAt: '2026-11-01T00:00:00Z',
  roles: { primary: '#635bff', secondary: '#0a2540', accent: '#00d4ff', text: '#1a1f36', background: '#ffffff', surface: '#f6f9fc', fontHeading: 'Arial', fontBody: 'Arial' },
  colors: [{ hex: '#635bff', share: 0.2, count: 40 }], fonts: [{ family: 'Arial', share: 0.8 }], sizes: [12, 14, 16, 20], spacing: { base: 4, scale: [4, 8, 16] },
  radii: [8, 12, 999], shadows: [], motion: { durations: [150], easings: ['ease'] }, components: {}, scores: {}, tokens: {},
};

let browser;
let page;
let capture;

before(async () => {
  try {
    browser = await chromium.launch({ headless: true });
  } catch {
    return;
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  page = await context.newPage();
  await page.setContent(FIXTURE);
  capture = await captureFromPage(page, { extractButtonVariants, captureComponentStates, primaryHex: '#635bff' });
});
after(async () => { await browser?.close(); });

describe('in a real browser', { skip: false }, () => {
  test('the capture finds the components and their variants', (t) => {
    if (!browser) return t.skip('no Chromium installed');
    const kinds = capture.crops.map((c) => c.kind);
    for (const k of ['button', 'input', 'badge', 'nav', 'hero', 'section']) assert.ok(kinds.includes(k), `found ${k}`);
    const roles = capture.crops.filter((c) => c.kind === 'button').map((c) => c.role);
    assert.ok(roles.includes('primary') && roles.includes('outline') && roles.includes('ghost'), roles.join());
    for (const c of capture.crops) {
      assert.deepEqual([...c.png.subarray(1, 4)], [0x50, 0x4e, 0x47], `${c.id} is a PNG`);
      assert.ok(c.box.w > 4 && c.box.h > 4);
    }
    assert.ok(capture.buttonSizes.length >= 2);
    assert.ok(capture.states.length > 0, 'control states were probed');
  });

  test('a disabled control is not used as an example, and the page is left untouched', async (t) => {
    if (!browser) return t.skip('no Chromium installed');
    assert.ok(!capture.crops.some((c) => c.texts?.label === 'Disabled'));
    assert.equal(await page.locator('[data-dl-cs]').count(), 0, 'the states probe cleaned up after itself');
  });

  test('the measured kit scores close to the page and every number is a measurement', async (t) => {
    if (!browser) return t.skip('no Chromium installed');
    const spec = buildSpec({ facts: buildFacts({ snapshot }), capture, snapshotUrl: snapshot.url });
    const baseline = baselineDefs(spec);
    const renderer = await openRenderer({ chromium, installRequestGuard });
    try {
      const pngs = Object.fromEntries(capture.crops.map((c) => [c.id, c.png]));
      const out = await runLoop({ spec, pngs, baseline, renderer, ai: null });
      assert.ok(out.overall >= 80, `overall ${out.overall}`);
      for (const [kind, c] of Object.entries(out.components)) {
        if (!c.verified) { assert.equal(c.score, null, kind); continue; }
        assert.ok(c.score >= 70, `${kind} ${c.score}`);
        assert.ok(c.samples.every((s) => s.size.rendered.w > 0 && s.size.source.w > 0), kind);
      }
      assert.equal(out.components.card.verified, true);
      assert.ok(Object.keys(out.media).length >= 6);
    } finally {
      await renderer.close();
    }
  });

  test('the render browser cannot reach any network', async (t) => {
    if (!browser) return t.skip('no Chromium installed');
    const guard = localOnlyGuard(createRequestGuard());
    assert.equal(await guard('data:text/html,x'), true);
    assert.equal(await guard('about:blank'), true);
    assert.equal(await guard('https://example.com/'), false);
    assert.equal(await guard('http://127.0.0.1:80/'), false);
    assert.equal(await guard('file:///etc/passwd'), false);
    assert.equal(await guard('ws://example.com/'), false);

    const context = await browser.newContext({ offline: true, serviceWorkers: 'block' });
    await installRequestGuard(context, guard);
    const p = await context.newPage();
    await p.setContent('<body>x</body>');
    const result = await p.evaluate(() => fetch('https://example.com/').then(() => 'reached', () => 'blocked'));
    assert.equal(result, 'blocked');
    await context.close();
  });

  test('the sandbox-grade document ignores a stray script', async (t) => {
    if (!browser) return t.skip('no Chromium installed');
    const { buildKitDoc } = await import('./preview.js');
    const doc = buildKitDoc({ vars: [], defs: {}, body: '<img src="https://example.com/x.png" onerror="document.title=\'ran\'"><script>document.title="ran"</script>' });
    const context = await browser.newContext({ offline: true });
    const p = await context.newPage();
    const failures = [];
    p.on('requestfailed', (r) => failures.push(`${r.url()} ${r.failure()?.errorText}`));
    await p.setContent(doc);
    await p.waitForTimeout(150);
    assert.notEqual(await p.title(), 'ran', 'the CSP blocked the inline script');
    const img = failures.find((f) => f.startsWith('https://example.com'));
    assert.ok(!img || /csp/i.test(img), `the image was stopped by the CSP, not the network: ${img}`);
    await context.close();
  });
});
