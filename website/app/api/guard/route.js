// GET /api/guard?workspace=<id>  everything the /guard page shows, in one call.

import { guardContext } from '../../../lib/guard/http.js';
import { pagePayload, ok, fail } from '../../../lib/guard/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const ctx = await guardContext(request);
  if (ctx instanceof Response) return ctx;
  try {
    return ok(await pagePayload({ db: ctx.db, store: ctx.store, workspaceId: ctx.workspaceId, role: ctx.role, plan: ctx.plan }));
  } catch (err) {
    console.error('[guard] page failed', err?.message);
    return fail(500, 'guard_error', 'Could not load Brand Guard. Try again in a minute.');
  }
}
