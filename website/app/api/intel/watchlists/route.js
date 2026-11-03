// GET  /api/intel/watchlists   watchlists in every workspace you belong to, with their sites and limits
// POST /api/intel/watchlists   { name, workspace_id?, own?, competitors: [url] }  make one (Pro, Team, Agency)
//
// Each competitor is checked daily by the worker (claim_intel_jobs). The plan
// caps are enforced in Postgres (create_intel_watchlist, add_intel_site) under
// a workspace lock. Not paid in credits.

import { assertPublicUrl } from '../../../../lib/vault/guard.js';
import { fail, ok, requireUser } from '../../../../lib/compete/route-helpers.js';
import { competitorView, mapIntelError, memberWorkspaces, parseCreateWatchlist } from '../../../../lib/intel/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const dbFail = (err, what) => {
  const m = mapIntelError(err);
  if (m.status >= 500) console.error(`[intel] ${what} failed`, err?.message);
  return fail(m);
};

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { db, user } = auth;
  try {
    const roles = await memberWorkspaces(db, user.id);
    const ws = [...roles.keys()];
    const [lists, comps, limits] = await Promise.all([
      db.from('intel_watchlists').select('*').in('workspace_id', ws).order('created_at'),
      db.from('intel_competitors').select('*').in('workspace_id', ws).order('created_at'),
      Promise.all(ws.map(async (id) => [id, (await db.rpc('intel_limits', { p_ws: id })).data])),
    ]);
    if (lists.error) throw lists.error;
    if (comps.error) throw comps.error;
    return ok({
      watchlists: (lists.data || []).map((w) => ({
        ...w, role: roles.get(w.workspace_id),
        sites: (comps.data || []).filter((c) => c.watchlist_id === w.id).map(competitorView),
      })),
      limits: Object.fromEntries(limits),
    });
  } catch (err) {
    return dbFail(err, 'list watchlists');
  }
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { db, user } = auth;
  let body;
  try { body = await request.json(); } catch { return fail({ status: 400, code: 'bad_request', error: 'Invalid JSON body.' }); }
  const parsed = parseCreateWatchlist(body);
  if (!parsed.ok) return fail({ status: 400, code: parsed.code, error: parsed.error });
  const { name, sites, own } = parsed.value;

  const all = [...(own ? [{ ...own, role: 'own' }] : []), ...sites];
  const checks = await Promise.all(all.map((s) => assertPublicUrl(s.origin)));
  const bad = checks.findIndex((c) => !c.ok);
  if (bad !== -1) return fail({ status: 400, code: 'bad_url', error: `${all[bad].host}: ${checks[bad].reason || 'that address cannot be watched.'}` });

  try {
    const { data: personal } = await db.rpc('ensure_personal_workspace', { p_user: user.id });
    const ws = parsed.value.workspace_id || personal;
    const { data: id, error } = await db.rpc('create_intel_watchlist', { p_user: user.id, p_ws: ws, p_name: name });
    if (error) return dbFail(error, 'create watchlist');
    const added = [];
    const refused = [];
    for (const s of all) {
      const r = await db.rpc('add_intel_site', { p_user: user.id, p_watchlist: id, p_url: s.origin, p_host: s.host, p_name: null, p_role: s.role });
      if (r.error) refused.push({ host: s.host, ...mapIntelError(r.error) });
      else added.push(s.host);
    }
    return ok({ id, name, added, refused }, 201);
  } catch (err) {
    return dbFail(err, 'create watchlist');
  }
}
