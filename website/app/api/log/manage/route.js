// Owner routes (signed in).
//   GET  /api/log/manage[?workspace=<id>]      a workspace's changelogs (the personal one by default)
//   POST /api/log/manage  { projectId }        publish a project (unlisted)
// The browser proxy allows GET and POST only, so every change is a POST.

import { failure, db, requireUser } from '../../../../lib/changelog/http.js';
import { createLog, listOwnerLogs } from '../../../../lib/changelog/publish.js';
import { resolveWorkspace } from '../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const noStore = { 'cache-control': 'no-store' };

export async function GET(request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  try {
    const ws = await resolveWorkspace(db(), user, new URL(request.url).searchParams.get('workspace'));
    if (ws instanceof Response) return ws;
    return Response.json({ logs: await listOwnerLogs(db(), ws.workspaceId), role: ws.role }, { headers: noStore });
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
    return Response.json({ log: await createLog(db(), user.id, body.projectId) }, { headers: noStore });
  } catch (err) {
    return failure(err);
  }
}
