// Server-side logic behind the agency routes: plan gate, brand, reports and
// their links, project credentials, API keys and bulk batches. Routes stay
// thin and call into here. Everything runs as the service role, so every query
// here filters by the caller's user id.

import { adminClient, accountsConfigured, interpretClaim } from '../account.js';
import { assertPublicUrl } from '../net-guard.js';
import { fail, requireUser, dbFailure } from '../vault/core.js';
import { projectAccess } from '../workspace/access.js';
import { isUuid } from '../vault/files.js';
import { normalizeFeatures, gate } from './features.js';
import { normalizeBrand, DEFAULT_BRAND } from './brand.js';
import { buildAuditReport } from './report.js';
import { generateApiKey, generateReportToken, keyFromHeaders, sha256Hex } from './secrets.js';
import { apiLimiter } from './ratelimit.js';
import { hashPassword, passwordProblem, expiryFromDays } from './password.js';
import { encryptSecret, decryptSecret, agencySecretProblem } from './crypto.js';
import { parseAuthInput, authAad, hostOf, describeAuth } from './auth.js';
import { MAX_BULK_URLS } from './csv.js';

export function refuse(g) {
  return Response.json({ error: g.error, code: g.code, feature: g.feature }, { status: g.status });
}

export async function featuresFor(db, userId) {
  const { data, error } = await db.rpc('agency_features', { p_user: userId });
  if (error) {
    console.error('[agency] agency_features failed', error.message);
    return null;
  }
  return normalizeFeatures(data);
}

// { user, db, features } for a signed-in caller whose plan has `feature`
// (or any signed-in caller when feature is null), else a Response.
export async function requireAgency(request, feature = null) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const features = await featuresFor(auth.db, auth.user.id);
  if (!features) return fail(503, 'accounts_unavailable', 'Could not check your plan. Try again in a minute.');
  if (feature) {
    const g = gate(features, feature);
    if (g) return refuse(g);
  }
  return { ...auth, features };
}

export async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

// ── Brand ──────────────────────────────────────────────────────────────

export async function getBrand(db, user) {
  const { data } = await db.from('agency_brands').select('name, logo, primary_color, accent_color, footer, show_credit').eq('user_id', user.id).maybeSingle();
  return data || null;
}

export async function saveBrand(db, user, input) {
  const v = normalizeBrand(input);
  if (!v.ok) return { response: fail(400, 'bad_brand', v.error) };
  const { error } = await db.from('agency_brands').upsert({ user_id: user.id, ...v.value, updated_at: new Date().toISOString() });
  if (error) return { response: dbFailure(error, 'save brand') };
  return { brand: v.value };
}

// ── Reports ────────────────────────────────────────────────────────────

const REPORT_COLUMNS = 'id, project_id, title, client_name, created_at';

export async function createReport(db, user, body) {
  const brand = await getBrand(db, user);
  if (!brand) return { response: fail(409, 'brand_required', 'Set your agency name and colours first.') };
  // Any member may report on a project they can read; the report is theirs.
  const access = await projectAccess(db, user, body?.project_id);
  if (access instanceof Response) return { response: access };
  const { project } = access;

  const { data: snaps, error } = await db.from('snapshots').select('url, created_at, data')
    .eq('project_id', project.id).order('created_at', { ascending: false }).limit(300);
  if (error) return { response: dbFailure(error, 'report snapshots') };
  let report;
  try { report = buildAuditReport({ project, snapshots: snaps }); } catch (e) {
    return { response: fail(422, 'no_snapshots', e.message) };
  }
  const title = String(body?.title || '').trim().slice(0, 120) || `Design audit for ${report.project.host}`;
  const client = String(body?.client_name || '').trim().slice(0, 80) || null;
  const { data, error: insErr } = await db.from('reports').insert({
    user_id: user.id, project_id: project.id, title, client_name: client, brand: { ...DEFAULT_BRAND, ...brand }, data: report,
  }).select(REPORT_COLUMNS).single();
  if (insErr) return { response: dbFailure(insErr, 'insert report') };
  return { report: data };
}

export async function listReports(db, user) {
  const { data, error } = await db.from('reports').select(`${REPORT_COLUMNS}, projects(name, root_url)`)
    .eq('user_id', user.id).order('created_at', { ascending: false }).limit(100);
  if (error) return { response: dbFailure(error, 'list reports') };
  return { reports: data };
}

export async function ownedReport(db, user, id, columns = `${REPORT_COLUMNS}, brand, data`) {
  if (!isUuid(id)) return null;
  const { data } = await db.from('reports').select(columns).eq('id', id).eq('user_id', user.id).maybeSingle();
  return data || null;
}

