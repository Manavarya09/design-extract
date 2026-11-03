// SSRF guard against the real crawler and a real Chromium.
//
// The fixture "origin" and "internal" servers both live on 127.0.0.1, which the
// guard rightly refuses. So the tests give the origin a public-looking name
// (origin.example), and a checker that maps ONLY that name to 127.0.0.1. Every
// other target (the internal server as an IP literal, 169.254.169.254,
// 10.0.0.1, bare hostnames) goes through the real checker, which must refuse it.
// Skipped when Chromium cannot launch.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { crawlPage } from '../src/crawler.js';
import { extractDesignLanguage } from '../src/index.js';
import { createRequestGuard, createHostChecker, startEgressProxy } from '../website/lib/net-guard.js';
import { startFixtures } from './ssrf/fixture-server.js';

let fx;
let proxy;
let named; // http://origin.example:<port>
let chromiumOk = true;
const blocked = [];

// No test target should ever need real DNS: fail loudly if one does.
const noDns = async (h) => { throw new Error(`unexpected DNS lookup for ${h}`); };

const realChecker = createHostChecker({ lookup: noDns, cacheMs: 0 });
const testChecker = {
  async check(host) {
    if (host === 'origin.example') return { ok: true, addresses: ['127.0.0.1'] };
    return realChecker.check(host);
  },
};

// Route-level guard: real checks for everything except the named origin.
function routeGuard() {
  const real = createRequestGuard({
    checker: testChecker,
    extraPorts: [Number(new URL(fx.originUrl).port), Number(new URL(fx.internalUrl).port)],
    onBlock: (u, r) => blocked.push([u, r]),
  });
  return real;
}

// Hosted-style options: route guard plus the pinned egress proxy.
function hosted() {
  return { requestGuard: routeGuard(), egressProxy: proxy.url };
}

const NAV_BLOCKED = /net::ERR_(BLOCKED_BY_CLIENT|TUNNEL_CONNECTION_FAILED|EMPTY_RESPONSE|PROXY_CONNECTION_FAILED)/;

