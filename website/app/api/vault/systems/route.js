// GET  /api/vault/systems?project=<id>   the project's saved token systems
// POST /api/vault/systems                { project_id, name?, snapshot_id?, params? }
//
// Token systems are the hosted editor for `designlang rebuild` (Pro). A system
// stores the tuned params and a copy of its snapshot; the computed result is
// rebuilt from them on every read. Saving spends no credits: nothing is read
// from the site.

import { dbFailure, fail, readLimits, requireUser, sqlRefusal } from '../../../../lib/vault/core.js';
import { projectAccess, snapshotAccess } from '../../../../lib/workspace/access.js';
import { LIST_COLUMNS, cleanName, cleanParams, computeSystem, systemsAllowed } from '../../../../lib/systems/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PRO_MESSAGE = 'Token systems are part of Pro. The same rebuild runs free in the CLI: npx designlang rebuild <url>.';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const projectId = new URL(request.url).searchParams.get('project');
  const access = await projectAccess(auth.db, auth.user, projectId);
  if (access instanceof Response) return access;

  const { data, error } = await auth.db.from('system_list').select(LIST_COLUMNS)
    .eq('project_id', access.project.id).order('updated_at', { ascending: false }).limit(50);
  if (error) return dbFailure(error, 'list systems');
  const limits = await readLimits(auth.db, auth.user);
  return Response.json({ systems: data || [], allowed: systemsAllowed(limits), project: { id: access.project.id, name: access.project.name } });
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }

  const limits = await readLimits(db, user);
  if (!systemsAllowed(limits)) return fail(402, 'pro_required', PRO_MESSAGE);

  const access = await projectAccess(db, user, String(body?.project_id || ''), 'snapshot.save');
  if (access instanceof Response) return access;
  const project = access.project;

  let snapshot;
  if (body?.snapshot_id) {
    const got = await snapshotAccess(db, user, String(body.snapshot_id));
    if (got instanceof Response) return got;
    if (got.snapshot.project_id !== project.id) return fail(400, 'bad_request', 'That snapshot belongs to another project.');
    snapshot = got.snapshot;
  } else {
    const { data, error } = await db.from('snapshots').select('id, data, url')
      .eq('project_id', project.id).order('created_at', { ascending: false }).limit(1);
    if (error) return dbFailure(error, 'latest snapshot');
    snapshot = data?.[0];
  }
  if (!snapshot?.data) return fail(409, 'no_snapshot', 'Save a read of the site to this project first, then build a system from it.');

  const params = cleanParams(body?.params);
  const name = cleanName(body?.name);
  const { summary } = computeSystem(snapshot.data, params);

  const { data: id, error } = await db.rpc('create_system', {
    p_user: user.id, p_project: project.id, p_snapshot: snapshot.id, p_name: name,
    p_params: params, p_data: snapshot.data, p_summary: summary,
  });
  if (error) {
    const msg = String(error.message || '').trim();
    if (msg === 'system_not_allowed') return fail(402, 'pro_required', PRO_MESSAGE);
    if (msg === 'system_limit') return fail(409, 'system_limit', 'This project has 25 systems. Delete one to make room.');
    if (error.code === '23505') return fail(409, 'system_exists', 'This project already has a system with that name.');
    return sqlRefusal(error) || dbFailure(error, 'create_system');
  }
  return Response.json({ system: { id, project_id: project.id, snapshot_id: snapshot.id, name, params, summary } }, { status: 201 });
}
