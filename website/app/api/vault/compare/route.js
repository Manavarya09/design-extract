// GET /api/vault/compare?a=<snapshotId>&b=<snapshotId>[&visual=1]
// Diff two of your snapshots (a is before, b is after). With visual=1 the
// screenshots are compared too, when both still exist. Computed on request and
// not stored.

import { annotateDiff, changeKeys, diffSnapshots } from '../../../../../src/snapshot/index.js';
import { diffScreenshots } from '../../../../lib/vault/visual.js';
import { readShot } from '../../../../lib/vault/files.js';
import { fail, ownedSnapshot, requireUser, snapshotForPlan } from '../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const meta = ({ data, ...rest }) => rest;

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(request.url);

  const [rawA, rawB] = await Promise.all([
    ownedSnapshot(auth.db, auth.user, searchParams.get('a')),
    ownedSnapshot(auth.db, auth.user, searchParams.get('b')),
  ]);
  if (!rawA || !rawB) return fail(404, 'not_found', 'One of those snapshots was not found.');
  // Diff what the plan may see, so stack version changes stay Pro too.
  const [a, b] = await Promise.all([rawA, rawB].map((s) => snapshotForPlan(auth.db, auth.user, s)));

  const diff = diffSnapshots(a.data, b.data);
  const out = { a: meta(a), b: meta(b), a_data: a.data, b_data: b.data, diff: annotateDiff(diff), keys: changeKeys(diff), visual: null };

  if (searchParams.get('visual') === '1' && a.has_screenshot && b.has_screenshot) {
    try {
      const [shotA, shotB] = await Promise.all([readShot(a.id), readShot(b.id)]);
      if (shotA && shotB) {
        const v = await diffScreenshots(shotA, shotB);
        out.visual = {
          changedPct: v.changedPct,
          cells: v.cells,
          diffPng: v.diffPng ? `data:image/png;base64,${Buffer.from(v.diffPng).toString('base64')}` : null,
        };
      }
    } catch (err) {
      console.error('[vault] visual diff failed', err?.message);
    }
  }
  return Response.json(out);
}
