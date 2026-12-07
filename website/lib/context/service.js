// Request handling for the Brand Context Server. Pure over injected deps
// (store, limiter, getUser, clock) so it is testable without Next, Supabase
// or the disk. The route files only wire real deps in.

import { buildHostedServer, billableCount } from '../../../src/mcp/hosted.js';
import { bearerToken, hashToken, generateToken } from './token.js';

export const LIMITS = {
  bodyBytes: 256 * 1024,
  perKeyPerMinute: 60,
  perIpPerMinute: 300,
  badAuthPerIpPerMinute: 20,
  cacheMs: 60_000,
  cacheEntries: 200,
};

const JSON_HEADERS = { 'content-type': 'application/json', 'cache-control': 'no-store' };

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
}

function rpcError(status, code, message, extra = {}) {
  return json({ jsonrpc: '2.0', id: null, error: { code, message } }, status, extra);
}

export function clientIp(request) {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

async function readBody(request, maxBytes) {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) return { tooLarge: true };
  const text = await request.text();
  if (Buffer.byteLength(text) > maxBytes) return { tooLarge: true };
  return { text };
}

// Parsed servers per project+snapshot for a minute: one Postgres read and a
// disk read are amortised over a session's calls.
export function createServerCache({ now = () => Date.now() } = {}) {
  const map = new Map();
  return {
    get(key) {
      const e = map.get(key);
      if (!e) return null;
      if (e.expires <= now()) { map.delete(key); return null; }
      return e.value;
    },
    set(key, value) {
      if (map.size >= LIMITS.cacheEntries) map.delete(map.keys().next().value);
      map.set(key, { value, expires: now() + LIMITS.cacheMs });
    },
    clear: () => map.clear(),
  };
}

async function serverFor(deps, auth) {
  const follow = auth.follow_latest;
  const cacheKey = `${auth.project_id}:${follow ? 'latest' : auth.snapshot_id}`;
  const hit = deps.cache.get(cacheKey);
  if (hit) return hit;
  // A project that is its workspace's Brand Guard brand serves the brand rules
  // (lib/guard/mcp.js), a superset of the plain project server.
  if (deps.guard) {
    const guarded = await deps.guard.serverForProject(auth.project_id).catch((err) => {
      console.error('[context] brand guard lookup failed', err?.message);
      return null;
    });
    if (guarded) { deps.cache.set(cacheKey, guarded); return guarded; }
  }
  const snap = await deps.store.loadSnapshot({ projectId: auth.project_id, snapshotId: auth.snapshot_id, followLatest: follow });
  if (!snap) return null;
  const bundle = await deps.store.loadBundle(snap.id).catch(() => null);
  const server = buildHostedServer({
    snapshot: snap.data,
    bundle,
    info: { serving: follow ? 'latest' : 'pinned', snapshotId: snap.id },
  });
  deps.cache.set(cacheKey, server);
  return server;
}

// Shared by the MCP, system and integration endpoints (build: false skips loading the project's server): bearer token -> rate limits -> key
// lookup (spending `units` calls) -> the project's server.
export async function authenticate(request, deps, units, { build = true } = {}) {
  const ip = clientIp(request);
  const token = bearerToken(request);
  const unauthorized = () => rpcError(401, -32001, 'Missing or invalid token.', { 'www-authenticate': 'Bearer realm="designlang"' });

  if (deps.limiter.peek(`bad:${ip}`, LIMITS.badAuthPerIpPerMinute).allowed === false) {
    return { response: rpcError(429, -32029, 'Too many failed attempts. Try again later.', { 'retry-after': '60' }) };
  }
  const perIp = deps.limiter.take(`ip:${ip}`, LIMITS.perIpPerMinute, 60_000);
  if (!perIp.allowed) return { response: rpcError(429, -32029, 'Too many requests.', { 'retry-after': String(perIp.retryAfter) }) };

  if (!token) {
    deps.limiter.take(`bad:${ip}`, LIMITS.badAuthPerIpPerMinute, 60_000);
    return { response: unauthorized() };
  }
  const hash = hashToken(token);
  const perKey = deps.limiter.take(`key:${hash}`, LIMITS.perKeyPerMinute, 60_000);
  if (!perKey.allowed) {
    return { response: rpcError(429, -32029, 'Rate limit: 60 requests a minute per token.', { 'retry-after': String(perKey.retryAfter) }) };
  }

  let auth;
  try {
    auth = await deps.store.useKey(hash, units);
  } catch (err) {
    console.error('[context] key lookup failed', err?.message);
    return { response: rpcError(503, -32002, 'Brand Context is unavailable right now. Try again soon.') };
  }
  if (!auth?.ok) {
    if (auth?.reason === 'quota') {
      return { response: rpcError(429, -32029, `Monthly call allowance used (${auth.used} of ${auth.limit}). It resets on the 1st (UTC), or upgrade for more.`, { 'retry-after': '3600' }) };
    }
    deps.limiter.take(`bad:${ip}`, LIMITS.badAuthPerIpPerMinute, 60_000);
    return { response: unauthorized() };
  }
  if (!build) return { auth };
  const server = await serverFor(deps, auth);
  if (!server) {
    return { response: rpcError(404, -32004, 'The snapshot this token serves is no longer available. Create a new token and pick another snapshot.') };
  }
  return { auth, server };
}

// POST /api/mcp
export async function handleMcp(request, deps) {
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { allow: 'POST', 'cache-control': 'no-store' } });
  }
  const body = await readBody(request, LIMITS.bodyBytes);
  if (body.tooLarge) return rpcError(413, -32600, 'Request body is larger than 256 KB.');
  let message;
  try { message = JSON.parse(body.text); } catch { return rpcError(400, -32700, 'Parse error'); }

  const { response, server } = await authenticate(request, deps, billableCount(message));
  if (response) return response;

  const out = await server.handle(message);
  if (out === null) return new Response(null, { status: 202, headers: { 'cache-control': 'no-store' } });
  return json(out);
}

