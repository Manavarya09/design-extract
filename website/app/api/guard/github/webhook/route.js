// POST /api/guard/github/webhook  GitHub App deliveries for Brand Guard.
//
// The signature (X-Hub-Signature-256, HMAC-SHA256 with the App's webhook
// secret) is checked over the raw body before anything is parsed, and every
// delivery id is recorded so a replay does nothing. GitHub gets its answer at
// once; the check or fix runs afterwards with `after`.

import { after } from 'next/server';
import { handleWebhook, MAX_BODY } from '../../../../../lib/guard/webhook.js';
import { createGuardStore, githubDeps } from '../../../../../lib/guard/store.js';
import { accountsConfigured } from '../../../../../lib/account.js';
import { siteUrl } from '../../../../../lib/guard/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(request) {
  const gh = githubDeps();
  if (!gh || !accountsConfigured()) return Response.json({ error: 'Brand Guard GitHub App is not configured.' }, { status: 503 });
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_BODY) return Response.json({ error: 'Payload too large.' }, { status: 413 });
  const rawBody = Buffer.from(await request.arrayBuffer());
  const deps = { ...gh, store: createGuardStore(), siteUrl: siteUrl(), log: console.error };
  const res = await handleWebhook({ headers: request.headers, rawBody, deps });
  if (res.work) {
    after(async () => {
      try { await res.work(); } catch (err) { console.error('[guard] webhook work failed', err?.message); }
    });
  }
  return Response.json(res.body, { status: res.status, headers: { 'cache-control': 'no-store' } });
}
