// Input checks and error mapping for the Competitor Watch API. Pure, so
// compete-input.test.js covers them without a server. The address checks that
// need DNS (public hosts only) happen in the routes.

export const MAX_SITES = 5;
export const MAX_GROUPS = 3;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s) => typeof s === 'string' && UUID.test(s);

// 'Example.com' -> 'https://example.com/'. No fragment; a missing scheme is https.
export function normalizeUrl(raw) {
  const text = String(raw ?? '').trim();
  if (!text || text.length > 2000) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (!u.hostname.includes('.')) return null;
    u.hash = '';
    u.username = '';
    u.password = '';
    return u.toString();
  } catch {
    return null;
  }
}

const fail = (error, code = 'bad_request') => ({ ok: false, code, error });

function cleanName(raw) {
  return String(raw ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * POST /api/compete/groups  { name, mine: url, competitors: [url, ...] }
 * -> { ok, value: { name, sites: [{ url, role }] } } | { ok: false, code, error }
 */
export function parseCreateGroup(body) {
  if (!body || typeof body !== 'object') return fail('Send a JSON body.');
  const name = cleanName(body.name);
  if (!name) return fail('Give the group a name.', 'bad_name');
  if (name.length > 60) return fail('Group names are 60 characters at most.', 'bad_name');

  const mine = normalizeUrl(body.mine);
  if (!mine) return fail('Enter your own site, like example.com.', 'bad_url');
  const list = Array.isArray(body.competitors) ? body.competitors : [];
  const competitors = [];
  for (const raw of list) {
    if (String(raw ?? '').trim() === '') continue;
    const url = normalizeUrl(raw);
    if (!url) return fail(`"${String(raw).slice(0, 60)}" is not a website address.`, 'bad_url');
    competitors.push(url);
  }
  if (competitors.length < 1) return fail('Add at least one competitor.', 'bad_sites');
  if (competitors.length > MAX_SITES - 1) return fail(`A group holds ${MAX_SITES} sites: yours and up to ${MAX_SITES - 1} competitors.`, 'bad_sites');

  const all = [mine, ...competitors];
  if (new Set(all).size !== all.length) return fail('Each site can only be in a group once.', 'bad_sites');
  return { ok: true, value: { name, sites: all.map((url, i) => ({ url, role: i === 0 ? 'mine' : 'competitor' })) } };
}

/**
 * PATCH /api/compete/groups/:id
 *   { name?, digest_enabled?, add_competitor?: url, remove_site?: uuid }
 */
export function parseUpdateGroup(body) {
  if (!body || typeof body !== 'object') return fail('Send a JSON body.');
  const v = {};
  if (body.name !== undefined) {
    const name = cleanName(body.name);
    if (!name || name.length > 60) return fail('Group names are 1 to 60 characters.', 'bad_name');
    v.name = name;
  }
  if (body.digest_enabled !== undefined) {
    if (typeof body.digest_enabled !== 'boolean') return fail('digest_enabled must be true or false.');
    v.digestEnabled = body.digest_enabled;
  }
  if (body.add_competitor !== undefined) {
    const url = normalizeUrl(body.add_competitor);
    if (!url) return fail('That is not a website address.', 'bad_url');
    v.addCompetitor = url;
  }
  if (body.remove_site !== undefined) {
    if (!isUuid(body.remove_site)) return fail('Unknown site.');
    v.removeSite = body.remove_site;
  }
  if (!Object.keys(v).length) return fail('Nothing to change.');
  return { ok: true, value: v };
}

/**
 * A Postgres error message from the compete functions (or the monitor and
 * project functions they call) -> an HTTP answer.
 */
export function mapCompeteError(err) {
  const m = String(err?.message || err || '');
  const has = (k) => m.includes(k);
  if (has('monitor_limit')) {
    return { status: 402, code: 'subscribe', error: 'Competitor Watch is part of Pro. Each site in a group is a weekly monitor.' };
  }
  if (has('project_limit')) return { status: 402, code: 'project_limit', error: 'Your plan has all the projects it allows. A watch group uses one.' };
  if (has('group_limit')) return { status: 409, code: 'group_limit', error: `You can keep ${MAX_GROUPS} watch groups. Delete one to make another.` };
  if (has('interval_too_short')) return { status: 400, code: 'interval_too_short', error: 'Your plan checks less often than weekly.' };
  if (has('bad_name')) return { status: 400, code: 'bad_name', error: 'Group names are 1 to 60 characters.' };
  if (has('bad_sites')) return { status: 400, code: 'bad_sites', error: 'A group needs your site and 1 to 4 competitors, each address once.' };
  if (has('group_not_found') || has('site_not_found')) return { status: 404, code: 'not_found', error: 'That was not found.' };
  if (has('projects_user_name') || has('compete_groups_user_name') || has('duplicate key')) {
    return { status: 409, code: 'name_taken', error: 'You already have a group or project with that name.' };
  }
  return { status: 500, code: 'server_error', error: 'Something went wrong. Try again in a minute.' };
}
