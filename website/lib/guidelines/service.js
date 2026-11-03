// Request handling for the AI brand guidelines writer. Pure over injected deps
// (user lookup, store, credit claim, limiter, fetch, pdf, env), so it is
// testable without Next, Supabase, Chromium or the network. The route files
// only wire real deps in.

import { createHash } from 'node:crypto';
import { can } from '../workspace/permissions.js';
import { gate, normalizeFeatures } from '../agency/features.js';
import { normalizeBrand } from '../agency/brand.js';
import { generateReportToken, looksLikeReportToken, sha256Hex } from '../agency/secrets.js';
import { sanitizeExtras, EXTRAS_FILE } from '../../../src/guidelines/extras.js';
import { buildFacts } from '../assistant/facts.js';
import { buildLedger } from './ledger.js';
import { writeChapters } from './generate.js';
import { createAI, resolveProvider, modelFor } from '../ai/provider.js';
import { assembleDocument, applyEdit, removeBlock, replaceChapter, DOC_VERSION } from './chapters.js';
import { CHAPTERS, CREDITS, MAX_DOC_BYTES, MAX_EDIT_CHARS, MODEL, RATE } from './config.js';
import { toMarkdown } from './markdown.js';
import { pdfFooter, renderGuidelinesHtml, SHARE_HEADERS } from './html.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BODY_LIMIT = 8 * 1024;
const MAX_SHARES = 10;
const AI_CHAPTERS = new Set(CHAPTERS.map((c) => c.id));

const JSON_HEADERS = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
const fail = (status, code, error, extra) => json({ error, code }, status, extra);

async function signedIn(request, deps) {
  const user = await deps.getUser(request);
  return user ? { user } : { response: fail(401, 'sign_in', 'Sign in to write brand guidelines.') };
}

async function readJson(request) {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > BODY_LIMIT) return { response: fail(413, 'too_large', 'That request is too large.') };
  try {
    const text = await request.text();
    if (Buffer.byteLength(text) > BODY_LIMIT) return { response: fail(413, 'too_large', 'That request is too large.') };
    return { body: text ? JSON.parse(text) : {} };
  } catch {
    return { response: fail(400, 'bad_json', 'Invalid JSON body.') };
  }
}

function limited(deps, userId) {
  const m = deps.limiter.take(`gl-min:${userId}`, RATE.perMinute, 60_000);
  if (!m.allowed) return fail(429, 'rate_limited', 'Too many requests. Wait a moment.', { 'retry-after': String(m.retryAfter) });
  const h = deps.limiter.take(`gl-hr:${userId}`, RATE.perHour, 3_600_000);
  if (!h.allowed) return fail(429, 'rate_limited', 'Hourly limit reached. Try again later.', { 'retry-after': String(h.retryAfter) });
  return null;
}

// ── cache key ────────────────────────────────────────────────