// ── Report links ───────────────────────────────────────────────────────

export async function createLink(db, user, report, body) {
  const pw = body?.password;
  const problem = passwordProblem(pw);
  if (problem) return { response: fail(400, 'bad_password', problem) };
  const expires = expiryFromDays(body?.expires_in_days ?? 14);
  if (!expires) return { response: fail(400, 'bad_expiry', 'Pick an expiry between 1 and 90 days.') };
  const { token, hash } = generateReportToken();
  const { data, error } = await db.from('report_links').insert({
    report_id: report.id, user_id: user.id, token_hash: hash, password_hash: await hashPassword(pw),
    expires_at: expires.toISOString(), label: String(body?.label || '').trim().slice(0, 60) || null,
  }).select('id, expires_at, label, created_at').single();
  if (error) return { response: dbFailure(error, 'create link') };
  return { link: data, token };
}

export async function listLinks(db, user, reportId) {
  const { data, error } = await db.from('report_links')
    .select('id, label, expires_at, revoked_at, view_count, last_viewed_at, locked_until, created_at')
    .eq('report_id', reportId).eq('user_id', user.id).order('created_at', { ascending: false });
  if (error) return { response: dbFailure(error, 'list links') };
  return { links: data };
}

export async function revokeLink(db, user, id) {
  if (!isUuid(id)) return false;
  const { data } = await db.from('report_links').update({ revoked_at: new Date().toISOString() })
    .eq('id', id).eq('user_id', user.id).is('revoked_at', null).select('id');
  return !!data?.length;
}

// ── Project credentials (authenticated crawling) ───────────────────────

export async function saveProjectAuth(db, user, project, body) {
  const bad = agencySecretProblem();
  if (bad) {
    console.error('[agency]', bad);
    return { response: fail(503, 'not_configured', 'Stored credentials are not set up on this server.') };
  }
  const host = hostOf(project.root_url);
  if (!host) return { response: fail(400, 'bad_url', 'The project address is not valid.') };
  const check = await assertPublicUrl(project.root_url);
  if (!check.ok) return { response: fail(400, 'bad_url', check.reason || 'That address cannot be read.') };
  const parsed = parseAuthInput(body);
  if (!parsed.ok) return { response: fail(400, 'bad_auth', parsed.error) };
  const secret = encryptSecret(JSON.stringify(parsed.secret), authAad(project.id, host));
  const { error } = await db.from('project_auth').upsert({
    project_id: project.id, user_id: user.id, host, kind: parsed.kind, secret, updated_at: new Date().toISOString(),
  });
  if (error) return { response: dbFailure(error, 'save project auth') };
  return { auth: describeAuth({ kind: parsed.kind, host, updated_at: new Date().toISOString() }) };
}

// One credential per project (whoever stored it); the route checks the role.
export async function getProjectAuthSummary(db, user, projectId) {
  const { data } = await db.from('project_auth').select('kind, host, updated_at').eq('project_id', projectId).maybeSingle();
  return describeAuth(data);
}

// The decrypted record, for the code that runs a read. Returns null when there
// is none or it cannot be decrypted (a changed AGENCY_SECRET): the read then
// goes ahead without it and the page simply will not load.
export async function loadProjectAuth(db, projectId) {
  const { data } = await db.from('project_auth').select('project_id, host, kind, secret').eq('project_id', projectId).maybeSingle();
  if (!data) return null;
  try {
    return { host: data.host, kind: data.kind, secret: JSON.parse(decryptSecret(data.secret, authAad(data.project_id, data.host))) };
  } catch {
    console.error('[agency] a stored credential could not be decrypted for project', projectId);
    return null;
  }
}

// ── API keys ───────────────────────────────────────────────────────────

const KEY_REFUSALS = {
  plan_required: [403, 'plan_required', 'The API is on the Pro plan and above.'],
  key_limit: [409, 'key_limit', 'You have 10 live keys. Revoke one to make another.'],
};

export async function createKey(db, user, label) {
  const name = String(label || '').trim().slice(0, 60);
  if (!name) return { response: fail(400, 'bad_label', 'Give the key a name so you can tell it apart later.') };
  const { key, hash, prefix } = generateApiKey();
  const { data, error } = await db.rpc('create_api_key', { p_user: user.id, p_label: name, p_hash: hash, p_prefix: prefix });
  if (error) {
    const hit = KEY_REFUSALS[String(error.message || '').trim()];
    return { response: hit ? fail(...hit) : dbFailure(error, 'create_api_key') };
  }
  return { id: data, key, prefix, label: name };
}

