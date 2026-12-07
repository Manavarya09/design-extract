// PUT /api/guard/brand { workspace?, project, snapshot?, system?, keepEdits? }
// Choose the workspace brand (a project snapshot plus an optional token
// system) and generate its rules. Admins and owners only. No credits: nothing
// is read from the site.

import { guardContext, jsonBody } from '../../../../lib/guard/http.js';
import { chooseBrand, fail, ok } from '../../../../lib/guard/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(request) {
  const body = await jsonBody(request);
  if (!body) return fail(400, 'bad_request', 'Invalid JSON body.');
  const ctx = await guardContext(request, { workspace: body.workspace ?? null, action: 'manage' });
  if (ctx instanceof Response) return ctx;
  const { data: project } = await ctx.db.from('projects').select('id, workspace_id').eq('id', String(body.project || '')).maybeSingle();
  if (!project || project.workspace_id !== ctx.workspaceId) return fail(404, 'not_found', 'Project not found in this workspace.');
  try {
    const previous = await ctx.store.brandFor(ctx.workspaceId);
    const res = await chooseBrand({ store: ctx.store, workspaceId: ctx.workspaceId, userId: ctx.user.id, body, previous });
    if (res.error) return fail(...res.error);
    return ok({ brand: res.brand, rules: res.rules });
  } catch (err) {
    console.error('[guard] brand failed', err?.message);
    return fail(500, 'guard_error', 'Could not save the brand. Try again in a minute.');
  }
}
