// GET    /api/vault/systems/:id   the system row, its snapshot copy, and the project's snapshots (to diff against)
// POST   /api/vault/systems/:id   { name?, params?, snapshot_id? }  save changes (re-based on another snapshot if given)
// DELETE /api/vault/systems/:id

import { dbFailure, fail, readLimits, requireUser } from '../../../../../lib/vault/core.js';
import { projectAccess, snapshotAccess } from '../../../../../lib/workspace/access.js';
import { isUuid } from '../../../../../lib/vault/files.js';
import { SYSTEM_COLUMNS, cleanName, cleanParams, computeSystem, systemsAllowed } from '../../../../../lib/systems/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PRO_MESSAGE = 'Token systems are part of Pro. The same rebuild runs free in the CLI: npx designlang rebuild <url>.';

async function load(db, user, id, action) {
  if (!isUuid(id)) return fail(404, 'not_found', 'System not found.');
  const { data: row } = await db.from('systems').select(SYSTEM_COLUMNS).eq('id', id).maybeSingle();
  if (!row) return fail(404, 'not_found', 'System not found.');
  const access = await projectAccess(db, user, row.project_id, action);
  if (access instanceof Response) return access;
  return { row, project: access.project, role: access.role };
}

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const got = await load(auth.db, auth.user, id, 'workspace.view');
  if (got instanceof Response) return got;

  const limits = await readLimits(auth.db, auth.user);
  if (!systemsAllowed(limits)) return fail(402, 'pro_required', PRO_MESSAGE);

  const { data: snapshots } = await auth.db.from('snapshots').select('id, label, url, created_at')
    .eq('project_id', got.row.project_id).order('created_at', { ascending: false }).limit(30);
  const { snapshot_data, ...row } = got.row;
  return Response.json({ system: row, snapshot: snapshot_data, project: got.project, snapshots: snapshots || [], canEdit: ['owner', 'admin', 'editor'].includes(got.role) });
}

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }

  const got = await load(auth.db, auth.user, id, 'snapshot.save');
  if (got instanceof Response) return got;
  const limits = await readLimits(auth.db, auth.user);
  if (!systemsAllowed(limits)) return fail(402, 'pro_required', PRO_MESSAGE);

  const patch = { updated_at: new Date().toISOString() };
  let snapshotData = got.row.snapshot_data;
  if (body?.snapshot_id) {
    const snap = await snapshotAccess(auth.db, auth.user, String(body.snapshot_id));
    if (snap instanceof Response) return snap;
    if (snap.snapshot.project_id !== got.row.project_id) return fail(400, 'bad_request', 'That snapshot belongs to another project.');
    snapshotData = snap.snapshot.data;
    patch.snapshot_id = snap.snapshot.id;
    patch.snapshot_data = snapshotData;
  }
  if (body && 'name' in body) patch.name = cleanName(body.name, got.row.name);
  const nextParams = body && 'params' in body ? cleanParams(body.params) : got.row.params;
  if (body && 'params' in body) patch.params = nextParams;
  patch.summary = computeSystem(snapshotData, nextParams).summary;

  const { data, error } = await auth.db.from('systems').update(patch).eq('id', id).select('id, project_id, snapshot_id, name, params, summary, updated_at').maybeSingle();
  if (error) {
    if (error.code === '23505') return fail(409, 'system_exists', 'This project already has a system with that name.');
    return dbFailure(error, 'update system');
  }
  if (!data) return fail(404, 'not_found', 'System not found.');
  return Response.json({ system: data });
}

export async function DELETE(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const got = await load(auth.db, auth.user, id, 'snapshot.save');
  if (got instanceof Response) return got;
  const { error } = await auth.db.from('systems').delete().eq('id', id);
  if (error) return dbFailure(error, 'delete system');
  return Response.json({ ok: true });
}