export async function listKeys(db, user) {
  const { data, error } = await db.from('api_keys').select('id, label, key_prefix, created_at, last_used_at, revoked_at')
    .eq('user_id', user.id).order('created_at', { ascending: false });
  if (error) return { response: dbFailure(error, 'list keys') };
  return { keys: data };
}

// ── Bulk ───────────────────────────────────────────────────────────────

const BULK_REFUSALS = {
  plan_required: [403, 'plan_required', 'Bulk extraction is on the Agency plan.'],
  too_many: [400, 'too_many', `Queue between 1 and ${MAX_BULK_URLS} URLs at a time.`],
  queue_full: [409, 'queue_full', 'You already have a lot of URLs waiting. Let some finish first.'],
  project_not_found: [404, 'not_found', 'Project not found.'],
};

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const n = i++; out[n] = await fn(items[n], n); }
  }));
  return out;
}

// Credits left in the pool a run will be billed to: a team workspace's pooled
// month, or the user's own credits. Advisory only; claim_credits decides.
export async function creditsLeft(db, userId, workspaceId = null) {
  if (workspaceId) {
    const { data: ws } = await db.rpc('workspace_overview', { p_user: userId, p_ws: workspaceId });
    if (ws?.kind === 'team') {
      return Math.max(0, (Number(ws.limits?.credits) || 0) - (Number(ws.limits?.credits_used) || 0));
    }
  }
  const { data } = await db.from('credit_status').select('credits_limit, credits_used').eq('user_id', userId).maybeSingle();
  if (!data) return null;
  return Math.max(0, (Number(data.credits_limit) || 0) - (Number(data.credits_used) || 0));
}

// urls: already parsed strings. Every one goes through the SSRF guard.
export async function enqueueBulk(ctx, { urls, project_id = null, label = null }) {
  const { db, user, features } = ctx;
  if (!Array.isArray(urls) || !urls.length) return { response: fail(400, 'no_urls', 'Add at least one URL.') };
  if (urls.length > Math.min(MAX_BULK_URLS, features.bulk_max_urls || MAX_BULK_URLS)) {
    return { response: fail(400, 'too_many', `Queue ${MAX_BULK_URLS} URLs at most at a time.`) };
  }
  let project = null;
  if (project_id) {
    const access = await projectAccess(db, user, project_id, 'snapshot.save');
    if (access instanceof Response) return { response: access };
    project = access.project;
  }
  const checked = await mapLimit(urls, 8, (u) => assertPublicUrl(u));
  const good = [], rejected = [];
  checked.forEach((c, i) => {
    if (!c.ok) rejected.push({ url: String(urls[i]).slice(0, 200), error: c.reason || 'Cannot be read.' });
    else if (project && hostOf(c.url) !== hostOf(project.root_url)) rejected.push({ url: c.url, error: 'Not on the project\'s site.' });
    else good.push(c.url);
  });
  const unique = [...new Set(good)];
  if (!unique.length) return { response: Response.json({ error: 'None of those URLs can be read.', code: 'bad_urls', rejected }, { status: 400 }) };

  const left = await creditsLeft(db, user.id, project?.workspace_id || features.workspace_id || null);
  if (left != null && left < unique.length) {
    return {
      response: Response.json({
        error: `This needs ${unique.length} credits and you have ${left} left this month.`, code: 'quota', needed: unique.length, left,
      }, { status: 402 }),
    };
  }
  const { data, error } = await db.rpc('create_bulk_batch', {
    p_user: user.id, p_urls: unique, p_hosts: unique.map(hostOf), p_project: project?.id || null,
    p_label: label ? String(label).slice(0, 80) : null,
  });
  if (error) {
    const hit = BULK_REFUSALS[String(error.message || '').trim()];
    return { response: hit ? fail(...hit) : dbFailure(error, 'create_bulk_batch') };
  }
  return { batch_id: data, queued: unique.length, rejected };
}

export function summarizeJobs(jobs) {
  const n = { queued: 0, running: 0, done: 0, failed: 0, skipped: 0 };
  for (const j of jobs) n[j.status] = (n[j.status] || 0) + 1;
  const finished = n.done + n.failed + n.skipped;
  return { ...n, total: jobs.length, finished, active: n.queued + n.running > 0 };
}

const JOB_COLUMNS = 'id, batch_id, url, host, status, error, error_code, project_id, snapshot_id, created_at, started_at, finished_at';

export async function listBatches(db, user) {
  const { data: batches, error } = await db.from('bulk_batches').select('id, label, total, created_at')
    .eq('user_id', user.id).order('created_at', { ascending: false }).limit(20);
  if (error) return { response: dbFailure(error, 'list batches') };
  if (!batches.length) return { batches: [] };
  const { data: jobs, error: jerr } = await db.from('bulk_jobs').select('batch_id, status')
    .eq('user_id', user.id).in('batch_id', batches.map((b) => b.id));
  if (jerr) return { response: dbFailure(jerr, 'list batch jobs') };
  return {
    batches: batches.map((b) => ({ ...b, progress: summarizeJobs(jobs.filter((j) => j.batch_id === b.id)) })),
  };
}

