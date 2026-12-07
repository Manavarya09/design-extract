// PATCH /api/awards/claims/[id] { visibility?: 'public'|'hidden'|'removed', kind? }
//
// The owner hides, shows or removes their page, or sets the kind of site.
// Only a verified claim can do this.

import { ownerContext, answer, fail } from '../../../../../lib/awards/api.js';
import { updateClaim, publicClaim } from '../../../../../lib/awards/claims.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request, { params }) {
  const ctx = await ownerContext(request);
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }
  return answer(async () => {
    const claim = await updateClaim(ctx.store, ctx.user, id, { visibility: body?.visibility, kind: body?.kind });
    return { claim: publicClaim(claim, { lastReread: await ctx.store.lastReread(claim.id) }) };
  });
}