before(async () => {
  fx = await startFixtures();
  named = `http://origin.example:${new URL(fx.originUrl).port}`;
  proxy = await startEgressProxy({
    checker: testChecker,
    allowedPorts: [80, 443, Number(new URL(fx.originUrl).port), Number(new URL(fx.internalUrl).port)],
    onBlock: (what, reason) => blocked.push([what, reason]),
  });
  try {
    await crawlPage(`${fx.originUrl}/ok`, {});
  } catch (e) {
    if (/Executable doesn't exist|browserType\.launch|Failed to launch/i.test(String(e?.message))) chromiumOk = false;
    else throw e;
  }
  fx.resetStats();
});

after(async () => {
  // The PDF tests lease the shared Chromium; close it so the process can exit.
  try { await (await import("../website/lib/ops/browser-guard.js")).sharedBrowserPool().close(); } catch { /* the pool was never loaded */ }
  await proxy?.close();
  await fx?.close();
});

function t(name, fn) {
  test(name, { timeout: 90_000 }, async (ctx) => {
    if (!chromiumOk) return ctx.skip('Chromium is not available');
    blocked.length = 0;
    fx.resetStats();
    await fn(ctx);
  });
}

// ---- Controls: no guard means unchanged CLI behaviour ------------------

t('control: without a guard the crawler reaches the internal server (CLI behaviour unchanged)', async () => {
  const r = await crawlPage(`${fx.originUrl}/fetch-internal`, {});
  assert.equal(r.title, 'LEAK');
  assert.ok(fx.stats.internalRequests.includes('/secret'));
});

t('control: without a guard a redirect to the internal server is followed', async () => {
  await crawlPage(`${fx.originUrl}/redirect-internal`, {}).catch(() => {});
  assert.ok(fx.stats.internalRequests.includes('/secret'));
});

// ---- Guarded: normal pages still work ----------------------------------

t('a guarded crawl of a normal page works, including a same-origin redirect', async () => {
  const r = await crawlPage(`${named}/redirect-ok`, hosted());
  assert.equal(r.title, 'OK');
  assert.deepEqual(blocked, []);
});

// ---- Redirects: every hop is re-checked --------------------------------

t('a redirect to the internal server aborts the navigation and never connects', async () => {
  await assert.rejects(crawlPage(`${named}/redirect-internal`, hosted()), NAV_BLOCKED);
  assert.equal(fx.stats.internalConnections, 0);
  assert.deepEqual(fx.stats.internalRequests, []);
  assert.ok(blocked.some(([w]) => String(w).includes('127.0.0.1')));
});

t('a redirect to http://169.254.169.254/ aborts the navigation', async () => {
  await assert.rejects(crawlPage(`${named}/redirect-metadata`, hosted()), NAV_BLOCKED);
  assert.ok(blocked.some(([w]) => String(w).includes('169.254.169.254')));
});

t('every hop of a redirect chain is re-checked', async () => {
  await assert.rejects(crawlPage(`${named}/redirect-chain`, hosted()), NAV_BLOCKED);
  assert.ok(blocked.some(([w]) => String(w).includes('169.254.169.254')));
});

t('the proxy alone (no route guard) also stops a redirect to the internal server', async () => {
  await assert.rejects(crawlPage(`${named}/redirect-internal`, { egressProxy: proxy.url }), NAV_BLOCKED);
  assert.equal(fx.stats.internalConnections, 0);
});

t('a sub-resource that redirects to the internal server is stopped', async () => {
  await crawlPage(`${named}/img-redirect-internal`, hosted());
  assert.equal(fx.stats.internalConnections, 0);
  assert.deepEqual(fx.stats.internalRequests, []);
});

// ---- Page-initiated requests -------------------------------------------

t('a page fetch() to the internal server is blocked at the network layer', async () => {
  const r = await crawlPage(`${named}/fetch-internal`, hosted());
  assert.equal(r.title, 'BLOCKED');
  assert.equal(fx.stats.internalConnections, 0);
});

t('a page fetch() to http://10.0.0.1/ is blocked', async () => {
  const r = await crawlPage(`${named}/fetch-private-ip`, hosted());
  assert.equal(r.title, 'BLOCKED');
  assert.ok(blocked.some(([u]) => String(u).includes('10.0.0.1')));
});

t('a page fetch() to a single-label host (http://api/) is blocked', async () => {
  const r = await crawlPage(`${named}/single-label`, hosted());
  assert.equal(r.title, 'BLOCKED');
  assert.ok(blocked.some(([u]) => String(u).includes('api')));
});

t('XHR, iframes and images to the internal server are blocked', async () => {
  const opts = hosted();
  assert.equal((await crawlPage(`${named}/xhr-internal`, opts)).title, 'BLOCKED');
  await crawlPage(`${named}/iframe-internal`, opts);
  await crawlPage(`${named}/img-internal`, opts);
  assert.equal(fx.stats.internalConnections, 0);
  assert.deepEqual(fx.stats.internalRequests, []);
});

t('a WebSocket to the internal server is blocked', async () => {
  const r = await crawlPage(`${named}/ws-internal`, hosted());
  assert.equal(r.title, 'BLOCKED');
  assert.equal(fx.stats.internalConnections, 0);
});

t('a request to a non-standard port is blocked even on a public-looking host', async () => {
  const r = await crawlPage(`${named}/fetch-odd-port`, hosted());
  assert.equal(r.title, 'BLOCKED');
});

t('the dark-mode context is guarded too', async () => {
  const r = await crawlPage(`${named}/fetch-internal`, { ...hosted(), dark: true });
  assert.ok(r.dark);
  assert.equal(fx.stats.internalConnections, 0);
});

t('a route guard that throws fails closed', async () => {
  await assert.rejects(
    crawlPage(`${named}/ok`, { requestGuard: async () => { throw new Error('boom'); } }),
    NAV_BLOCKED,
  );
});

t('a guard cannot be combined with a remote browser (fails closed)', async () => {
  await assert.rejects(
    crawlPage(`${named}/ok`, { ...hosted(), wsEndpoint: 'wss://example.invalid/' }),
    /remote browser/,
  );
});

// ---- Hosted env switch --------------------------------------------------

function withEnv(vars, fn) {
  const prev = {};
  for (const k of Object.keys(vars)) { prev[k] = process.env[k]; if (vars[k] === undefined) delete process.env[k]; else process.env[k] = vars[k]; }
  return fn().finally(() => {
    for (const k of Object.keys(vars)) { if (prev[k] === undefined) delete process.env[k]; else process.env[k] = prev[k]; }
  });
}

t('DESIGNLANG_HOSTED_GUARD=1 refuses to run without EGRESS_FIREWALL=1', async () => {
  await withEnv({ DESIGNLANG_HOSTED_GUARD: '1', EGRESS_FIREWALL: undefined }, async () => {
    await assert.rejects(crawlPage(`${named}/ok`, {}), /egress firewall/);
  });
});

t('DESIGNLANG_HOSTED_GUARD=1 + EGRESS_FIREWALL=1 installs guard and proxy with no option passed', async () => {
  await withEnv({ DESIGNLANG_HOSTED_GUARD: '1', EGRESS_FIREWALL: '1' }, async () => {
    // The shared guard refuses the loopback origin itself.
    await assert.rejects(crawlPage(`${fx.originUrl}/ok`, {}), NAV_BLOCKED);
    assert.equal(fx.stats.internalConnections, 0);
    // An explicit `false` opts out.
    const r = await crawlPage(`${fx.originUrl}/ok`, { requestGuard: false });
    assert.equal(r.title, 'OK');
  });
});

t('without the env flag nothing is guarded (CLI default)', async () => {
  await withEnv({ DESIGNLANG_HOSTED_GUARD: undefined }, async () => {
    const r = await crawlPage(`${fx.originUrl}/ok`, {});
    assert.equal(r.title, 'OK');
  });
});

// ---- Engine option: viewport screenshot --------------------------------

t('viewportScreenshot returns a WebP buffer that never reaches JSON', async () => {
  const design = await extractDesignLanguage(`${named}/ok`, { ...hosted(), viewportScreenshot: true });
  const shot = design.meta.viewportShot;
  assert.ok(Buffer.isBuffer(shot) && shot.length > 100);
  assert.equal(shot.subarray(0, 4).toString('latin1'), 'RIFF');
  assert.equal(shot.subarray(8, 12).toString('latin1'), 'WEBP');
  assert.equal(JSON.stringify(design).includes('"viewportShot"'), false);
});

t('viewportScreenshot is off by default', async () => {
  const design = await extractDesignLanguage(`${fx.originUrl}/ok`, {});
  assert.equal(design.meta.viewportShot, undefined);
});

// ---- PDF live path ------------------------------------------------------

t('hosted PDF render (trusted HTML) cannot reach the internal server', async () => {
  const { renderBrandPdf } = await import('../website/lib/pdf.js');
  await withEnv({ DESIGNLANG_HOSTED_GUARD: '1', EGRESS_FIREWALL: '1' }, async () => {
    const html = `<!doctype html><html><body><h1>Brand</h1>
      <img src="${fx.internalUrl}/logo.png"><img src="http://169.254.169.254/x.png">
      <script>fetch(${JSON.stringify(fx.internalUrl + '/f')}).catch(() => {});</script></body></html>`;
    const pdf = await renderBrandPdf(html, 'example.com', { trusted: true });
    assert.equal(pdf.subarray(0, 4).toString('latin1'), '%PDF');
  });
  assert.equal(fx.stats.internalConnections, 0);
  assert.deepEqual(fx.stats.internalRequests, []);
});

t('hosted PDF render refuses to run without EGRESS_FIREWALL=1', async () => {
  const { renderBrandPdf } = await import('../website/lib/pdf.js');
  await withEnv({ DESIGNLANG_HOSTED_GUARD: '1', EGRESS_FIREWALL: undefined }, async () => {
    await assert.rejects(renderBrandPdf('<p>x</p>', 'example.com', { trusted: true }), /egress firewall/);
  });
});
