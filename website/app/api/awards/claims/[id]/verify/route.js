// POST /api/awards/claims/[id]/verify
//
// Looks for the claim's token in a meta tag on the site's home page, then in
// a DNS TXT record. The checks refuse non-public addresses and never follow
// redirects (lib/changelog/verify.js). Limited to 20 tries an hour per user.

import { ownerContext, answer, fail } from '../../../../../../lib/awards/api.js';
import { verifyClaim, publicClaim } from '../../../../../../lib/awards/claims.js';
import { checkRate } from '../../../../../../lib/rate-limit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function POST(request, { params }) {
  const ctx = await ownerContext(request);
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  if (!checkRate(`awards-verify:${ctx.user.id}`, { limit: 20, windowMs: 60 * 60 * 1000 }).allowed) {
    return fail(429, 'rate_limited', 'Too many checks. Try again in an hour.');
  }
  return answer(async () => ({ claim: publicClaim(await verifyClaim(ctx.store, ctx.user, id, ctx.deps)) }));
}
