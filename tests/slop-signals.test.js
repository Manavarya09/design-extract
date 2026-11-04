import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { extractDesignLanguage } from '../src/index.js';
import { scoreGeneric } from '../src/slop/index.js';

// A page built from the tells the page-level detectors look for.
const GENERIC = `<!doctype html><html><head><title>Acme AI</title><style>
:root { --radius: 0.5rem; --background: 0 0% 100%; --foreground: 240 10% 3.9%; --muted-foreground: 240 3.8% 46.1%; --border: 240 5.9% 90%; --ring: 240 5.9% 10%; }
body { margin: 0; font-family: Georgia, serif; color: #111; background: #fff; }
.pill { display: inline-block; height: 26px; line-height: 26px; padding: 0 12px; border-radius: 13px; background: #eef; font-size: 13px; }
h1 { font-size: 56px; margin: 12px 0; }
.grad { background: linear-gradient(90deg, #ff4d4d, #f9cb28); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; }
.accent { color: #e11d48; }
.orb { position: absolute; top: 0; left: 0; width: 400px; height: 400px; filter: blur(80px); background: #f0abfc; }
.cards { display: flex; gap: 16px; }
.card { width: 200px; height: 160px; backdrop-filter: blur(12px); background: rgba(255,255,255,.4); }
.tile { width: 44px; height: 44px; border-radius: 10px; background: rgba(244, 63, 94, 0.12); display: grid; place-items: center; }
.tile svg { width: 22px; height: 22px; }
.caps { text-transform: uppercase; letter-spacing: 2px; font-size: 12px; }
.stats { display: flex; gap: 24px; } .stats b { font-size: 36px; }
.step { font-size: 40px; }
.btn { display: inline-block; height: 40px; line-height: 40px; padding: 0 16px; background: #111; color: #fff; }
.dots { display: flex; gap: 6px; } .dots i { width: 12px; height: 12px; border-radius: 50%; }
.plans { display: flex; gap: 12px; } .plans div { width: 220px; }
</style></head><body>
<div class="orb"></div>
<main>
<section><span class="pill">✨ Introducing Acme 2.0</span>
<h1>Ship <span class="grad">beautiful apps</span> with <span class="accent">AI</span> today</h1>
<a class="btn" href="#">Get started →</a> <a class="btn" href="#">See demo →</a> <a class="btn" href="#">Talk to us →</a>
<div class="dots"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></div></section>
<section><p class="caps">Features</p><h2>Everything you need</h2>
<div class="cards">
<div class="card"><div class="tile"><svg class="lucide lucide-sparkles" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg></div>Fast</div>
<div class="card"><div class="tile"><svg class="lucide lucide-zap" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg></div>Safe</div>
<div class="card"><div class="tile"><svg class="lucide lucide-rocket" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg></div>Easy</div>
</div></section>
<section><p class="caps">Numbers</p><h2>Loved by teams</h2><div class="stats"><div><b>10K+</b> users</div><div><b>99.9%</b> uptime</div><div><b>4.9★</b> rating</div></div></section>
<section><p class="caps">How it works</p><h2>Three steps</h2><div><span class="step">01</span> Sign up</div><div><span class="step">02</span> Connect</div><div><span class="step">03</span> Ship</div></section>
<section><h2>Pricing</h2><div class="plans"><div>Starter $9</div><div>Pro $29 Most popular</div><div>Team $99</div></div></section>
</main></body></html>`;

// The same content, made by hand: no decoration standing in for design.
const PLAIN = `<!doctype html><html><head><title>Acme</title><style>
body { margin: 0; font-family: Georgia, serif; color: #1b1d3a; background: #f4f1ea; }
h1 { font-size: 56px; margin: 12px 0; } h2 { font-size: 32px; }
.btn { display: inline-block; height: 40px; line-height: 40px; padding: 0 16px; background: #9c2f1c; color: #fff; }
</style></head><body><main>
<section><h1>Acme keeps the books for small studios</h1><p>Invoices, receipts and tax in one ledger.</p><a class="btn" href="#">Start a ledger</a> <a class="btn" href="#">Read the guide</a></section>
<section><h2>What it does</h2><p>It reads your bank feed and sorts each line.</p></section>
<section><h2>Pricing</h2><p>One plan, $12 a month.</p></section>
</main></body></html>`;

async function read(html) {
  const server = createServer((req, res) => { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(html); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    return await extractDesignLanguage(`http://127.0.0.1:${server.address().port}/`);
  } finally {
    server.close();
  }
}

test('page-level tells are measured in the browser and each one is flagged', async () => {
  const d = await read(GENERIC);
  const ids = scoreGeneric(d).flags.map((f) => f.id);
  for (const id of ['gradient-text', 'hero-eyebrow-pill', 'accent-word-headline', 'tinted-icon-tiles', 'tracked-caps-labels',
    'blurred-orbs', 'glass-cards', 'stat-strip', 'most-popular-tier', 'numbered-steps', 'arrow-ctas', 'ai-glyphs',
    'fake-window-chrome', 'stock-theme-tokens']) {
    assert.ok(ids.includes(id), `${id} missing from ${ids.join(', ')}`);
  }
  assert.equal(d.slopSignals.eyebrowPill.text, '✨ Introducing Acme 2.0');
  assert.deepEqual(d.slopSignals.statStrips[0], ['10K+', '99.9%', '4.9★']);
});

test('a plain hand-made page trips none of the page-level tells', async () => {
  const d = await read(PLAIN);
  const pageLevel = new Set(['gradient-text', 'hero-eyebrow-pill', 'accent-word-headline', 'tinted-icon-tiles', 'tracked-caps-labels',
    'blurred-orbs', 'glass-cards', 'templated-display-face', 'stat-strip', 'most-popular-tier', 'fade-up-everything', 'numbered-steps',
    'arrow-ctas', 'ai-glyphs', 'fake-window-chrome', 'stock-theme-tokens']);
  const hits = scoreGeneric(d).flags.map((f) => f.id).filter((id) => pageLevel.has(id));
  assert.deepEqual(hits, []);
});

test('a page read without signals (older captures) gets no page-level flags', () => {
  const r = scoreGeneric({ meta: {}, slopSignals: null });
  assert.deepEqual(r.flags, []);
});

test('a read without page-level signals is scored on the checks it can answer', () => {
  const base = { meta: {}, gradients: { gradients: [{ raw: 'linear-gradient(#6366f1,#a855f7)', stops: [{ color: '#6366f1' }, { color: '#a855f7' }] }] } };
  const without = scoreGeneric(base);
  const withEmpty = scoreGeneric({ ...base, slopSignals: {} });
  assert.ok(without.score > withEmpty.score, `${without.score} should beat ${withEmpty.score}`);
});
