// GET  /api/awards/claims          your claims
// POST /api/awards/claims { host } start a claim (or get the one you have)
//
// Starting a claim returns the meta tag and the DNS record to publish. The
// claim does nothing until POST /api/awards/claims/[id]/verify finds one.

import { ownerContext, answer, fail } from '../../../../lib/awards/api.js';
import { startClaim, publicClaim } from '../../../../lib/awards/claims.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const view = async (store, claim) => publicClaim(claim, { lastReread: claim.verified_at ? await store.lastReread(claim.id) : null });

export async function GET(request) {
  const ctx = await ownerContext(request);
  if (ctx instanceof Response) return ctx;
  return answer(async () => ({ claims: await Promise.all((await ctx.store.listByUser(ctx.user.id)).map((c) => view(ctx.store, c))) }));
}

export async function POST(request) {
  const ctx = await ownerContext(request);
  if (ctx instanceof Response) return ctx;
  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }
  return answer(async () => ({ claim: await view(ctx.store, await startClaim(ctx.store, ctx.user, body?.host)) }));
}
