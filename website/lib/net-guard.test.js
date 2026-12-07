import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import http from 'node:http';
import { assertPublicUrl, createRequestGuard, createHostChecker, hostedGuardEnabled, assertHostedReady, startEgressProxy } from './net-guard.js';

// A fake resolver: name -> list of addresses (or an Error).
function fakeLookup(table, calls = []) {
  return async (host) => {
    calls.push(host);
    const v = table[host];
    if (v instanceof Error) throw v;
    if (!v) throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' });
    return v.map((address) => ({ address, family: address.includes(':') ? 6 : 4 }));
  };
}

const DNS = {
  'good.example': ['93.184.216.34'],
  'good6.example': ['2606:4700:4700::1111'],
  'dual.example': ['93.184.216.34', '2606:4700:4700::1111'],
  'loop.example': ['127.0.0.1'],
  'meta.example': ['169.254.169.254'],
  'lan.example': ['10.1.2.3'],
  'cgnat.example': ['100.64.0.9'],
  'mixed.example': ['93.184.216.34', '10.0.0.1'],
  'mixed6.example': ['2606:4700:4700::1111', 'fd00::1'],
  'mapped.example': ['::ffff:127.0.0.1'],
  'mapped-hex.example': ['::ffff:7f00:1'],
  'sixtofour.example': ['2002:7f00:1::'],
  'nat64.example': ['64:ff9b::a9fe:a9fe'],
  'loop6.example': ['::1'],
  'multicast.example': ['224.0.0.1'],
  'empty.example': [],
  'broken.example': new Error('SERVFAIL'),
};

test('assertPublicUrl accepts hosts whose every answer is public', async () => {
  const lookup = fakeLookup(DNS);
  for (const h of ['good.example', 'good6.example', 'dual.example']) {
    const r = await assertPublicUrl(`https://${h}/x`, { lookup });
    assert.equal(r.ok, true, h);
    assert.equal(r.url, `https://${h}/x`);
  }
});

test('assertPublicUrl rejects hostnames that resolve to non-public addresses', async () => {
  const lookup = fakeLookup(DNS);
  for (const h of ['loop.example', 'meta.example', 'lan.example', 'cgnat.example', 'mixed.example', 'mixed6.example',
    'mapped.example', 'mapped-hex.example', 'sixtofour.example', 'nat64.example', 'loop6.example', 'multicast.example']) {
    const r = await assertPublicUrl(`https://${h}`, { lookup });
    assert.equal(r.ok, false, h);
    assert.equal(r.status, 400);
    assert.match(r.reason, /non-public/);
  }
});

test('assertPublicUrl rejects unresolvable names, empty answers and resolver errors', async () => {
  const lookup = fakeLookup(DNS);
  for (const h of ['nope.example', 'empty.example', 'broken.example']) {
    const r = await assertPublicUrl(`https://${h}`, { lookup });
    assert.equal(r.ok, false, h);
    assert.match(r.reason, /resolved/);
  }
});

test('assertPublicUrl still applies the syntactic rules before any DNS', async () => {
  const calls = [];
  const lookup = fakeLookup({ api: ['93.184.216.34'], 'localhost': ['93.184.216.34'] }, calls);
  for (const u of ['localhost.', 'http://api', '169.254.169.254.nip.io', '100.64.0.1', '224.0.0.1', 'https://u:p@good.example']) {
    const r = await assertPublicUrl(u, { lookup });
    assert.equal(r.ok, false, u);
  }
  assert.deepEqual(calls, [], 'no lookup should be made for syntactically rejected input');
});

test('a hostname that is public on the first lookup and private on the second is refused (rebinding)', async () => {
  let n = 0;
  const lookup = async () => [{ address: n++ === 0 ? '93.184.216.34' : '127.0.0.1', family: 4 }];
  // Two independent checks (no shared cache), as two requests across the TTL would be.
  const first = await assertPublicUrl('https://rebind.example', { lookup });
  const second = await assertPublicUrl('https://rebind.example', { lookup });
  assert.equal(first.ok, true);
  assert.equal(second.ok, false);
});

test('rebinding is caught once the cache window expires', async () => {
  let t = 0;
  let n = 0;
  const checker = createHostChecker({
    cacheMs: 60_000,
    now: () => t,
    lookup: async () => [{ address: n++ === 0 ? '93.184.216.34' : '10.0.0.1', family: 4 }],
  });
  assert.equal((await checker.check('rebind.example')).ok, true);
  t = 59_999;
  assert.equal((await checker.check('rebind.example')).ok, true, 'cached within the window');
  t = 60_000;
  assert.equal((await checker.check('rebind.example')).ok, false, 'refreshed after the window');
});