export async function getBatch(db, user, id) {
  if (!isUuid(id)) return { response: fail(404, 'not_found', 'Batch not found.') };
  const { data: batch } = await db.from('bulk_batches').select('id, label, total, created_at').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!batch) return { response: fail(404, 'not_found', 'Batch not found.') };
  const { data: jobs, error } = await db.from('bulk_jobs').select(JOB_COLUMNS).eq('batch_id', id).eq('user_id', user.id).order('id');
  if (error) return { response: dbFailure(error, 'batch jobs') };
  return { batch, jobs, progress: summarizeJobs(jobs) };
}

export async function cancelBatch(db, user, id) {
  if (!isUuid(id)) return null;
  const { data: batch } = await db.from('bulk_batches').select('id').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!batch) return null;
  const { data, error } = await db.rpc('cancel_bulk_batch', { p_user: user.id, p_batch: id });
  if (error) { dbFailure(error, 'cancel batch'); return null; }
  return { skipped: data };
}

export async function revokeKey(db, user, id) {
  if (!isUuid(id)) return false;
  const { data, error } = await db.rpc('revoke_api_key', { p_user: user.id, p_key: id });
  if (error) { dbFailure(error, 'revoke key'); return false; }
  return data === true;
}

// ── The public REST API ────────────────────────────────────────────────

// { db, user: { id }, keyId, features } for a valid key on a plan with the API,
// within its rate limit, else a Response. Headers on every answer say where the
// caller stands.
export async function authenticateApi(request) {
  if (!accountsConfigured()) return fail(503, 'accounts_unavailable', 'The API is unavailable right now.');
  const key = keyFromHeaders(request.headers);
  if (!key) return fail(401, 'invalid_key', 'Send your key as Authorization: Bearer dla_...');
  const db = adminClient();
  const { data, error } = await db.rpc('use_api_key', { p_hash: sha256Hex(key) });
  if (error) { console.error('[agency] use_api_key failed', error.message); return fail(503, 'accounts_unavailable', 'Could not check your key. Try again.'); }
  if (!data?.ok) return fail(401, data?.reason === 'revoked' ? 'revoked_key' : 'invalid_key', data?.reason === 'revoked' ? 'That key was revoked.' : 'That key is not valid.');
  if (!data.api_access) return refuse({ status: 403, code: 'plan_required', error: 'The API is on the Pro plan and above.', feature: 'api_access' });
  const rl = apiLimiter(data.key_id, data.api_rate_per_min);
  if (!rl.allowed) {
    return Response.json({ error: 'Too many requests. Slow down.', code: 'rate_limited' }, {
      status: 429,
      headers: { 'retry-after': String(Math.ceil(rl.resetMs / 1000)), 'x-ratelimit-limit': String(rl.limit), 'x-ratelimit-remaining': '0' },
    });
  }
  return { db, user: { id: data.user_id }, keyId: data.key_id, rate: rl };
}

// One credit for a read run on behalf of a user the caller already
// authenticated (an API key or the bulk worker). { runId } or { response }.
// workspaceId bills that workspace (claim_credits checks the caller's role
// there); null bills the user's own account.
export async function claimCreditFor(db, userId, url, source, workspaceId = null) {
  const { data, error } = await db.rpc('claim_credits', {
    p_user: userId, p_tool: 'extract', p_url: String(url).slice(0, 2048), p_units: 1, p_source: source,
    p_workspace: workspaceId,
  });
  if (error) { console.error('[agency] claim_credits failed', error.message); return { response: fail(503, 'accounts_unavailable', 'Could not check your plan. Try again in a minute.') }; }
  const r = interpretClaim(data);
  if (!r.ok) return { response: Response.json({ error: r.error, code: r.code }, { status: r.status }) };
  return { runId: r.runId };
}

export async function releaseCreditFor(db, runId) {
  if (runId == null) return;
  const { error } = await db.rpc('release_credits', { p_run_id: runId });
  if (error) console.error('[agency] release_credits failed', error.message);
}

export function apiJson(body, ctx, init = {}) {
  return Response.json(body, {
    ...init,
    headers: { 'cache-control': 'no-store', 'x-ratelimit-limit': String(ctx.rate.limit), 'x-ratelimit-remaining': String(ctx.rate.remaining), ...(init.headers || {}) },
  });
}