function stable(v) {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`;
  return JSON.stringify(v) ?? 'null';
}

// What the document is a function of: the snapshot (not when it was read),
// its extra facts, the writer's version and the model. Change any and it is a new document.
export function snapshotHash(snapshot, extras, model = '') {
  const { capturedAt, engine, ...rest } = snapshot || {};
  return createHash('sha256').update(stable({ rest, extras, doc: DOC_VERSION, model })).digest('hex');
}

export function extrasFromBundle(bundle) {
  const raw = bundle?.files?.[EXTRAS_FILE];
  if (typeof raw !== 'string') return sanitizeExtras(null);
  try { return sanitizeExtras(JSON.parse(raw)); } catch { return sanitizeExtras(null); }
}

const inflight = new Set();

function publicDoc(row) {
  return { id: row.id, projectId: row.project_id, snapshotId: row.snapshot_id, createdAt: row.created_at, updatedAt: row.updated_at, credits: row.credits, costUsd: Number(row.cost_usd), content: row.content };
}

async function access(deps, userId, projectId, action) {
  const a = await deps.store.projectRole(userId, projectId);
  if (!a) return { response: fail(404, 'project_not_found', 'Project not found.') };
  if (!can(a.role, action)) return { response: fail(403, 'forbidden', 'Your role in this workspace does not allow that.') };
  return a;
}

async function docAccess(deps, userId, docId, action) {
  if (!UUID.test(String(docId))) return { response: fail(404, 'not_found', 'Not found.') };
  const found = await deps.store.docWithRole(userId, docId);
  if (!found) return { response: fail(404, 'not_found', 'Not found.') };
  if (!can(found.role, action)) return { response: fail(403, 'forbidden', 'Your role in this workspace does not allow that.') };
  return found;
}

function claimError(c) {
  const error = c.code === 'subscribe' || c.code === 'quota' ? `${c.error}` : c.error;
  return fail(c.status, c.code, error);
}

// The model the writer would use now (it is part of a document's identity).
const activeModel = (deps) => modelFor(deps.env, resolveProvider(deps.env)?.name || 'openai', MODEL.tier);

const NO_PROVIDER = 'The guidelines writer is unavailable: no AI provider is configured on this server. You were not charged.';

function providerError(kind) {
  if (kind === 'rate') return fail(429, 'provider_busy', 'The AI provider is busy. You were not charged. Try again in a minute.', { 'retry-after': '30' });
  if (kind === 'overloaded') return fail(503, 'provider_busy', 'The AI provider is overloaded. You were not charged. Try again in a minute.');
  return fail(502, 'provider_error', 'The guidelines could not be written. You were not charged. Try again.');
}

// ── generate ─────────────────────────────────────────────────

// POST /api/guidelines  { project, force? }
export async function handleGenerate(request, deps) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const b = await readJson(request);
  if (b.response) return b.response;
  const project = b.body?.project;
  if (!UUID.test(String(project))) return fail(400, 'bad_project', 'A project id is required.');
  const force = b.body?.force === true;

  const userId = s.user.id;
  const rate = limited(deps, userId);
  if (rate) return rate;
  const a = await access(deps, userId, project, 'credits.spend');
  if (a.response) return a.response;

  let loaded;
  try { loaded = await deps.store.loadFacts(userId, project); } catch {
    return fail(503, 'unavailable', 'Could not load the project. Try again in a minute.');
  }
  if (!loaded?.snapshot) return fail(404, 'no_snapshot', 'This project has no snapshot yet. Read the site first.');
  const extras = extrasFromBundle(loaded.bundle);
  const hash = snapshotHash(loaded.snapshot, extras, activeModel(deps));

  if (!force) {
    const cached = await deps.store.findDoc(project, hash);
    if (cached) return json({ cached: true, credits: 0, document: publicDoc(cached) });
  }

  const sel = resolveProvider(deps.env);
  if (!sel) return fail(503, 'guidelines_unavailable', NO_PROVIDER);
  const ai = createAI({ ...sel, env: deps.env, fetch: deps.fetch, openaiClient: deps.openaiClient });

  const lock = `${project}:${hash}`;
  if (inflight.has(lock)) return fail(409, 'in_progress', 'These guidelines are already being written. Wait a moment and reload.');
  inflight.add(lock);
  let claim = null;
  const refund = () => (claim ? deps.release(claim) : undefined);
  try {
    const c = await deps.claim(userId, CREDITS.document, project);
    if (!c.ok) return claimError(c);
    claim = c.claim;

    const facts = buildFacts({ snapshot: loaded.snapshot, bundle: loaded.bundle, snapshotId: loaded.snapshotId });
    const ledger = buildLedger(facts, extras);
    const controller = new AbortController();
    request.signal?.addEventListener?.('abort', () => controller.abort());

    let result;
    try {
      result = await writeChapters({ ai, ledger, signal: controller.signal });
    } catch (err) {
      await refund();
      console.error('[guidelines] write failed', err?.message);
      return providerError(err?.upstream);
    }
    if (result.fatal || result.failed.length || !Object.keys(result.written).length) {
      await refund();
      if (result.fatal) console.error('[guidelines] provider refused', result.fatal.upstream);
      return result.fatal ? providerError(result.fatal.upstream === 'auth' || result.fatal.upstream === 'quota' ? 'error' : result.fatal.upstream) : fail(502, 'incomplete', `Some chapters could not be written (${result.failed.join(', ') || 'all'}). You were not charged. Try again.`);
    }

    const meta = { host: facts.brand.host, capturedAt: facts.brand.capturedAt, model: ai.modelFor(MODEL.tier), generatedAt: deps.now().toISOString() };
    const content = assembleDocument({ ledger, written: result.written, meta });
    if (Buffer.byteLength(JSON.stringify(content)) > MAX_DOC_BYTES) {
      await refund();
      return fail(502, 'too_large', 'The document came out too large. You were not charged.');
    }
    let row;
    try {
      row = await deps.store.saveDoc({
        projectId: project, snapshotId: loaded.snapshotId, snapshotHash: hash, content, model: ai.modelFor(MODEL.tier),
        credits: CREDITS.document, costUsd: result.usage.costUsd, userId,
      });
    } catch (err) {
      await refund();
      console.error('[guidelines] save failed', err?.message);
      return fail(503, 'unavailable', 'Could not save the guidelines. You were not charged. Try again.');
    }
    return json({ cached: false, credits: CREDITS.document, used: claim.used ?? null, limit: claim.limit ?? null, usage: result.usage, costUsd: result.usage.costUsd, document: publicDoc(row) });
  } finally {
    inflight.delete(lock);
  }
}

// GET /api/guidelines?project=<id>: the document for the project's newest
// snapshot (if any), whether an older one exists, and what writing costs.
export async function handleCurrent(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const project = new URL(request.url).searchParams.get('project') || '';
  if (!UUID.test(project)) return fail(400, 'bad_project', 'A project id is required.');
  const a = await access(deps, s.user.id, project, 'workspace.view');
  if (a.response) return a.response;
  try {
    const loaded = await deps.store.loadFacts(s.user.id, project);
    if (!loaded?.snapshot) return json({ hasSnapshot: false, cost: CREDITS, role: a.role, document: null });
    const extras = extrasFromBundle(loaded.bundle);
    const hash = snapshotHash(loaded.snapshot, extras, activeModel(deps));
    const current = await deps.store.findDoc(project, hash);
    const latest = current || (await deps.store.latestDoc(project));
    const features = normalizeFeatures(await deps.store.features(s.user.id));
    return json({
      hasSnapshot: true, cost: CREDITS, role: a.role, canWhiteLabel: features.white_label,
      document: latest ? publicDoc(latest) : null, stale: !!latest && !current,
    });
  } catch {
    return fail(503, 'unavailable', 'Could not load the guidelines. Try again in a minute.');
  }
}

// ── one document ─────────────────────────────────────────────

// GET /api/guidelines/:id
export async function handleGet(request, deps, id) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const d = await docAccess(deps, s.user.id, id, 'workspace.view');
  if (d.response) return d.response;
  return json({ document: publicDoc(d.doc), role: d.role });
}

// PATCH /api/guidelines/:id  { chapter, block, text } or { chapter, block, remove: true }
export async function handleEdit(request, deps, id) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const b = await readJson(request);
  if (b.response) return b.response;
  const d = await docAccess(deps, s.user.id, id, 'snapshot.save');
  if (d.response) return d.response;
  const { chapter, block, text, remove } = b.body || {};
  if (typeof chapter !== 'string' || typeof block !== 'string') return fail(400, 'bad_edit', 'Say which block to change.');
  let result;
  if (remove === true) {
    const doc = removeBlock(d.doc.content, chapter, block);
    result = doc ? { doc, flags: [] } : { error: 'That block cannot be removed.' };
  } else {
    if (typeof text !== 'string') return fail(400, 'bad_edit', 'Send the new text.');
    result = applyEdit(d.doc.content, chapter, block, text, MAX_EDIT_CHARS);
  }
  if (result.error) return fail(400, 'bad_edit', result.error);
  try {
    const row = await deps.store.updateContent(id, result.doc);
    return json({ document: publicDoc(row), flags: result.flags });
  } catch {
    return fail(503, 'unavailable', 'Could not save the change. Try again.');
  }
}

// POST /api/guidelines/:id/section  { chapter }
export async function handleRegenerate(request, deps, id) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const b = await readJson(request);
  if (b.response) return b.response;
  const chapter = b.body?.chapter;
  if (!AI_CHAPTERS.has(chapter)) return fail(400, 'bad_chapter', 'That chapter is written from the data directly and cannot be regenerated.');
  const rate = limited(deps, s.user.id);
  if (rate) return rate;
  const d = await docAccess(deps, s.user.id, id, 'credits.spend');
  if (d.response) return d.response;
  const sel = resolveProvider(deps.env);
  if (!sel) return fail(503, 'guidelines_unavailable', NO_PROVIDER);
  const ai = createAI({ ...sel, env: deps.env, fetch: deps.fetch, openaiClient: deps.openaiClient });

  const lock = `${id}:${chapter}`;
  if (inflight.has(lock)) return fail(409, 'in_progress', 'That chapter is already being written.');
  inflight.add(lock);
  let claim = null;
  try {
    const c = await deps.claim(s.user.id, CREDITS.section, d.doc.project_id);
    if (!c.ok) return claimError(c);
    claim = c.claim;
    let result;
    try {
      result = await writeChapters({ ai, ledger: d.doc.content.ledger, only: [chapter] });
    } catch (err) {
      await deps.release(claim);
      return providerError(err?.upstream);
    }
    if (result.fatal || result.failed.length || !result.written[chapter]) {
      await deps.release(claim);
      return result.fatal ? providerError(result.fatal.upstream === 'auth' || result.fatal.upstream === 'quota' ? 'error' : result.fatal.upstream) : fail(502, 'incomplete', 'That chapter could not be written. You were not charged. Try again.');
    }
    const next = replaceChapter(d.doc.content, chapter, result.written[chapter]);
    try {
      const row = await deps.store.updateContent(id, next, { addCredits: CREDITS.section, addCost: result.usage.costUsd });
      return json({ credits: CREDITS.section, used: claim.used ?? null, limit: claim.limit ?? null, usage: result.usage, costUsd: result.usage.costUsd, document: publicDoc(row) });
    } catch {
      await deps.release(claim);
      return fail(503, 'unavailable', 'Could not save the chapter. You were not charged. Try again.');
    }
  } finally {
    inflight.delete(lock);
  }
}

// ── brand for white label ────────────────────────────────────

// { brand } (null for the designlang styling) or { response }.
async function brandFor(deps, user, wantWhiteLabel) {
  if (!wantWhiteLabel) return { brand: null };
  const features = normalizeFeatures(await deps.store.features(user.id));
  const g = gate(features, 'white_label');
  if (g) return { response: fail(g.status, g.code, g.error) };
  const saved = await deps.store.agencyBrand(user.id);
  if (!saved) return { response: fail(400, 'no_brand', 'Set up your agency brand first, then white-label the guidelines.') };
  const v = normalizeBrand(saved);
  if (!v.ok) return { response: fail(400, 'bad_brand', v.error) };
  return { brand: v.value };
}

// ── export ───────────────────────────────────────────────────

const fileName = (doc) => `${String(doc.content.host || 'brand').replace(/[^\w.-]+/g, '-').slice(0, 60)}-guidelines`;

// GET /api/guidelines/:id/export?format=md|html|pdf&white_label=1
export async function handleExport(request, deps, id) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const d = await docAccess(deps, s.user.id, id, 'workspace.view');
  if (d.response) return d.response;
  const url = new URL(request.url);
  const format = url.searchParams.get('format') || 'md';
  if (!['md', 'html', 'pdf'].includes(format)) return fail(400, 'bad_format', 'Choose md, html or pdf.');
  const rate = deps.limiter.take(`gl-exp:${s.user.id}`, format === 'pdf' ? 6 : 30, 60_000);
  if (!rate.allowed) return fail(429, 'rate_limited', 'Too many exports. Wait a moment.', { 'retry-after': String(rate.retryAfter) });
  const b = await brandFor(deps, s.user, url.searchParams.get('white_label') === '1');
  if (b.response) return b.response;
  return deliver(deps, d.doc.content, b.brand, format, fileName(d.doc), { 'cache-control': 'no-store' });
}

async function deliver(deps, content, brand, format, name, extra) {
  if (format === 'md') {
    return new Response(toMarkdown(content, { brand }), { headers: { 'content-type': 'text/markdown; charset=utf-8', 'content-disposition': `attachment; filename="${name}.md"`, 'x-content-type-options': 'nosniff', ...extra } });
  }
  const html = renderGuidelinesHtml(content, { brand });
  if (format === 'html') {
    return new Response(html, { headers: { ...SHARE_HEADERS, 'content-disposition': `attachment; filename="${name}.html"`, ...extra } });
  }
  try {
    const pdf = await deps.pdf(html, content.host || 'brand', { trusted: true, footerHtml: pdfFooter(brand, content.host) });
    return new Response(pdf, { headers: { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="${name}.pdf"`, 'x-robots-tag': 'noindex', ...extra } });
  } catch (err) {
    console.error('[guidelines] pdf failed', err?.message);
    return fail(502, 'pdf_failed', 'Could not make the PDF. Try again.');
  }
}

