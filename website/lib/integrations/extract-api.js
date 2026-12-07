// POST /api/context/extract  { url }
//
// Hosted extraction for the Preview Gate action, authenticated by a context
// key. It costs the key owner's 1 credit (Pro only) and returns the same
// validated payload as /api/context/figma, so the action can diff it against
// a baseline with the same code. Everything is injected through `deps`:
//   store, limiter     the context deps (for authenticate)
//   assertPublicUrl    DNS-resolving public-address check
//   claim(userId,url,projectId) -> claim_credits() result, billed to the
//                      workspace that owns the key's project
//   release(runId)     hand a credit back after a failed run
//   acquire(userId)    -> { busy?, release() } a browser slot
//   extract(url)       -> design (from the engine, behind the request guard)
//   toSnapshot(design, { url })

import { authenticate } from '../context/service.js';
import { buildFigmaDto } from './figma-dto.js';

const HEADERS = { 'cache-control': 'no-store', 'access-control-allow-origin': '*' };
const json = (body, status = 200, extra = {}) => Response.json(body, { status, headers: { ...HEADERS, ...extra } });
const fail = (status, code, error, extra) => json({ error, code }, status, extra);

export async function handleExtract(request, deps) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST', ...HEADERS } });
  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_json', 'Invalid JSON body.'); }

  const { response, auth } = await authenticate(request, deps, 0, { build: false });
  if (response) {
    for (const [k, v] of Object.entries(HEADERS)) response.headers.set(k, v);
    return response;
  }
  const rate = deps.limiter.take(`gate-extract:${auth.user_id}`, 30, 3_600_000);
  if (!rate.allowed) return fail(429, 'rate_limited', 'Too many hosted extractions this hour.', { 'retry-after': String(rate.retryAfter) });

  const safe = await deps.assertPublicUrl(body?.url);
  if (!safe.ok) return fail(safe.status || 400, 'bad_url', safe.reason || 'That address cannot be read.');

  const claim = await deps.claim(auth.user_id, safe.url, auth.project_id).catch(() => null);
  if (!claim) return fail(503, 'unavailable', 'Could not check your plan. Try again in a minute.');
  if (claim.billed === 'quota') return fail(402, 'quota', 'You have used this month\'s credits. They reset on the 1st (UTC).');
  if (claim.billed === 'forbidden') return fail(403, 'forbidden', 'The person who made this key can no longer spend this workspace\'s credits. Ask an admin for a new key.');
  if (claim.billed === 'denied') return fail(402, 'subscribe', 'Hosted extraction in the Preview Gate is part of Pro. Use extract: local to run the free engine in your runner.');
  if ((claim.billed !== 'paid' && claim.billed !== 'free') || claim.run_id == null) return fail(503, 'unavailable', 'Could not check your plan. Try again in a minute.');

  const slot = await deps.acquire(auth.user_id);
  if (slot.busy) {
    await deps.release(claim.run_id).catch(() => {});
    return fail(503, 'busy', 'The extractor is busy. Try again in a few seconds.', { 'retry-after': '15' });
  }
  try {
    const design = await deps.extract(safe.url);
    const snapshot = deps.toSnapshot(design, { url: safe.url });
    return json({ ...buildFigmaDto({ snapshot }), url: safe.url, billed: claim.billed });
  } catch (err) {
    await deps.release(claim.run_id).catch(() => {});
    console.error('[gate-extract] failed', err?.message);
    return fail(502, 'extract_failed', 'The page could not be read. If it is behind a login or a deployment-protection wall, use extract: local.');
  } finally {
    slot.release();
  }
}
