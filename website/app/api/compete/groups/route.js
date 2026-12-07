// GET  /api/compete/groups   your watch groups, with their sites and how far along the checks are
// POST /api/compete/groups   { name, mine, competitors: [url, ...] }  make a group (Pro)
//
// A group is "my site + up to 4 competitors". Each site becomes a weekly
// monitor inside one Vault project; the monitor worker does the checking.
// create_compete_group() in Postgres enforces the plan, the group limit and
// the site count under a lock, and undoes everything if any step is refused.

import { assertPublicUrl } from '../../../../lib/vault/guard.js';
import { listGroups } from '../../../../lib/compete/load.js';
import { parseCreateGroup } from '../../../../lib/compete/input.js';
import { dbFailure, fail, ok, requireUser } from '../../../../lib/compete/route-helpers.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  try {
    const [groups, limits] = await Promise.all([
      listGroups(auth.db, auth.user.id),
      auth.db.rpc('monitor_limits', { p_user: auth.user.id }),
    ]);
    const row = Array.isArray(limits.data) ? limits.data[0] : limits.data;
    return ok({ groups, plan: row?.plan || 'free', can_watch: (row?.max_monitors ?? 0) > 0 });
  } catch (err) {
    return dbFailure(err, 'list groups');
  }
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  let body;
  try { body = await request.json(); } catch { return fail({ status: 400, code: 'bad_request', error: 'Invalid JSON body.' }); }
  const parsed = parseCreateGroup(body);
  if (!parsed.ok) return fail({ status: 400, code: parsed.code, error: parsed.error });

  // Every address must be a public one. The worker checks again at each run.
  const checks = await Promise.all(parsed.value.sites.map((s) => assertPublicUrl(s.url)));
  const bad = checks.findIndex((c) => !c.ok);
  if (bad !== -1) {
    return fail({ status: checks[bad].status || 400, code: 'bad_url', error: `${new URL(parsed.value.sites[bad].url).hostname}: ${checks[bad].reason || 'that address cannot be watched.'}` });
  }
  const sites = parsed.value.sites.map((s, i) => ({ url: checks[i].url, role: s.role }));
  if (new Set(sites.map((s) => s.url)).size !== sites.length) {
    return fail({ status: 400, code: 'bad_sites', error: 'Each site can only be in a group once.' });
  }

  const { data, error } = await auth.db.rpc('create_compete_group', { p_user: auth.user.id, p_name: parsed.value.name, p_sites: sites });
  if (error) return dbFailure(error, 'create group');
  return ok({ id: data, name: parsed.value.name }, 201);
}
