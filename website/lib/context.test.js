import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { generateToken, hashToken, bearerToken, TOKEN_RE } from './context/token.js';
import { createLimiter } from './context/limiter.js';
import {
  handleMcp, handleSystem, handleCreateKey, handleRevokeKey, handleListKeys, handleCheck,
  createServerCache, LIMITS,
} from './context/service.js';

const PROJECT = '10000000-0000-0000-0000-000000000001';
const SNAP = '20000000-0000-0000-0000-000000000001';
const USER = { id: '00000000-0000-0000-0000-000000000001' };

const snapshot = {
  v: 1,
  url: 'https://stripe.com',
  capturedAt: '2026-11-01T00:00:00Z',
  roles: { primary: '#635bff', text: '#1a1f36', background: '#ffffff', fontBody: 'Inter' },
  colors: [{ hex: '#635bff', share: 0.2, count: 40 }],
  fonts: [{ family: 'Inter', share: 0.8 }],
  sizes: [14, 16], spacing: { base: 4, scale: [4, 8, 16] }, radii: [4, 8],
  motion: { durations: [150, 300], easings: ['ease-out'] },
};

// An in-memory stand-in for the SQL functions in 20261110000300_context.sql.
function fakeStore({ monthly = 5, maxKeys = 2, follow = true } = {}) {
  const keys = new Map(); // hash -> row
  let used = 0;
  const calls = { snapshotLoads: 0 };
  return {
    keys, calls,
    async useKey(hash, units) {
      const k = keys.get(hash);
      if (!k) return { ok: false, reason: 'invalid' };
      if (k.revoked) return { ok: false, reason: 'revoked' };
      if (used + units > monthly) return { ok: false, reason: 'quota', used, limit: monthly };
      used += units;
      return { ok: true, key_id: k.id, user_id: USER.id, project_id: PROJECT, snapshot_id: k.snapshot, follow_latest: !k.snapshot, used, limit: monthly };
    },
    async createKey({ hash, prefix, label, snapshotId }) {
      if (snapshotId == null && !follow) throw new Error('pin_required');
      if ([...keys.values()].filter((k) => !k.revoked).length >= maxKeys) throw new Error('key_limit');
      const id = `30000000-0000-0000-0000-00000000000${keys.size + 1}`;
      keys.set(hash, { id, prefix, label, snapshot: snapshotId, revoked: false });
      return id;
    },
    async revokeKey(_u, id) {
      const k = [...keys.values()].find((x) => x.id === id && !x.revoked);
      if (!k) return false;
      k.revoked = true;
      return true;
    },
    async listKeys() { return [...keys.values()].map((k) => ({ id: k.id, label: k.label, key_prefix: k.prefix, revoked_at: k.revoked ? 'x' : null })); },
    async usageFor() { return { used, limit: monthly, max_keys: maxKeys, follow_latest: follow, daily_checks: follow ? null : 2 }; },
    async latestSnapshotMeta() { return { id: SNAP }; },
    async loadSnapshot() { calls.snapshotLoads++; return { id: SNAP, data: snapshot }; },
    async loadBundle() { return { cssVars: ':root{--color-primary:#635bff}' }; },
  };
}

function deps(over = {}) {
  return { store: fakeStore(), limiter: createLimiter(), cache: createServerCache(), getUser: async () => USER, ...over };
}

const post = (url, body, token, extra = {}) => new Request(`http://api.test${url}`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...extra },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

async function mint(d) {
  const res = await handleCreateKey(post('/api/context/keys', { project: PROJECT, label: 'laptop', snapshot: SNAP }), d);
  return { res, body: await res.json() };
}
const rpc = (method, params, id = 1) => ({ jsonrpc: '2.0', id, method, params });

describe('tokens', () => {
  test('are 256 bits of base64url with a dlk_ prefix, and unique', () => {
    const a = generateToken();
    const b = generateToken();
    assert.match(a.token, TOKEN_RE);
    assert.notEqual(a.token, b.token);
    assert.equal(a.hash, hashToken(a.token));
    assert.match(a.hash, /^[0-9a-f]{64}$/);
    assert.ok(!a.hash.includes(a.token.slice(4)));
    assert.equal(a.prefix, a.token.slice(0, 8));
  });
  test('bearer parsing rejects anything that is not a token', () => {
    const req = (h) => new Request('http://x', { headers: h });
    assert.equal(bearerToken(req({ authorization: 'Bearer nope' })), null);
    assert.equal(bearerToken(req({})), null);
    const { token } = generateToken();
    assert.equal(bearerToken(req({ authorization: `bearer ${token}` })), token);
  });
});

