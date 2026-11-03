// PATCH /api/guard/repos { workspace?, id, enabled?, strictness? }
// Turn the PR check on or off for a connected repo, or override its strictness.
// Which repos are connected is decided on GitHub (the App installation).

import { guardContext, jsonBody } from '../../../../lib/guard/http.js';
import { fail, ok } from '../../../../lib/guard/service.js';
import { isUuid } from '../../../../lib/vault/files.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request) {
  const body = await jsonBody(request);
  if (!body || !isUuid(body.id)) return fail(400, 'bad_request', 'A repo id is required.');
  const ctx = await guardContext(request, { workspace: body.workspace ?? null, action: 'manage' });
  if (ctx instanceof Response) return ctx;
  const patch = {};
  if (typeof body.enabled === 'boolean') patch.enabled = body.enabled;
  if (body.strictness === null || body.strictness === 'warn' || body.strictness === 'block') patch.strictness = body.strictness;
  if (!Object.keys(patch).length) return fail(400, 'bad_request', 'Nothing to change.');
  const row = await ctx.store.updateRepo(ctx.workspaceId, body.id, patch).catch(() => null);
  return row ? ok({ ok: true }) : fail(404, 'not_found', 'Repo not found in this workspace.');
}
