// The extension API's request handling, against fakes.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createLimiter } from './context/limiter.js';
import {
  KEY_RE, bearerKey, generateKey, handleCreateKey, handleMe, handleRevokeKey, handleSave, hashKey,
} from './extension/service.js';

const { key: KEY, hash: HASH } = generateKey();

function req(path, { key = KEY, method = 'POST', body, headers = {} } = {}) {
  return new Request(`https://api.test${path}`, {
    method,
    headers: { ...(key ? { authorization: `Bearer ${key}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function makeDeps(over = {}) {
  const log = { created: [], deleted: [], released: [], saved: [], extracted: [] };
  const deps = {
    log,
    limiter: createLimiter(),
    getUser: async () => ({ id: 'u1' }),
    assertPublicUrl: async (u) => {
      try { const x = new URL(u); return x.hostname === 'localhost' ? { ok: false, reason: 'private' } : { ok: true, url: x.toString() }; } catch { return { ok: false, reason: 'bad' }; }
    },
    store: {
      useKey: async (h) => (h === HASH ? { ok: true, user_id: 'u1', key_id: 'k1' } : { ok: false, reason: 'invalid' }),
      limits: async () => ({ plan: 'free', projects: 0, max_projects: 1 }),
      findProjectForHost: async () => null,
      createProject: async (u, p) => { log.created.push(p); return { id: 'p1' }; },
      deleteProject: async (u, id) => { log.deleted.push(id); },
      createKey: async () => 'k2',
      revokeKey: async () => true,
      listKeys: async () => [],
    },
    claim: async () => ({ ok: true, runId: 7, used: 1, limit: 3 }),
    release: async (c) => { log.released.push(c.runId); },
    extract: async (u) => { log.extracted.push(u); return { meta: { url: u } }; },
    saveDesign: async ({ project }) => { log.saved.push(project.id); return { snapshot: { id: 's1' }, duplicate: false }; },
    ...over,
  };
  return deps;
}

const body = async (res) => res.json();

test('generated keys match the pattern and hash stably', () => {
  assert.match(KEY, KEY_RE);
  assert.equal(hashKey(KEY), HASH);
  assert.equal(bearerKey(req('/x')), KEY);
  assert.equal(bearerKey(req('/x', { key: 'dlk_' + 'a'.repeat(43) })), null);
  assert.equal(bearerKey(req('/x', { key: null })), null);
});

test('me: valid key returns the plan; a bad key is 401', async () => {
  const ok = await handleMe(req('/api/extension/me', { method: 'GET' }), makeDeps());
  assert.equal(ok.status, 200);
  assert.equal((await body(ok)).plan, 'free');
  const bad = await handleMe(req('/api/extension/me', { method: 'GET', key: generateKey().key }), makeDeps());
  assert.equal(bad.status, 401);
  assert.equal((await body(bad)).code, 'invalid_key');
});

test('repeated bad keys from one address are throttled', async () => {
  const deps = makeDeps();
  let last;
  for (let i = 0; i < 25; i++) last = await handleMe(req('/api/extension/me', { method: 'GET', key: generateKey().key, headers: { 'x-forwarded-for': '9.9.9.9' } }), deps);
  assert.equal(last.status, 429);
});

test('save: creates a project named after the site, spends a credit, saves a snapshot', async () => {
  const deps = makeDeps();
  const res = await handleSave(req('/api/extension/save', { body: { url: 'https://www.example.com/pricing' } }), deps);
  assert.equal(res.status, 201);
  const b = await body(res);
  assert.equal(b.project.id, 'p1');
  assert.equal(b.created, true);
  assert.equal(b.used, 1);
  assert.deepEqual(deps.log.created, [{ name: 'example.com', root_url: 'https://www.example.com/' }]);
  assert.deepEqual(deps.log.extracted, ['https://www.example.com/pricing']);
  assert.deepEqual(deps.log.released, []);
});

test('save: reuses the project that already covers the site', async () => {
  const deps = makeDeps();
  deps.store.findProjectForHost = async () => ({ id: 'p9', name: 'Acme', root_url: 'https://example.com/' });
  const res = await handleSave(req('/api/extension/save', { body: { url: 'https://example.com/a' } }), deps);
  const b = await body(res);
  assert.equal(b.project.id, 'p9');
  assert.equal(b.created, false);
  assert.equal(deps.log.created.length, 0);
});

test('save: an unchanged read is returned as a duplicate and not billed', async () => {
  const deps = makeDeps({ saveDesign: async () => ({ snapshot: { id: 's0' }, duplicate: true }) });
  deps.store.findProjectForHost = async () => ({ id: 'p9', name: 'Acme', root_url: 'https://example.com/' });
  const res = await handleSave(req('/api/extension/save', { body: { url: 'https://example.com/' } }), deps);
  assert.equal(res.status, 200);
  const b = await body(res);
  assert.equal(b.duplicate, true);
  assert.equal(b.used, 0);
  assert.deepEqual(deps.log.released, [7]);
});

test('save: out of credits removes the project it just made and reads nothing', async () => {
  const deps = makeDeps({ claim: async () => ({ ok: false, status: 402, code: 'subscribe', error: 'Used.' }) });
  const res = await handleSave(req('/api/extension/save', { body: { url: 'https://example.com/' } }), deps);
  assert.equal(res.status, 402);
  assert.equal((await body(res)).code, 'subscribe');
  assert.deepEqual(deps.log.deleted, ['p1']);
  assert.equal(deps.log.extracted.length, 0);
});

test('save: a failed read hands the credit back and removes the new project', async () => {
  const deps = makeDeps({ extract: async () => { throw new Error('boom'); } });
  const res = await handleSave(req('/api/extension/save', { body: { url: 'https://example.com/' } }), deps);
  assert.equal(res.status, 502);
  assert.deepEqual(deps.log.released, [7]);
  assert.deepEqual(deps.log.deleted, ['p1']);
});

test('save: a failed read keeps an existing project', async () => {
  const deps = makeDeps({ extract: async () => { throw new Error('boom'); } });
  deps.store.findProjectForHost = async () => ({ id: 'p9', name: 'Acme', root_url: 'https://example.com/' });
  await handleSave(req('/api/extension/save', { body: { url: 'https://example.com/' } }), deps);
  assert.deepEqual(deps.log.deleted, []);
});

test('save: a refused snapshot save releases the credit', async () => {
  const refusal = Response.json({ code: 'project_full' }, { status: 409 });
  const deps = makeDeps({ saveDesign: async () => ({ response: refusal }) });
  const res = await handleSave(req('/api/extension/save', { body: { url: 'https://example.com/' } }), deps);
  assert.equal(res.status, 409);
  assert.deepEqual(deps.log.released, [7]);
});

test('save: private addresses are refused before anything is created or billed', async () => {
  const deps = makeDeps();
  const res = await handleSave(req('/api/extension/save', { body: { url: 'http://localhost/' } }), deps);
  assert.equal(res.status, 400);
  assert.equal(deps.log.created.length, 0);
});

test('save: a project-limit refusal passes through before any credit is claimed', async () => {
  let claimed = false;
  const deps = makeDeps({ claim: async () => { claimed = true; return { ok: true, runId: 1 }; } });
  deps.store.createProject = async () => ({ response: Response.json({ code: 'project_limit' }, { status: 402 }) });
  const res = await handleSave(req('/api/extension/save', { body: { url: 'https://example.com/' } }), deps);
  assert.equal(res.status, 402);
  assert.equal(claimed, false);
});

test('save: no key, bad json and rate limit', async () => {
  assert.equal((await handleSave(req('/api/extension/save', { key: null, body: { url: 'https://example.com/' } }), makeDeps())).status, 401);
  const bad = new Request('https://api.test/x', { method: 'POST', headers: { authorization: `Bearer ${KEY}` }, body: '{' });
  assert.equal((await handleSave(bad, makeDeps())).status, 400);
  const deps = makeDeps();
  let last;
  for (let i = 0; i < 6; i++) last = await handleSave(req('/api/extension/save', { body: { url: 'https://example.com/' } }), deps);
  assert.equal(last.status, 429);
});

test('keys: need a signed-in user, return the token once, and revoke by id', async () => {
  const anon = makeDeps({ getUser: async () => null });
  assert.equal((await handleCreateKey(req('/api/extension/keys', { key: null, body: {} }), anon)).status, 401);

  const deps = makeDeps();
  const made = await handleCreateKey(req('/api/extension/keys', { key: null, body: { label: 'My <b>laptop</b>' } }), deps);
  assert.equal(made.status, 201);
  const b = await body(made);
  assert.match(b.token, KEY_RE);
  assert.equal(b.label, 'My blaptopb');

  const full = makeDeps();
  full.store.createKey = async () => { throw new Error('key_limit'); };
  assert.equal((await handleCreateKey(req('/api/extension/keys', { key: null, body: {} }), full)).status, 409);

  assert.equal((await handleRevokeKey(req('/api/extension/keys/revoke', { key: null, body: { id: 'nope' } }), deps)).status, 400);
  assert.equal((await handleRevokeKey(req('/api/extension/keys/revoke', { key: null, body: { id: '11111111-1111-1111-1111-111111111111' } }), deps)).status, 200);
});