test('the host cache makes one lookup for many concurrent requests', async () => {
  const calls = [];
  const guard = createRequestGuard({ lookup: fakeLookup(DNS, calls), cacheMs: 60_000 });
  const results = await Promise.all(Array.from({ length: 200 }, (_, i) => guard(`https://good.example/a${i}.js`)));
  assert.ok(results.every((r) => r === true));
  assert.equal(calls.length, 1);
});

test('request guard allows public http(s)/ws(s) and local data:/blob:/about:', async () => {
  const guard = createRequestGuard({ lookup: fakeLookup(DNS) });
  for (const u of ['https://good.example/', 'http://good.example:80/x', 'wss://good.example/socket',
    'http://93.184.216.34/', 'https://[2606:4700:4700::1111]/', 'data:image/png;base64,AAAA',
    'blob:https://good.example/uuid', 'about:blank']) {
    assert.equal(await guard(u), true, u);
  }
});

test('request guard blocks internal targets a page might reach for', async () => {
  const blocked = [];
  const guard = createRequestGuard({ lookup: fakeLookup(DNS), onBlock: (u, r) => blocked.push([u, r]) });
  for (const u of ['http://169.254.169.254/latest/meta-data/', 'http://10.0.0.1/', 'http://127.0.0.1:3000/', 'http://[::1]/',
    'http://[::ffff:7f00:1]/', 'http://api/', 'http://localhost./', 'http://metadata.google.internal/',
    'http://100.64.0.1/', 'http://224.0.0.1/', 'ws://10.0.0.1/', 'wss://loop.example/', 'https://meta.example/',
    'https://mixed.example/', 'ftp://good.example/', 'file:///etc/passwd', 'chrome://settings', 'javascript:alert(1)',
    'not a url', '']) {
    assert.equal(await guard(u), false, u);
  }
  assert.equal(blocked.length, 20); // one onBlock per URL above
});

test('request guard fails closed when the resolver throws', async () => {
  const guard = createRequestGuard({ lookup: async () => { throw new Error('boom'); } });
  assert.equal(await guard('https://anything.example/'), false);
});

test('request guard fails closed when the resolver hangs past the timeout', { timeout: 15000 }, async () => {
  const guard = createRequestGuard({ lookup: () => new Promise(() => {}) });
  assert.equal(await guard('https://hang.example/'), false);
});

test('a throwing onBlock observer does not turn a block into an allow', async () => {
  const guard = createRequestGuard({ lookup: fakeLookup(DNS), onBlock: () => { throw new Error('observer'); } });
  assert.equal(await guard('http://10.0.0.1/'), false);
});

test('request guard rejects explicit ports other than 80/443 (443 only for https/wss)', async () => {
  const guard = createRequestGuard({ lookup: fakeLookup(DNS) });
  const ok = ['http://good.example:80/', 'http://good.example:443/', 'https://good.example:443/', 'ws://good.example:80/', 'wss://good.example:443/'];
  const bad = ['http://good.example:8080/', 'https://good.example:8443/', 'https://good.example:80/', 'wss://good.example:80/',
    'http://good.example:22/', 'http://good.example:6379/', 'http://93.184.216.34:3000/'];
  for (const u of ok) assert.equal(await guard(u), true, u);
  for (const u of bad) assert.equal(await guard(u), false, u);
});

test('the default DNS cache is short (5 s), not a minute', async () => {
  let t = 0;
  let n = 0;
  // createRequestGuard builds its checker with the default cacheMs.
  const guard = createRequestGuard({ lookup: async () => [{ address: n++ === 0 ? '93.184.216.34' : '10.0.0.1', family: 4 }] });
  assert.equal(await guard('https://r.example/'), true);
  assert.equal(await guard('https://r.example/'), true);
  await new Promise((r) => setTimeout(r, 5100));
  assert.equal(await guard('https://r.example/'), false);
  void t;
});

test('assertHostedReady requires EGRESS_FIREWALL=1 in hosted mode only', () => {
  assert.doesNotThrow(() => assertHostedReady({}));
  assert.throws(() => assertHostedReady({ DESIGNLANG_HOSTED_GUARD: '1' }), /EGRESS_FIREWALL=1/);
  assert.throws(() => assertHostedReady({ DESIGNLANG_HOSTED_GUARD: '1', EGRESS_FIREWALL: '0' }), /EGRESS_FIREWALL=1/);
  assert.doesNotThrow(() => assertHostedReady({ DESIGNLANG_HOSTED_GUARD: '1', EGRESS_FIREWALL: '1' }));
});

// ---- egress proxy -----------------------------------------------------

