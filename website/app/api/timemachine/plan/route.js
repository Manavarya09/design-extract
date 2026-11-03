// POST /api/timemachine/plan  { url, max?, cadence?, from?, to? }
// What a history of this page would read, and what it would cost. Spends
// nothing: it looks the page up in the Wayback Machine's index and samples it.

import { assertPublicUrl } from '../../../../lib/vault/guard.js';
import { fail, readLimits, requireUser } from '../../../../lib/vault/core.js';
import { parsePlanBody, planHistory } from '../../../../lib/timemachine/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }
  const parsed = parsePlanBody(body);
  if (!parsed.ok) return fail(400, parsed.code, parsed.error);

  const safe = await assertPublicUrl(parsed.value.target.url);
  if (!safe.ok) return fail(400, 'bad_url', safe.reason || 'That address cannot be read.');

  let plan;
  try {
    plan = await planHistory(parsed.value);
  } catch (err) {
    return fail(err.code === 'archive_busy' ? 429 : 502, err.code || 'archive_down', err.message || 'The archive could not be reached.');
  }
  if (plan.picks.length < 2) {
    return fail(404, 'too_few', plan.total
      ? 'The archive has too few captures of that page to show a history.'
      : 'The archive has no captures of that page.');
  }
  const limits = await readLimits(auth.db, auth.user);
  return Response.json({ ...plan, plan: limits?.plan || 'free', pro: !!limits && limits.plan !== 'free' });
}
