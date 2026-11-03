// GET /api/v1/projects   your projects

import { authenticateApi, apiJson } from '../../../../lib/agency/service.js';
import { dbFailure } from '../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const ctx = await authenticateApi(request);
  if (ctx instanceof Response) return ctx;
  const { data, error } = await ctx.db.from('projects').select('id, name, root_url, created_at')
    .eq('user_id', ctx.user.id).order('created_at', { ascending: false }).limit(200);
  if (error) return dbFailure(error, 'api projects');
  return apiJson({ projects: data }, ctx);
}
