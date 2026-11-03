// GET  /api/vault/projects  your projects, each with its newest snapshot, plus your plan's limits
// POST /api/vault/projects  { name?, root_url } start a project (no credit spent)

import { assertPublicUrl } from '../../../../lib/vault/guard.js';
import {
  SNAPSHOT_LIST_COLUMNS, createProjectRow, dbFailure, fail, hostOf, readLimits, requireUser,
} from '../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  const [projects, snaps, limits] = await Promise.all([
    db.from('projects').select('id, name, root_url, created_at').eq('user_id', user.id).order('created_at', { ascending: true }),
    db.from('snapshots').select(SNAPSHOT_LIST_COLUMNS).eq('user_id', user.id).order('created_at', { ascending: false }).limit(1000),
    readLimits(db, user),
  ]);
  if (projects.error) return dbFailure(projects.error, 'list projects');
  if (snaps.error) return dbFailure(snaps.error, 'list snapshots');

  const byProject = new Map();
  for (const s of snaps.data) {
    const entry = byProject.get(s.project_id) || { count: 0, latest: s };
    entry.count += 1;
    byProject.set(s.project_id, entry);
  }
  return Response.json({
    limits,
    projects: projects.data.map((p) => ({
      ...p,
      snapshot_count: byProject.get(p.id)?.count || 0,
      latest: byProject.get(p.id)?.latest || null,
    })),
  });
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }

  const check = await assertPublicUrl(body?.root_url);
  if (!check.ok) return fail(check.status || 400, 'bad_url', check.reason || 'That URL cannot be read.');
  const name = String(body?.name || '').trim().slice(0, 80) || hostOf(check.url);

  const made = await createProjectRow(auth.db, auth.user, { name, root_url: check.url });
  if (made.response) return made.response;
  return Response.json({ id: made.id, name, root_url: check.url }, { status: 201 });
}
