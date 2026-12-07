// GET /api/context/figma
//
// Read-only. Bearer context key (the same dlk_ tokens as the MCP endpoint).
//   ?list=1                          the key's project and its snapshots (free of charge)
//   (no query)                       validated DTCG for the snapshot the key serves; 1 call
//   ?system=<id>                     a saved token system (Pro, rebuilt from its settings and
//                                    snapshot copy). Same payload, light plus dark modes.
//   ?snapshot=<id>[&dark=<id>]       a specific snapshot (and a dark-mode capture of the
//                                    same site). Only keys that follow the latest snapshot
//                                    (Pro) may pick; a pinned key serves its pinned snapshot.
//
// The same payload feeds the Figma plugin and the GitHub Action baseline.

import { authenticate } from '../context/service.js';
import { buildFigmaDto } from './figma-dto.js';
import { buildSystem } from '../../../src/rebuild/system.js';
import { toFigmaDto } from '../../../src/rebuild/export.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEADERS = {
  'cache-control': 'no-store',
  // A bearer-token read: nothing ambient to protect, and a Figma plugin runs
  // in an iframe whose origin is "null".
  'access-control-allow-origin': '*',
};
const json = (body, status = 200) => Response.json(body, { status, headers: HEADERS });
const fail = (status, code, error) => json({ error, code }, status);

export async function handleFigma(request, deps) {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { allow: 'GET', ...HEADERS } });
  const params = new URL(request.url).searchParams;
  const listing = params.get('list') === '1';

  const { response, auth } = await authenticate(request, deps, listing ? 0 : 1, { build: false });
  if (response) {
    for (const [k, v] of Object.entries(HEADERS)) response.headers.set(k, v);
    return response;
  }
  const follow = !!auth.follow_latest;

  try {
    if (listing) {
      const [project, snapshots, systems] = await Promise.all([
        deps.store.projectInfo(auth.project_id),
        deps.store.listSnapshots(auth.project_id, 30),
        follow && deps.store.listSystems ? deps.store.listSystems(auth.project_id, 30) : [],
      ]);
      const shown = follow ? snapshots : snapshots.filter((s) => s.id === auth.snapshot_id);
      return json({
        project: { id: auth.project_id, name: project?.name || 'Project', rootUrl: project?.root_url || null },
        serving: follow ? 'latest' : 'pinned',
        canPick: follow,
        snapshots: shown.map((s) => ({ id: s.id, label: s.label || null, createdAt: s.created_at })),
        systems: (systems || []).map((x) => ({ id: x.id, name: x.name, updatedAt: x.updated_at })),
      });
    }

    const systemId = params.get('system');
    if (systemId) {
      if (!UUID.test(systemId)) return fail(400, 'bad_system', 'Invalid system id.');
      if (!follow) return fail(402, 'pro_required', 'Token systems need a token that follows the latest snapshot (Pro).');
      const row = deps.store.loadSystem ? await deps.store.loadSystem({ projectId: auth.project_id, systemId }) : null;
      if (!row) return fail(404, 'no_system', 'That token system is not available in this project.');
      return json(toFigmaDto(buildSystem(row.snapshot_data, row.params), { snapshotId: row.snapshot_id }));
    }

    const wantId = params.get('snapshot');
    const darkId = params.get('dark');
    for (const id of [wantId, darkId]) if (id && !UUID.test(id)) return fail(400, 'bad_snapshot', 'Invalid snapshot id.');
    if (!follow && ((wantId && wantId !== auth.snapshot_id) || darkId)) {
      return fail(402, 'pro_required', 'This token is pinned to one snapshot. A token that follows the latest snapshot (Pro) can pick snapshots and a dark-mode capture.');
    }

    const snap = await deps.store.loadSnapshot({
      projectId: auth.project_id,
      snapshotId: wantId || auth.snapshot_id,
      followLatest: follow && !wantId,
    });
    if (!snap) return fail(404, 'no_snapshot', 'That snapshot is not available. Save one to the project first.');
    const dark = darkId ? await deps.store.loadSnapshot({ projectId: auth.project_id, snapshotId: darkId, followLatest: false }) : null;
    if (darkId && !dark) return fail(404, 'no_snapshot', 'The dark-mode snapshot is not available.');

    return json(buildFigmaDto({ snapshot: snap.data, darkSnapshot: dark?.data || null, info: { snapshotId: snap.id } }));
  } catch (err) {
    console.error('[figma] failed', err?.message);
    return fail(503, 'unavailable', 'Could not load the snapshot. Try again in a minute.');
  }
}
