// POST /api/vault/snapshots
//   { hash, project_id, label? }          save a read you already ran into a project
//   { hash, project: { name, root_url } } ... or into a new project
// `hash` is the permalink hash the extract stream sends. The server builds the
// snapshot from its cached design, so no credit is spent and the client never
// sends design data.

import { getCachedByHash } from '../../../../lib/cache.js';
import {
  createProjectRow, fail, hostOf, requireUser, saveDesign,
} from '../../../../lib/vault/core.js';
import { projectAccess, resolveWorkspace } from '../../../../lib/workspace/access.js';
import { assertPublicUrl } from '../../../../lib/vault/guard.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }

  const cached = await getCachedByHash(String(body?.hash || ''));
  if (!cached) {
    return fail(410, 'expired', 'That read has expired. Run the site again, then save it.');
  }
  const url = cached.design?.meta?.url;
  const check = await assertPublicUrl(url);
  if (!check.ok) return fail(400, 'bad_url', 'That read is not for a public page.');

  let project;
  if (body?.project_id) {
    const access = await projectAccess(db, user, String(body.project_id), 'snapshot.save');
    if (access instanceof Response) return access;
    project = access.project;
  } else if (body?.project) {
    const name = String(body.project.name || '').trim().slice(0, 80) || hostOf(check.url);
    const rootCheck = await assertPublicUrl(body.project.root_url || check.url);
    if (!rootCheck.ok) return fail(400, 'bad_url', rootCheck.reason || 'That URL cannot be read.');
    const ws = await resolveWorkspace(db, user, body.project.workspace_id, 'project.create');
    if (ws instanceof Response) return ws;
    const made = await createProjectRow(db, user, { name, root_url: rootCheck.url, workspace_id: ws.workspaceId });
    if (made.response) return made.response;
    project = { id: made.id, name, root_url: rootCheck.url };
  } else {
    return fail(400, 'bad_request', 'Say which project to save to.');
  }

  const label = body?.label ? String(body.label).slice(0, 80) : null;
  const saved = await saveDesign({ db, user, project, url: check.url, design: cached.design, label });
  if (saved.response) return saved.response;
  return Response.json({ project, snapshot: saved.snapshot, duplicate: saved.duplicate }, { status: saved.duplicate ? 200 : 201 });
}
