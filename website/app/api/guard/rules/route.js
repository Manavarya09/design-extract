// PUT /api/guard/rules { workspace?, rules?, strictness?, alertThreshold?, alertSlack?, alertEmail? }
// Save the rules editor and the Guard settings. Admins and owners only.

import { guardContext, jsonBody } from '../../../../lib/guard/http.js';
import { saveRules, fail, ok } from '../../../../lib/guard/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(request) {
  const body = await jsonBody(request);
  if (!body) return fail(400, 'bad_request', 'Invalid JSON body.');
  if (JSON.stringify(body).length > 128 * 1024) return fail(413, 'too_large', 'Rules are limited to 128 KB.');
  const ctx = await guardContext(request, { workspace: body.workspace ?? null, action: 'manage' });
  if (ctx instanceof Response) return ctx;
  try {
    const previous = await ctx.store.brandFor(ctx.workspaceId);
    const res = await saveRules({ store: ctx.store, workspaceId: ctx.workspaceId, userId: ctx.user.id, body, previous });
    if (res.error) return fail(...res.error);
    return ok({ brand: res.brand });
  } catch (err) {
    console.error('[guard] rules failed', err?.message);
    return fail(500, 'guard_error', 'Could not save the rules. Try again in a minute.');
  }
}