function connectVia(proxy, target) {
  return new Promise((resolve, reject) => {
    const s = net.connect(proxy.port, '127.0.0.1', () => s.write(`CONNECT ${target} HTTP/1.1\r\nHost: ${target}\r\n\r\n`));
    let buf = '';
    s.on('data', (d) => { buf += d; if (buf.includes('\r\n\r\n')) { s.destroy(); resolve(buf.split('\r\n')[0]); } });
    s.on('error', reject);
    s.on('close', () => resolve(buf.split('\r\n')[0] || 'closed'));
  });
}

test('egress proxy refuses CONNECT to private IPs, bad ports and unresolvable/private names', async () => {
  const blocked = [];
  const proxy = await startEgressProxy({ checker: createHostChecker({ lookup: fakeLookup(DNS), cacheMs: 0 }), onBlock: (w, r) => blocked.push([w, r]) });
  try {
    for (const target of ['169.254.169.254:80', '10.0.0.1:443', '127.0.0.1:80', '[::1]:443', '[::ffff:7f00:1]:443',
      'meta.example:443', 'mixed.example:443', 'api:80', 'good.example:22', 'good.example:8080', '93.184.216.34:6379', 'nope.example:443']) {
      assert.match(await connectVia(proxy, target), /403/, target);
    }
    assert.equal(blocked.length, 12);
  } finally { await proxy.close(); }
});

test('egress proxy connects to the validated IP, not whatever the name resolves to next (rebinding)', async () => {
  // A real listener plays the "public" target; the name's first answer maps to it
  // (via an allowed loopback test exception), later answers point at a private IP.
  const hits = [];
  const target = http.createServer((req, res) => { hits.push(req.headers.host); res.writeHead(302, { location: 'http://10.0.0.1/' }); res.end(); });
  await new Promise((r) => target.listen(0, '127.0.0.1', r));
  const port = target.address().port;
  let answers = 0;
  const checker = {
    async check() { answers++; return answers === 1 ? { ok: true, addresses: ['127.0.0.1'] } : { ok: false, reason: 'rebound' }; },
  };
  const proxy = await startEgressProxy({ checker, allowedPorts: [port] });
  try {
    const first = await new Promise((resolve, reject) => {
      http.get({ host: '127.0.0.1', port: proxy.port, path: `http://rebind.example:${port}/x`, headers: { host: `rebind.example:${port}` } },
        (res) => { res.resume(); res.on('end', () => resolve(res)); }).on('error', reject);
    });
    // The 302 is handed to the browser untouched, never followed by the proxy.
    assert.equal(first.statusCode, 302);
    assert.equal(first.headers.location, 'http://10.0.0.1/');
    assert.deepEqual(hits, [`rebind.example:${port}`]);
    // A second connection re-resolves (no positive cache) and is now refused.
    await new Promise((resolve) => {
      http.get({ host: '127.0.0.1', port: proxy.port, path: `http://rebind.example:${port}/x`, headers: { host: `rebind.example:${port}` } })
        .on('error', resolve).on('response', (r) => { r.resume(); resolve(); });
    });
    assert.equal(hits.length, 1);
  } finally { await proxy.close(); target.closeAllConnections(); await new Promise((r) => target.close(r)); }
});

test('egress proxy tunnels CONNECT to an allowed public-looking target', async () => {
  const echo = net.createServer((s) => s.on('data', (d) => s.end(`echo:${d}`)));
  await new Promise((r) => echo.listen(0, '127.0.0.1', r));
  const port = echo.address().port;
  const proxy = await startEgressProxy({
    checker: { async check() { return { ok: true, addresses: ['127.0.0.1'] }; } },
    allowedPorts: [port],
  });
  try {
    const out = await new Promise((resolve, reject) => {
      const s = net.connect(proxy.port, '127.0.0.1', () => s.write(`CONNECT any.example:${port} HTTP/1.1\r\n\r\n`));
      let buf = '';
      let sent = false;
      s.on('data', (d) => {
        buf += d;
        if (!sent && buf.includes('200')) { sent = true; s.write('ping'); }
        if (buf.includes('echo:ping')) { s.destroy(); resolve(buf); }
      });
      s.on('error', reject);
    });
    assert.match(out, /echo:ping/);
  } finally { await proxy.close(); echo.close(); }
});

test('hostedGuardEnabled reads DESIGNLANG_HOSTED_GUARD=1 only', () => {
  assert.equal(hostedGuardEnabled({}), false);
  assert.equal(hostedGuardEnabled({ DESIGNLANG_HOSTED_GUARD: '0' }), false);
  assert.equal(hostedGuardEnabled({ DESIGNLANG_HOSTED_GUARD: 'true' }), false);
  assert.equal(hostedGuardEnabled({ DESIGNLANG_HOSTED_GUARD: '1' }), true);
});
