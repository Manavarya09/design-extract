import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertPublicUrl, createRequestGuard, createHostChecker, hostedGuardEnabled } from './net-guard.js';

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
  for (const u of ['https://good.example/', 'http://good.example:8080/x', 'wss://good.example/socket',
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

test('hostedGuardEnabled reads DESIGNLANG_HOSTED_GUARD=1 only', () => {
  assert.equal(hostedGuardEnabled({}), false);
  assert.equal(hostedGuardEnabled({ DESIGNLANG_HOSTED_GUARD: '0' }), false);
  assert.equal(hostedGuardEnabled({ DESIGNLANG_HOSTED_GUARD: 'true' }), false);
  assert.equal(hostedGuardEnabled({ DESIGNLANG_HOSTED_GUARD: '1' }), true);
});
