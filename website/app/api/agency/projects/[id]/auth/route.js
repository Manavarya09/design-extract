// Stored credentials for reading a project behind a login (Agency plan).
//   GET    -> { auth: { kind, host, updated_at } | null }   never the value
//   PUT    { kind: 'basic'|'header'|'cookie', ... }
//   DELETE
// The credential is encrypted, bound to this project and host, and sent to that
// one https origin only.

import {
  requireAgency, saveProjectAuth, getProjectAuthSummary, readJson,
} from '../../../../../../lib/agency/service.js';
import { fail, ownedProject, dbFailure } from '../../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function load(request, params) {
  const ctx = await requireAgency(request, 'auth_crawl');
  if (ctx instanceof Response) return { response: ctx };
  const { id } = await params;
  const project = await ownedProject(ctx.db, ctx.user, id);
  if (!project) return { response: fail(404, 'not_found', 'Project not found.') };
  return { ctx, project };
}

export async function GET(request, { params }) {
  const { ctx, project, response } = await load(request, params);
  if (response) return response;
  return Response.json({ auth: await getProjectAuthSummary(ctx.db, ctx.user, project.id) });
}

export async function PUT(request, { params }) {
  const { ctx, project, response } = await load(request, params);
  if (response) return response;
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_request', 'Invalid JSON body.');
  const out = await saveProjectAuth(ctx.db, ctx.user, project, body);
  return out.response || Response.json({ auth: out.auth });
}

export async function DELETE(request, { params }) {
  const { ctx, project, response } = await load(request, params);
  if (response) return response;
  const { error } = await ctx.db.from('project_auth').delete().eq('project_id', project.id).eq('user_id', ctx.user.id);
  if (error) return dbFailure(error, 'delete project auth');
  return Response.json({ ok: true });
}
