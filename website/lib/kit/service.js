// Request handling for Verified Clone. Pure over injected deps (user lookup,
// store, credit claim, limiter, capture, renderer, model fetch) so it is tested
// without Next, Supabase, Chromium or the network. The route files wire the
// real deps in (deps.js).
//
// A run takes KIT_CREDITS up front and gives them back on any failure that
// leaves no kit: the source could not be read, the model call failed, the
// time ran out, or the result could not be saved.

import { buildFacts } from '../assistant/facts.js';
import { sseEvent } from '../assistant/sse.js';
import { buildSpec } from './spec.js';
import { baselineDefs } from './baseline.js';
import { runLoop } from './loop.js';
import { generateDefs, repairDefs } from './ai.js';
import { createAI, resolveProvider, aiConfigured, modelFor } from '../ai/provider.js';
import { KIT_CREDITS, KIT_MODEL, KIT_VERSION, MAX_ROUNDS, RATE, RUN_TIMEOUT_MS } from './config.js';
import { buildKitZip } from './zip.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JSON_HEADERS = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
const fail = (status, code, error, extra) => json({ error, code }, status, extra);

async function signedIn(request, deps) {
  const user = await deps.getUser(request);
  return user ? { user } : { response: fail(401, 'sign_in', 'Sign in to build a UI kit.') };
}

/** What a run costs and what it does, shown before anything is spent. */
export const KIT_FACTS = Object.freeze({
  credits: KIT_CREDITS,
  rounds: MAX_ROUNDS,
  components: ['Button', 'Input', 'Card', 'Badge', 'Nav', 'Hero', 'Section'],
});

// GET /api/kit?project=<id>  -> cost, credits, and the project's kits
export async function handleList(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const project = new URL(request.url).searchParams.get('project') || '';
  if (!UUID.test(project)) return fail(400, 'bad_project', 'A project id is required.');
  try {
    const loaded = await deps.store.loadFacts(s.user.id, project);
    if (!loaded) return fail(404, 'project_not_found', 'Project not found.');
    const [kits, credits] = await Promise.all([deps.store.listKits(s.user.id, project), deps.store.creditStatus(s.user.id)]);
    return json({
      cost: KIT_FACTS,
      hasSnapshot: !!loaded.snapshot,
      site: loaded.snapshot?.url || null,
      available: aiConfigured(deps.env),
      model: modelFor(deps.env, resolveProvider(deps.env)?.name, KIT_MODEL.tier),
      credits: credits ? { used: credits.credits_used, limit: credits.credits_limit, plan: credits.plan } : null,
      kits,
    });
  } catch {
    return fail(503, 'unavailable', 'Could not load kits. Try again in a minute.');
  }
}

// GET /api/kit/:id
export async function handleGet(request, deps, id) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  if (!UUID.test(String(id))) return fail(404, 'not_found', 'Kit not found.');
  try {
    const kit = await deps.store.getKit(s.user.id, id);
    if (!kit) return fail(404, 'not_found', 'Kit not found.');
    return json(kit);
  } catch {
    return fail(503, 'unavailable', 'Could not load the kit. Try again in a minute.');
  }
}

// GET /api/kit/:id/zip
export async function handleZip(request, deps, id) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  if (!UUID.test(String(id))) return fail(404, 'not_found', 'Kit not found.');
  let kit;
  try { kit = await deps.store.getKit(s.user.id, id); } catch { return fail(503, 'unavailable', 'Could not load the kit. Try again in a minute.'); }
  if (!kit || kit.status !== 'done' || !kit.result) return fail(404, 'not_found', 'Kit not found.');
  const { filename, buffer } = await buildKitZip(kit.result);
  return new Response(buffer, {
    status: 200,
    headers: { 'content-type': 'application/zip', 'content-disposition': `attachment; filename="${filename}"`, 'content-length': String(buffer.length), 'cache-control': 'private, no-store' },
  });
}

async function readJson(request) {
  try {
    const text = await request.text();
    if (text.length > 4096) return null;
    return JSON.parse(text || '{}');
  } catch {
    return null;
  }
}

function withTimeout(ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, done: () => clearTimeout(timer) };
}

/**
 * The run itself. Returns the stored result or throws an Error with .code.
 * `emit` gets progress events.
 */
