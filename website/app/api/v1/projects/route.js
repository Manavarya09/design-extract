// GET /api/v1/projects   projects in every workspace you belong to

import { authenticateApi, apiJson } from '../../../../lib/agency/service.js';
import { dbFailure } from '../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const ctx = await authenticateApi(request);
  if (ctx instanceof Response) return ctx;
  const { data: members, error: mErr } = await ctx.db.from('workspace_members').select('workspace_id').eq('user_id', ctx.user.id);
  if (mErr) return dbFailure(mErr, 'api workspaces');
  const ws = (members || []).map((m) => m.workspace_id);
  if (!ws.length) return apiJson({ projects: [] }, ctx);
  const { data, error } = await ctx.db.from('projects').select('id, name, root_url, created_at, workspace_id')
    .in('workspace_id', ws).order('created_at', { ascending: false }).limit(200);
  if (error) return dbFailure(error, 'api projects');
  return apiJson({ projects: data }, ctx);
}