// GET /api/context/system: the typed system for `designlang check --context`.
export async function handleSystem(request, deps) {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { allow: 'GET' } });
  const { response, server } = await authenticate(request, deps, 1);
  if (response) return response;
  return json({ system: server.exportSystem(), site: server.brand.host, capturedAt: server.brand.capturedAt });
}

// ── user-facing endpoints (Supabase session) ─────────────────

function userError(status, code, error) {
  return json({ error, code }, status);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SQL_ERRORS = {
  project_not_found: [404, 'Project not found.'],
  forbidden: [403, 'Only admins and owners of the workspace can create or revoke tokens.'],
  key_limit: [409, 'This project is at its token limit. Revoke one to create another.'],
  pin_required: [402, 'Free plans serve a pinned snapshot. Pick a snapshot, or upgrade to follow the latest.'],
  snapshot_not_found: [404, 'That snapshot is not in this project.'],
};

function sqlError(err) {
  const known = SQL_ERRORS[String(err?.message || '').trim()];
  return known ? userError(known[0], err.message.trim(), known[1]) : null;
}

async function signedIn(request, deps) {
  const user = await deps.getUser(request);
  if (!user) return { response: userError(401, 'sign_in', 'Sign in to manage tokens.') };
  return { user };
}

async function jsonBody(request) {
  try { return { body: await request.json() }; } catch { return { response: userError(400, 'bad_json', 'Invalid JSON body.') }; }
}

// GET /api/context/keys?project=<id>
export async function handleListKeys(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const project = new URL(request.url).searchParams.get('project') || '';
  if (!UUID.test(project)) return userError(400, 'bad_project', 'A project id is required.');
  try {
    const [keys, usage, serving] = await Promise.all([
      deps.store.listKeys(s.user.id, project),
      deps.store.usageFor(s.user.id, project),
      deps.store.latestSnapshotMeta(s.user.id, project),
    ]);
    return json({ keys, usage, latest: serving });
  } catch (err) {
    return sqlError(err) || userError(503, 'unavailable', 'Could not load tokens. Try again in a minute.');
  }
}

// POST /api/context/keys  { project, label, snapshot? }  -> { token } once
export async function handleCreateKey(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const b = await jsonBody(request);
  if (b.response) return b.response;
  const { project, snapshot } = b.body || {};
  const label = String(b.body?.label ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 60) || 'My agent';
  if (!UUID.test(String(project))) return userError(400, 'bad_project', 'A project id is required.');
  if (snapshot != null && !UUID.test(String(snapshot))) return userError(400, 'bad_snapshot', 'Invalid snapshot id.');

  const rate = deps.limiter.take(`mint:${s.user.id}`, 20, 3600_000);
  if (!rate.allowed) return userError(429, 'rate_limited', 'Too many tokens created. Try again later.');

  const { token, hash, prefix } = generateToken();
  try {
    const id = await deps.store.createKey({ userId: s.user.id, projectId: project, label, hash, prefix, snapshotId: snapshot ?? null });
    return json({ id, token, prefix, label }, 201);
  } catch (err) {
    return sqlError(err) || userError(503, 'unavailable', 'Could not create the token. Try again in a minute.');
  }
}

// POST /api/context/keys/revoke  { id }
export async function handleRevokeKey(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const b = await jsonBody(request);
  if (b.response) return b.response;
  if (!UUID.test(String(b.body?.id))) return userError(400, 'bad_id', 'A token id is required.');
  try {
    const done = await deps.store.revokeKey(s.user.id, b.body.id);
    return done ? json({ revoked: true }) : userError(404, 'not_found', 'Token not found or already revoked.');
  } catch {
    return userError(503, 'unavailable', 'Could not revoke the token. Try again in a minute.');
  }
}

// POST /api/check  { project, code, path?, language?, fix? }
export async function handleCheck(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const b = await jsonBody(request);
  if (b.response) return b.response;
  const { project, code } = b.body || {};
  if (!UUID.test(String(project))) return userError(400, 'bad_project', 'A project id is required.');
  if (typeof code !== 'string' || !code.length) return userError(400, 'bad_code', 'Paste some code to check.');
  if (Buffer.byteLength(code) > 100 * 1024) return userError(413, 'too_large', 'Snippets are limited to 100 KB.');

  let usage;
  try { usage = await deps.store.usageFor(s.user.id, project); } catch (err) {
    return sqlError(err) || userError(503, 'unavailable', 'Could not check your plan. Try again in a minute.');
  }
  const daily = usage.daily_checks;
  const rate = daily == null
    ? deps.limiter.take(`chk-min:${s.user.id}`, 60, 60_000)
    : deps.limiter.take(`chk-day:${s.user.id}`, daily, 86_400_000);
  if (!rate.allowed) {
    return json({ error: daily == null ? 'Too many checks a minute.' : `Free plans get ${daily} checks a day. Upgrade for unlimited.`, code: 'quota' }, 429, { 'retry-after': String(rate.retryAfter) });
  }

  const auth = { project_id: project, snapshot_id: null, follow_latest: true };
  const server = await serverFor(deps, auth);
  if (!server) return userError(404, 'no_snapshot', 'This project has no snapshot yet. Save one first.');

  const result = await server.tools.call('check_code', {
    code, path: typeof b.body.path === 'string' ? b.body.path : '', language: b.body.language, fix: b.body.fix === true,
  });
  return json({ ...JSON.parse(result.content[0].text), site: server.brand.host, capturedAt: server.brand.capturedAt });
}