export async function executeKit({ deps, ai, loaded, url, signal, emit }) {
  const facts = buildFacts({ snapshot: loaded.snapshot, bundle: loaded.bundle, snapshotId: loaded.snapshotId });
  emit({ type: 'progress', stage: 'capture' });
  let capture;
  try {
    capture = await deps.capture(url, { primaryHex: facts.brand.roles.primary || null, signal });
  } catch (err) {
    if (signal?.aborted) throw Object.assign(new Error('The run took too long.'), { code: 'timeout' });
    throw Object.assign(new Error('The site could not be read for the comparison.'), { code: 'capture_failed', cause: err });
  }
  if (!capture?.crops?.length) {
    throw Object.assign(new Error('No components could be found on that page to compare against.'), { code: 'nothing_found' });
  }
  emit({ type: 'progress', stage: 'measured', found: capture.crops.map((c) => c.kind) });

  const spec = buildSpec({ facts, capture, snapshotUrl: url });
  const baseline = baselineDefs(spec);
  const pngs = Object.fromEntries(capture.crops.map((c) => [c.id, c.png]));

  const renderer = await deps.openRenderer();
  let loop;
  try {
    loop = await runLoop({
      spec, pngs, baseline, renderer, signal, onProgress: (e) => emit({ type: 'progress', ...e }),
      ai: {
        generate: ({ spec: sp, baseline: b }) => generateDefs({ ai, spec: sp, baseline: b, signal }),
        repair: ({ spec: sp, items, round }) => repairDefs({ ai, spec: sp, items, round, signal }),
      },
    });
  } catch (err) {
    if (signal?.aborted) throw Object.assign(new Error('The run took too long.'), { code: 'timeout' });
    if (err?.kind) throw Object.assign(new Error('The model could not generate the kit.'), { code: 'model_failed', cause: err });
    throw Object.assign(new Error('The kit could not be built.'), { code: 'build_failed', cause: err });
  } finally {
    await renderer.close().catch(() => {});
  }

  const costUsd = loop.ai?.costUsd ?? 0;
  const result = {
    version: KIT_VERSION,
    host: facts.brand.host,
    url,
    createdAt: new Date().toISOString(),
    model: ai.modelFor(KIT_MODEL.tier),
    vars: spec.vars,
    overall: loop.overall,
    components: loop.components,
    rounds: loop.rounds,
    ai: loop.ai,
    costUsd,
    dropped: loop.dropped,
    credits: KIT_CREDITS,
  };
  return { result, media: loop.media, overall: loop.overall, costUsd };
}

// POST /api/kit  { project }  -> text/event-stream
export async function handleRun(request, deps) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const body = await readJson(request);
  const project = body?.project;
  if (!UUID.test(String(project))) return fail(400, 'bad_project', 'A project id is required.');

  const userId = s.user.id;
  const rate = deps.limiter.take(`kit-hr:${userId}`, RATE.perHour, 3_600_000);
  if (!rate.allowed) return fail(429, 'rate_limited', 'You have started a lot of kits this hour. Try again later.', { 'retry-after': String(rate.retryAfter) });

  const sel = resolveProvider(deps.env);
  if (!sel) return fail(503, 'kit_unavailable', 'Kits are unavailable: no AI provider is configured on this server. You were not charged.');
  const ai = createAI({ ...sel, env: deps.env, fetch: deps.fetch, openaiClient: deps.openaiClient });

  let loaded;
  try { loaded = await deps.store.loadFacts(userId, project); } catch { return fail(503, 'unavailable', 'Could not load the project. Try again in a minute.'); }
  if (!loaded) return fail(404, 'project_not_found', 'Project not found.');
  if (!loaded.snapshot) return fail(404, 'no_snapshot', 'This project has no snapshot yet. Read the site first.');

  // Refuse an address the network guard would refuse, before anything is charged.
  const url = String(loaded.snapshot.url || '');
  const check = await deps.assertPublicUrl(url);
  if (!check.ok) return fail(400, 'blocked', check.reason || 'That address cannot be read.');

  try { await deps.store.sweepStale(userId); } catch { /* a stale row only blocks until the next sweep */ }

  const c = await deps.claim(userId, KIT_CREDITS, project);
  if (!c.ok) return fail(c.status, c.code, c.error);
  const claim = c.claim;
  const refund = () => Promise.resolve(deps.release(claim)).catch(() => {});

  let kitId;
  try {
    kitId = await deps.store.createKit({ userId, projectId: project, snapshotId: loaded.snapshotId ?? null, url: check.url || url, credits: KIT_CREDITS, runId: claim.runId });
  } catch (err) {
    await refund();
    if (err?.code === 'kit_busy') return fail(409, 'kit_busy', 'You already have a kit building. Wait for it to finish.');
    return fail(503, 'unavailable', 'Could not start the kit. You were not charged.');
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj) => { try { controller.enqueue(encoder.encode(sseEvent(obj))); } catch { /* the client left; the run carries on and is saved */ } };
      send({ type: 'meta', kitId, credits: KIT_CREDITS, model: ai.modelFor(KIT_MODEL.tier), rounds: MAX_ROUNDS });
      const timer = withTimeout(deps.timeoutMs ?? RUN_TIMEOUT_MS);
      try {
        const out = await executeKit({ deps, ai, loaded, url: check.url || url, signal: timer.signal, emit: send });
        await deps.store.finishKit(kitId, out);
        send({ type: 'done', id: kitId, overall: out.overall, costUsd: out.costUsd, credits: KIT_CREDITS, used: claim.used ?? null, limit: claim.limit ?? null });
      } catch (err) {
        await refund();
        await Promise.resolve(deps.store.failKit(kitId, String(err?.code || 'failed'))).catch(() => {});
        const code = err?.code || 'build_failed';
        if (!err?.code || code === 'build_failed') console.error('[kit] run failed', err?.cause?.message || err?.message);
        send({ type: 'error', code, error: `${err?.message || 'The kit could not be built.'} Your ${KIT_CREDITS} credits were returned.`, refunded: true });
      } finally {
        timer.done();
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' },
  });
}