describe('creating and revoking tokens', () => {
  test('returns the token once and stores only its hash', async () => {
    const d = deps();
    const { res, body } = await mint(d);
    assert.equal(res.status, 201);
    assert.match(body.token, TOKEN_RE);
    const stored = [...d.store.keys.keys()];
    assert.deepEqual(stored, [hashToken(body.token)]);
    const list = await (await handleListKeys(new Request(`http://api.test/api/context/keys?project=${PROJECT}`), d)).json();
    assert.ok(!JSON.stringify(list).includes(body.token));
    assert.ok(!JSON.stringify(list).includes(stored[0]));
  });

  test('needs a signed-in user and valid ids', async () => {
    const anon = deps({ getUser: async () => null });
    assert.equal((await handleCreateKey(post('/k', { project: PROJECT }), anon)).status, 401);
    assert.equal((await handleCreateKey(post('/k', { project: 'nope' }), deps())).status, 400);
    assert.equal((await handleCreateKey(post('/k', 'not json'), deps())).status, 400);
    assert.equal((await handleRevokeKey(post('/r', { id: 'x' }), deps())).status, 400);
  });

  test('plan limits come back as friendly errors', async () => {
    const d = deps({ store: fakeStore({ maxKeys: 1, follow: false }) });
    const noPin = await handleCreateKey(post('/k', { project: PROJECT, label: 'a' }), d);
    assert.equal(noPin.status, 402);
    assert.equal((await noPin.json()).code, 'pin_required');
    assert.equal((await mint(d)).res.status, 201);
    const over = await handleCreateKey(post('/k', { project: PROJECT, label: 'b', snapshot: SNAP }), d);
    assert.equal(over.status, 409);
  });

  test('revoking stops the token working straight away', async () => {
    const d = deps();
    const { body } = await mint(d);
    const ok = await handleMcp(post('/api/mcp', rpc('tools/list'), body.token), d);
    assert.equal(ok.status, 200);
    const revoked = await handleRevokeKey(post('/r', { id: body.id }), d);
    assert.equal(revoked.status, 200);
    assert.equal((await handleRevokeKey(post('/r', { id: body.id }), d)).status, 404);
    const after = await handleMcp(post('/api/mcp', rpc('tools/list'), body.token), d);
    assert.equal(after.status, 401);
  });

  test('minting is rate limited', async () => {
    const d = deps({ store: fakeStore({ maxKeys: 1000 }) });
    let last;
    for (let i = 0; i < 21; i++) last = await handleCreateKey(post('/k', { project: PROJECT, snapshot: SNAP }), d);
    assert.equal(last.status, 429);
  });
});

describe('MCP endpoint', () => {
  test('rejects missing, malformed and unknown tokens with 401 and a challenge', async () => {
    const d = deps();
    for (const token of [null, 'dlk_short', generateToken().token]) {
      const res = await handleMcp(post('/api/mcp', rpc('ping'), token), d);
      assert.equal(res.status, 401);
      assert.match(res.headers.get('www-authenticate'), /Bearer/);
    }
  });

  test('only POST is served', async () => {
    const res = await handleMcp(new Request('http://api.test/api/mcp'), deps());
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('allow'), 'POST');
  });

  test('does not accept the token in the URL', async () => {
    const d = deps();
    const { body } = await mint(d);
    const res = await handleMcp(post(`/api/mcp?token=${body.token}&key=${body.token}`, rpc('ping')), d);
    assert.equal(res.status, 401);
  });

  test('parse errors, oversized bodies and notifications', async () => {
    const d = deps();
    const { body } = await mint(d);
    assert.equal((await handleMcp(post('/api/mcp', '{bad', body.token), d)).status, 400);
    assert.equal((await handleMcp(post('/api/mcp', 'x'.repeat(LIMITS.bodyBytes + 1), body.token), d)).status, 413);
    const note = await handleMcp(post('/api/mcp', { jsonrpc: '2.0', method: 'notifications/initialized' }, body.token), d);
    assert.equal(note.status, 202);
  });

  test('serves tool calls for the token\'s project, and caches the snapshot', async () => {
    const d = deps();
    const { body } = await mint(d);
    for (let i = 0; i < 3; i++) {
      const res = await handleMcp(post('/api/mcp', rpc('tools/call', { name: 'get_brand_rules', arguments: {} }), body.token), d);
      const j = await res.json();
      assert.match(j.result.content[0].text, /var\(--color-primary\)/);
    }
    assert.equal(d.store.calls.snapshotLoads, 1);
    assert.equal(res403(await handleMcp(post('/api/mcp', rpc('tools/call', { name: 'nope' }), body.token), d)), 200);
  });

  test('handshake and listings are free; tool calls spend the monthly allowance', async () => {
    const d = deps({ store: fakeStore({ monthly: 2 }) });
    const { body } = await mint(d);
    for (const m of ['initialize', 'tools/list', 'resources/list', 'ping']) {
      assert.equal((await handleMcp(post('/api/mcp', rpc(m), body.token), d)).status, 200);
    }
    const call = () => handleMcp(post('/api/mcp', rpc('tools/call', { name: 'get_snapshot_info', arguments: {} }), body.token), d);
    assert.equal((await call()).status, 200);
    assert.equal((await call()).status, 200);
    const over = await call();
    assert.equal(over.status, 429);
    assert.match((await over.json()).error.message, /allowance/);
  });

  test('rate limits a token to 60 requests a minute, and an IP that keeps failing', async () => {
    const d = deps({ store: fakeStore({ monthly: 1000 }) });
    const { body } = await mint(d);
    let status;
    for (let i = 0; i < LIMITS.perKeyPerMinute + 1; i++) status = (await handleMcp(post('/api/mcp', rpc('ping'), body.token), d)).status;
    assert.equal(status, 429);

    const d2 = deps();
    const bad = () => handleMcp(post('/api/mcp', rpc('ping'), generateToken().token, { 'x-forwarded-for': '203.0.113.9' }), d2);
    let last;
    for (let i = 0; i < LIMITS.badAuthPerIpPerMinute + 2; i++) last = await bad();
    assert.equal(last.status, 429);
    const other = await handleMcp(post('/api/mcp', rpc('ping'), generateToken().token, { 'x-forwarded-for': '198.51.100.1' }), d2);
    assert.equal(other.status, 401, 'another IP is unaffected');
  });

  test('a pruned snapshot is a clear 404, not a silent switch to another one', async () => {
    const store = fakeStore();
    const d = deps({ store });
    const { body } = await mint(d);
    store.loadSnapshot = async () => null;
    const res = await handleMcp(post('/api/mcp', rpc('tools/list'), body.token), d);
    assert.equal(res.status, 404);
  });

  test('a database outage is a 503, never an open door', async () => {
    const store = fakeStore();
    const d = deps({ store });
    const { body } = await mint(d);
    store.useKey = async () => { throw new Error('connection refused'); };
    assert.equal((await handleMcp(post('/api/mcp', rpc('tools/list'), body.token), d)).status, 503);
  });
});

