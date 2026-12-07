// Stored credentials for reading a project behind a login (Agency plan).
//   GET    -> { auth: { kind, host, updated_at } | null }   never the value
//   PUT    { kind: 'basic'|'header'|'cookie', ... }
//   DELETE
// The credential is encrypted, bound to this project and host, and sent to that
// one https origin only.

import {
  requireAgency, saveProjectAuth, getProjectAuthSummary, readJson,
} from '../../../../../../lib/agency/service.js';
import { fail, dbFailure } from '../../../../../../lib/vault/core.js';
import { projectAccess } from '../../../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Reading the summary needs membership; storing or removing a credential is
// admin and above in the project's workspace.
async function load(request, params, action = 'workspace.view') {
  const ctx = await requireAgency(request, 'auth_crawl');
  if (ctx instanceof Response) return { response: ctx };
  const { id } = await params;
  const access = await projectAccess(ctx.db, ctx.user, id, action);
  if (access instanceof Response) return { response: access };
  return { ctx, project: access.project };
}

export async function GET(request, { params }) {
  const { ctx, project, response } = await load(request, params);
  if (response) return response;
  return Response.json({ auth: await getProjectAuthSummary(ctx.db, ctx.user, project.id) });
}

export async function PUT(request, { params }) {
  const { ctx, project, response } = await load(request, params, 'project.auth');
  if (response) return response;
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_request', 'Invalid JSON body.');
  const out = await saveProjectAuth(ctx.db, ctx.user, project, body);
  return out.response || Response.json({ auth: out.auth });
}

export async function DELETE(request, { params }) {
  const { ctx, project, response } = await load(request, params, 'project.auth');
  if (response) return response;
  const { error } = await ctx.db.from('project_auth').delete().eq('project_id', project.id);
  if (error) return dbFailure(error, 'delete project auth');
  return Response.json({ ok: true });
}
