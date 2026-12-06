// POST /api/awards/claims/[id]/reread
//
// The owner asks for a new reading of their site. The request is queued; it
// does not read the site in this request. One per site every seven days.

import { ownerContext, answer } from '../../../../../../lib/awards/api.js';
import { requestReread } from '../../../../../../lib/awards/claims.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  const ctx = await ownerContext(request);
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  return answer(async () => {
    const r = await requestReread(ctx.store, ctx.user, id);
    return { queued: true, requestedAt: r.requested_at };
  });
}