function res403(r) { return r.status; }

describe('system and snippet check', () => {
  test('exports the typed system to the CLI with a token', async () => {
    const d = deps();
    const { body } = await mint(d);
    const res = await handleSystem(new Request('http://api.test/api/context/system', { headers: { authorization: `Bearer ${body.token}` } }), d);
    const j = await res.json();
    assert.equal(j.site, 'stripe.com');
    assert.equal(j.system.kind, 'designlang.check-system');
    assert.equal(j.system.colors.find((c) => c.role === 'primary').cssVar, '--color-primary');
    assert.equal((await handleSystem(new Request('http://api.test/api/context/system'), d)).status, 401);
  });

  test('checks a pasted snippet for the signed-in owner', async () => {
    const d = deps();
    const res = await handleCheck(post('/api/check', { project: PROJECT, code: '.a{color:#6a5cf5}', path: 'a.css', fix: true }), d);
    const j = await res.json();
    assert.equal(res.status, 200);
    assert.equal(j.violations[0].rule, 'color/near-miss');
    assert.equal(j.fixedCode, '.a{color:var(--color-primary)}');
  });

  test('is capped at 100 KB, needs sign-in, and Free gets a daily allowance', async () => {
    assert.equal((await handleCheck(post('/c', { project: PROJECT, code: 'x'.repeat(100 * 1024 + 1) }), deps())).status, 413);
    assert.equal((await handleCheck(post('/c', { project: PROJECT, code: 'a' }), deps({ getUser: async () => null }))).status, 401);
    const d = deps({ store: fakeStore({ follow: false }) });
    const run = () => handleCheck(post('/c', { project: PROJECT, code: '.a{}' }), d);
    assert.equal((await run()).status, 200);
    assert.equal((await run()).status, 200);
    assert.equal((await run()).status, 429);
  });
});

describe('a real MCP client over HTTP', () => {
  let http;
  let url;
  let token;
  const d = deps({ store: fakeStore({ monthly: 100 }) });

  before(async () => {
    token = (await mint(d)).body.token;
    http = createServer(async (req, res) => {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const request = new Request(`http://localhost${req.url}`, {
        method: req.method,
        headers: req.headers,
        body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
      });
      const out = await handleMcp(request, d);
      res.writeHead(out.status, Object.fromEntries(out.headers));
      res.end(Buffer.from(await out.arrayBuffer()));
    });
    await new Promise((r) => http.listen(0, '127.0.0.1', r));
    url = new URL(`http://127.0.0.1:${http.address().port}/api/mcp`);
  });
  after(() => http.close());

  test('the stock SDK client connects, lists tools and calls check_code', async () => {
    const client = new Client({ name: 'test', version: '0' });
    const transport = new StreamableHTTPClientTransport(url, { requestInit: { headers: { authorization: `Bearer ${token}` } } });
    await client.connect(transport);
    try {
      assert.equal(client.getServerVersion().name, 'designlang-brand-context');
      const { tools } = await client.listTools();
      assert.ok(tools.some((t) => t.name === 'check_code'));
      const out = await client.callTool({ name: 'check_code', arguments: { code: '.a{color:#6a5cf5}', path: 'a.css' } });
      assert.equal(JSON.parse(out.content[0].text).summary.warnings, 1);
      const { resources } = await client.listResources();
      assert.ok(resources.some((r) => r.uri === 'designlang://brand-rules'));
    } finally {
      await client.close();
    }
  });
});