// ── public links ─────────────────────────────────────────────

// POST /api/guidelines/:id/share  { white_label?, label? }  -> the token, once
export async function handleShareCreate(request, deps, id) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const b = await readJson(request);
  if (b.response) return b.response;
  const d = await docAccess(deps, s.user.id, id, 'share.create');
  if (d.response) return d.response;
  const wl = b.body?.white_label === true;
  const brand = await brandFor(deps, s.user, wl);
  if (brand.response) return brand.response;
  const active = (await deps.store.listShares(id)).filter((x) => !x.revoked_at);
  if (active.length >= MAX_SHARES) return fail(409, 'too_many_links', `A document can have ${MAX_SHARES} public links. Revoke one first.`);
  const { token, hash } = generateReportToken();
  try {
    const share = await deps.store.createShare({ guidelineId: id, userId: s.user.id, hash, whiteLabel: wl, brand: brand.brand, label: String(b.body?.label || '').trim().slice(0, 60) || null });
    return json({ share, token, path: `/api/g/${token}` }, 201);
  } catch {
    return fail(503, 'unavailable', 'Could not create the link. Try again.');
  }
}

// GET /api/guidelines/:id/share
export async function handleShareList(request, deps, id) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const d = await docAccess(deps, s.user.id, id, 'share.create');
  if (d.response) return d.response;
  return json({ shares: await deps.store.listShares(id) });
}

