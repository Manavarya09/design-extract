// Owner routes (signed in).
//   GET  /api/ds/manage[?workspace=<id>]      a workspace's docs sites (the personal one by default)
//   GET  /api/ds/manage?project=<id>          one project's docs site (or none), for the builder
//   POST /api/ds/manage  { projectId }        publish a project's docs site (unlisted)
// The browser proxy allows GET and POST only, so every change is a POST.

import { db, failure, requireUser } from '../../../../lib/dssite/http.js';
import { createSite, getProjectSite, listOwnerSites } from '../../../../lib/dssite/service.js';
import { resolveWorkspace } from '../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const noStore = { 'cache-control': 'no-store' };

export async function GET(request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const projectId = new URL(request.url).searchParams.get('project');
  try {
    if (projectId) return Response.json(await getProjectSite(db(), user, projectId), { headers: noStore });
    const ws = await resolveWorkspace(db(), user, new URL(request.url).searchParams.get('workspace'));
    if (ws instanceof Response) return ws;
    return Response.json({ sites: await listOwnerSites(db(), ws.workspaceId), role: ws.role }, { headers: noStore });
  } catch (err) {
    return failure(err);
  }
}

export async function POST(request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const body = await request.json().catch(() => null);
  if (!body || typeof body.projectId !== 'string') {
    return Response.json({ error: 'projectId is required.', code: 'bad_request' }, { status: 400 });
  }
  try {
    return Response.json({ site: await createSite(db(), user.id, body.projectId) }, { headers: noStore });
  } catch (err) {
    return failure(err);
  }
}
