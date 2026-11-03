// Request handling for the Chrome extension's API. Pure over injected deps
// (store, claim, extract, limiter, clock) so it is testable without Next,
// Supabase or a browser. The route files only wire real deps in (deps.js).
//
//   extension -> (dlx_ key)       GET  /api/extension/me     plan and project count
//                                 POST /api/extension/save   read the page, spend a credit, save a project
//   site      -> (Supabase user)  GET/POST /api/extension/keys, POST /api/extension/keys/revoke

import { createHash, randomBytes } from 'node:crypto';

export const KEY_RE = /^dlx_[A-Za-z0-9_-]{43}$/;
export const LIMITS = { savesPerMinute: 4, badAuthPerIpPerMinute: 20, mintsPerHour: 10, runTimeoutMs: 120_000 };

const HEADERS = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });
}
function fail(status, code, error, extra) {
  return json({ error, code }, status, extra);
}

export function generateKey() {
  const key = `dlx_${randomBytes(32).toString('base64url')}`;
  return { key, hash: hashKey(key), prefix: key.slice(0, 8) };
}
export function hashKey(key) {
  return createHash('sha256').update(String(key)).digest('hex');
}
export function bearerKey(request) {
  const m = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') || '');
  return m && KEY_RE.test(m[1]) ? m[1] : null;
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function clientIp(request) {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

// The owner of a key, or a Response to send back.
async function authenticate(request, deps) {
  const ip = clientIp(request);
  if (deps.limiter.peek(`xbad:${ip}`, LIMITS.badAuthPerIpPerMinute).allowed === false) {
    return { response: fail(429, 'rate_limited', 'Too many failed attempts. Try again later.', { 'retry-after': '60' }) };
  }
  const key = bearerKey(request);
  const reject = () => {
    deps.limiter.take(`xbad:${ip}`, LIMITS.badAuthPerIpPerMinute, 60_000);
    return { response: fail(401, 'invalid_key', 'This key is not valid. Make a new one on designlang.app/extension.') };
  };
  if (!key) return reject();
  let auth;
  try {
    auth = await deps.store.useKey(hashKey(key));
  } catch (err) {
    console.error('[extension] key lookup failed', err?.message);
    return { response: fail(503, 'accounts_unavailable', 'designlang is unavailable right now. Try again soon.') };
  }
  if (!auth?.ok) return reject();
  return { userId: auth.user_id, keyId: auth.key_id, hash: hashKey(key) };
}

// GET /api/extension/me
export async function handleMe(request, deps) {
  const a = await authenticate(request, deps);
  if (a.response) return a.response;
  try {
    const limits = await deps.store.limits(a.userId);
    return json({ ok: true, plan: limits?.plan || 'free', projects: limits?.projects ?? 0, max_projects: limits?.max_projects ?? null });
  } catch {
    return fail(503, 'accounts_unavailable', 'designlang is unavailable right now. Try again soon.');
  }
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('The read took too long.')), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

const inFlight = new Set();

// POST /api/extension/save  { url }
//   -> 201/200 { project: { id, name, root_url }, created, duplicate, snapshot, used, limit }
// Order matters: everything that can be refused for free (bad URL, project
// limit) happens before a credit is claimed, and a claim is handed back if
// nothing was saved.
export async function handleSave(request, deps) {
  const a = await authenticate(request, deps);
  if (a.response) return a.response;

  const rate = deps.limiter.take(`xsave:${a.userId}`, LIMITS.savesPerMinute, 60_000);
  if (!rate.allowed) return fail(429, 'rate_limited', 'Slow down a little. Try again in a minute.', { 'retry-after': String(rate.retryAfter) });
  if (inFlight.has(a.userId)) return fail(409, 'busy', 'A save is already running. Wait for it to finish.');

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }

  const check = await deps.assertPublicUrl(body?.url);
  if (!check.ok) return fail(check.status || 400, 'bad_url', check.reason || 'That URL cannot be read.');
  const url = check.url;
  const host = hostOf(url);

  inFlight.add(a.userId);
  try {
    // 1. The project: an existing one for this site, or a new one named after it.
    let project = await deps.store.findProjectForHost(a.userId, host);
    let created = false;
    if (!project) {
      const made = await deps.store.createProject(a.userId, { name: host, root_url: new URL(url).origin + '/' });
      if (made.response) return made.response;
      project = { id: made.id, name: host, root_url: new URL(url).origin + '/' };
      created = true;
    }
    const undo = async () => { if (created) await deps.store.deleteProject(a.userId, project.id).catch(() => {}); };

    // 2. The credit.
    const claim = await deps.claim(a.userId, url);
    if (!claim.ok) {
      await undo();
      return fail(claim.status, claim.code, claim.error);
    }

    // 3. The real read, and the snapshot.
    try {
      const design = await withTimeout(deps.extract(url), deps.runTimeoutMs ?? LIMITS.runTimeoutMs);
      const saved = await deps.saveDesign({ userId: a.userId, project, url, design, runId: claim.runId });
      if (saved.response) {
        await deps.release(claim);
        await undo();
        return saved.response;
      }
      if (saved.duplicate) await deps.release(claim); // an unchanged read is not billed
      return json({
        project, created, duplicate: !!saved.duplicate, snapshot: saved.snapshot,
        used: saved.duplicate ? Math.max(0, (claim.used ?? 1) - 1) : claim.used ?? null,
        limit: claim.limit ?? null,
      }, saved.duplicate ? 200 : 201);
    } catch (err) {
      console.error('[extension] save failed', { url, message: err?.message });
      await deps.release(claim);
      await undo();
      return fail(502, 'read_failed', 'Could not read that site. Your credit was not used.');
    }
  } finally {
    inFlight.delete(a.userId);
  }
}

// ---- keys, managed from the site by a signed-in user --------------------

async function signedIn(request, deps) {
  const user = await deps.getUser(request);
  if (!user) return { response: fail(401, 'sign_in', 'Sign in to manage extension keys.') };
  return { user };
}

const SQL_ERRORS = { key_limit: [409, 'You have 5 active keys. Remove one to make another.'] };
function sqlError(err) {
  const known = SQL_ERRORS[String(err?.message || '').trim()];
  return known ? fail(known[0], String(err.message).trim(), known[1]) : null;
}

// GET /api/extension/keys
export async function handleListKeys(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  try {
    return json({ keys: await deps.store.listKeys(s.user.id) });
  } catch {
    return fail(503, 'unavailable', 'Could not load your keys. Try again in a minute.');
  }
}

// POST /api/extension/keys  { label? }  -> { token } once
export async function handleCreateKey(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  let body = {};
  try { body = await request.json(); } catch { /* no body is fine */ }
  const label = String(body?.label ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 60) || 'Chrome';
  const rate = deps.limiter.take(`xmint:${s.user.id}`, LIMITS.mintsPerHour, 3600_000);
  if (!rate.allowed) return fail(429, 'rate_limited', 'Too many keys created. Try again later.');
  const { key, hash, prefix } = generateKey();
  try {
    const id = await deps.store.createKey({ userId: s.user.id, label, hash, prefix });
    return json({ id, token: key, prefix, label }, 201);
  } catch (err) {
    return sqlError(err) || fail(503, 'unavailable', 'Could not create the key. Try again in a minute.');
  }
}

// POST /api/extension/keys/revoke  { id }
export async function handleRevokeKey(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_json', 'Invalid JSON body.'); }
  if (!UUID.test(String(body?.id))) return fail(400, 'bad_id', 'A key id is required.');
  try {
    const done = await deps.store.revokeKey(s.user.id, body.id);
    return done ? json({ revoked: true }) : fail(404, 'not_found', 'Key not found or already removed.');
  } catch {
    return fail(503, 'unavailable', 'Could not remove the key. Try again in a minute.');
  }
}