// DELETE /api/guidelines/:id/share?share=<id>
export async function handleShareRevoke(request, deps, id) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const d = await docAccess(deps, s.user.id, id, 'share.create');
  if (d.response) return d.response;
  const shareId = new URL(request.url).searchParams.get('share') || '';
  if (!UUID.test(shareId)) return fail(400, 'bad_share', 'Say which link to revoke.');
  const ok = await deps.store.revokeShare(id, shareId);
  return ok ? json({ revoked: true }) : fail(404, 'not_found', 'That link was not found or is already revoked.');
}

const goneHtml = () => new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Link unavailable</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#ececee;color:#1c1f3b;font:16px/1.5 -apple-system,sans-serif;padding:20px}div{background:#fff;border-radius:22px;padding:28px;max-width:380px}h1{margin:0 0 6px;font-size:22px}p{margin:0;color:#4a4e6a}</style></head><body><div><h1>This link is not available</h1><p>It has been withdrawn or never existed. Ask the person who sent it for a new one.</p></div></body></html>', { status: 404, headers: SHARE_HEADERS });

// GET /api/g/:token[/md|/pdf]. No sign-in: the token is the key, and a revoked token gives the same answer as an unknown one.
export async function handlePublic(request, deps, token, format = 'html') {
  if (!looksLikeReportToken(token)) return goneHtml();
  const hash = sha256Hex(token);
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim().slice(0, 64) || 'unknown';
  const lim = deps.limiter.take(`gl-pub:${format}:${hash}:${ip}`, format === 'pdf' ? 5 : 60, 60_000);
  if (!lim.allowed) return new Response('Too many requests.', { status: 429, headers: { 'retry-after': String(lim.retryAfter) } });
  let opened;
  try { opened = await deps.store.openShare(hash); } catch {
    return new Response('Unavailable.', { status: 503, headers: SHARE_HEADERS });
  }
  if (!opened?.content) return goneHtml();
  const brand = opened.white_label ? opened.brand : null;
  const name = fileName({ content: opened.content });
  if (format === 'html') return new Response(renderGuidelinesHtml(opened.content, { brand }), { headers: SHARE_HEADERS });
  const extra = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
  return deliver(deps, opened.content, brand, format, name, extra);
}
