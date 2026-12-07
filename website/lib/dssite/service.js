// Database layer for hosted docs sites. Every function takes a Supabase client
// (the service-role client on the API server) so tests can pass a fake.
// The caller has already authenticated the user for owner operations.

import { projectAccess, workspaceRole } from '../workspace/access.js';
import { can } from '../workspace/permissions.js';
import { narrateDiff } from '../changelog/narrate.js';
import { instructions, verifyDomain } from '../changelog/verify.js';
import { GateError, accessSecret, gateState, hashPassword, isProtected, passwordProblem, unlock } from './access.js';
import { brandProblem, normalizeBrand } from './brand.js';
import { buildDoc, docHash, withCarriedExtras } from './doc.js';
import { buildDownloads } from './downloads.js';
import { allowedSlugs, hostOf, parseRef, slugFromHost } from './refs.js';
import { newSiteToken, newVerifyToken } from './tokens.js';
import { resolveVersion } from './versions.js';
import { zipSite } from './zip.js';

const SITE_COLUMNS = 'id, workspace_id, project_id, token, slug, title, site_url, host, enabled, listed, brand, password_hash, auto_update, pinned_version, verify_token, verified_at, verified_via, created_at, updated_at';
const MAX_CHANGES = 60;

export class DsError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function botOptOut(host) {
  return (process.env.BOT_OPTOUT_HOSTS || '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean)
    .some((h) => host === h || host.endsWith(`.${h}`));
}

// What the public may see of a site row. Never the token, hash or counters.
export function publicSite(row) {
  const listed = !!row.listed && !!row.verified_at && !!row.slug;
  return {
    id: row.id,
    title: row.title,
    host: row.host,
    site_url: /^https?:\/\//i.test(row.site_url || '') ? row.site_url : null,
    brand: normalizeBrand(row.brand),
    protected: isProtected(row),
    listed,
    slug: listed ? row.slug : null,
    verified: !!row.verified_at,
    pinned_version: row.pinned_version ?? null,
  };
}

export function ownerView(row, versions) {
  return {
    id: row.id,
    project_id: row.project_id,
    title: row.title,
    host: row.host,
    token: row.token,
    slug: row.slug || null,
    suggested_slug: slugFromHost(row.host),
    enabled: row.enabled !== false,
    listed: !!row.listed,
    verified: !!row.verified_at,
    verified_via: row.verified_via || null,
    verification: row.verified_at ? null : instructions(row.host, row.verify_token),
    brand: normalizeBrand(row.brand),
    has_password: isProtected(row),
    auto_update: row.auto_update !== false,
    pinned_version: row.pinned_version ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    ...(versions && { versions }),
  };
}

/* ---- public reads -------------------------------------------------------- */

async function siteByRef(db, ref) {
  const parsed = parseRef(ref);
  if (!parsed) return null;
  let q = db.from('dssites').select(SITE_COLUMNS).eq(parsed.by === 'token' ? 'token' : 'slug', parsed.value).eq('enabled', true);
  // A slug resolves only while the site is listed under it (which needs a verified domain).
  if (parsed.by === 'slug') q = q.eq('listed', true);
  const { data } = await q.maybeSingle();
  if (!data) return null;
  if (parsed.by === 'slug' && !data.verified_at) return null;
  return data;
}

async function versionList(db, siteId, pinned) {
  const { data } = await db.from('dssite_versions').select('n, created_at, source').eq('site_id', siteId)
    .order('n', { ascending: false }).limit(100);
  const list = data || [];
  return pinned == null ? list : list.filter((v) => v.n <= pinned);
}

async function changeList(db, siteId, pinned) {
  let q = db.from('dssite_versions').select('n, created_at, change').eq('site_id', siteId).not('change', 'is', null);
  if (pinned != null) q = q.lte('n', pinned);
  const { data } = await q.order('n', { ascending: false }).limit(MAX_CHANGES);
  return data || [];
}

/**
 * The public view of a site: { site, state: 'locked' } for a protected site
 * without a valid token, otherwise { site, state, versions, version, picked,
 * doc, changes }. Null when the ref is unknown or the site is unpublished.
 */
export async function getPublicSite(db, ref, { n = null, asOf = null, access = null, secret } = {}) {
  const row = await siteByRef(db, ref);
  if (!row) return null;
  const site = publicSite(row);
  const state = gateState(row, access, secret ?? accessSecret());
  if (state === 'locked') return { site, state };

  const versions = await versionList(db, row.id, row.pinned_version);
  const { version, picked } = resolveVersion(versions, { pinned: row.pinned_version, n, asOf });
  if (!version) return { site, state, versions: [], version: null, picked: false, doc: null, changes: [] };
  const { data } = await db.from('dssite_versions').select('doc').eq('site_id', row.id).eq('n', version.n).maybeSingle();
  if (!data) return null;
  return { site, state, versions, version, picked, doc: data.doc, changes: await changeList(db, row.id, row.pinned_version) };
}

/** Try a password for a site. Resolves to { token } or throws GateError. */
export async function unlockSite(db, ref, password, { secret } = {}) {
  const row = await siteByRef(db, ref);
  if (!row) throw new GateError('not_found', 'Not found.', 404);
  return unlock(db, row, password, { secret: secret ?? accessSecret() });
}

/** The downloads for the version a visitor is looking at (same gate as the pages). */
export async function getPublicFiles(db, ref, opts = {}) {
  const found = await getPublicSite(db, ref, opts);
  if (!found) return null;
  if (found.state === 'locked' || !found.doc) return { site: found.site, state: found.state, files: null };
  return { site: found.site, state: found.state, files: buildDownloads(found.doc) };
}

/* ---- owner operations ----------------------------------------------------- */

async function ownedSite(db, userId, id) {
  const { data } = await db.from('dssites').select(SITE_COLUMNS).eq('id', id).maybeSingle();
  if (!data) throw new DsError('not_found', 'Docs site not found.', 404);
  const role = await workspaceRole(db, userId, data.workspace_id);
  if (!role) throw new DsError('not_found', 'Docs site not found.', 404);
  if (!can(role, 'docs.publish')) throw new DsError('forbidden', 'Only admins and owners can change a docs site.', 403);
  return data;
}

export async function listOwnerSites(db, workspaceId) {
  const { data } = await db.from('dssites').select(SITE_COLUMNS).eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false });
  return (data || []).map((r) => ownerView(r));
}

// The docs site of one project (or null), for the builder page. Any member can
// look; only admins can change it, which the response says.
export async function getProjectSite(db, user, projectId) {
  const got = await projectAccess(db, user, projectId);
  if (got instanceof Response) throw new DsError('not_found', 'Project not found.', 404);
  const { data: row } = await db.from('dssites').select(SITE_COLUMNS).eq('project_id', projectId).maybeSingle();
  const canEdit = can(got.role, 'docs.publish');
  return {
    project: { id: got.project.id, name: got.project.name, root_url: got.project.root_url },
    can_edit: canEdit,
    site: row && canEdit ? ownerView(row, await versionList(db, row.id, null)) : null,
    exists: !!row,
  };
}

export async function getOwnerSite(db, userId, id) {
  const row = await ownedSite(db, userId, id);
  return ownerView(row, await versionList(db, row.id, null));
}

// Build a version from the project's newest snapshot (first publish, or "rebuild now").
async function seedFromLatest(db, row, { force = false } = {}) {
  const { data: snap } = await db.from('snapshots').select('id, data, created_at').eq('project_id', row.project_id)
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!snap) return null;
  return addVersion(db, row, { snapshotId: snap.id, data: snap.data, source: force ? 'refresh' : 'manual' });
}

async function latestDoc(db, siteId) {
  const { data } = await db.from('dssite_versions').select('doc').eq('site_id', siteId)
    .order('n', { ascending: false }).limit(1).maybeSingle();
  return data?.doc || null;
}

// Build the document for a snapshot and store it as the next version. Returns
// the version row, or null when nothing changed.
async function addVersion(db, row, { snapshotId, data, source, extras = {}, change = null }) {
  const prev = await latestDoc(db, row.id);
  const doc = withCarriedExtras(buildDoc(data, { title: row.title, extras }), prev);
  const { data: made, error } = await db.rpc('dssite_add_version', {
    p_site: row.id, p_snapshot: snapshotId || null, p_hash: docHash(doc), p_source: source, p_doc: doc, p_change: change,
  });
  if (error) throw error;
  return made || null;
}

export async function createSite(db, userId, projectId) {
  const { data: project } = await db.from('projects').select('id, name, root_url, workspace_id').eq('id', projectId).maybeSingle();
  const role = project ? await workspaceRole(db, userId, project.workspace_id) : null;
  if (!role) throw new DsError('not_found', 'Project not found.', 404);
  if (!can(role, 'docs.publish')) throw new DsError('forbidden', 'Only admins and owners can publish a docs site.', 403);
  const host = hostOf(project.root_url);
  let siteUrl = null;
  try {
    const u = new URL(project.root_url);
    if (u.protocol === 'https:' || u.protocol === 'http:') siteUrl = u.href;
  } catch { /* handled below */ }
  if (!host || !siteUrl) throw new DsError('bad_url', 'The project has no valid site URL.');
  if (botOptOut(host)) throw new DsError('opted_out', 'That site has opted out of being observed and published.', 403);
  // The plan first: a free account should hear that docs sites are Pro, not be
  // sent to spend a run on a snapshot it then can't publish.
  const { data: maxSites, error: maxError } = await db.rpc('dssite_max_for', { p_ws: project.workspace_id });
  if (!maxError && maxSites === 0) throw new DsError('pro_only', 'Hosted docs sites are a Pro feature. Upgrade to publish one.', 402);
  const { count } = await db.from('snapshots').select('id', { count: 'exact', head: true }).eq('project_id', projectId);
  if (count === 0) throw new DsError('no_snapshot', 'Save a snapshot of this site to the project first. The docs are built from it.', 409);

  const { data, error } = await db.rpc('create_dssite', {
    p_user: userId, p_project: projectId, p_title: String(project.name).slice(0, 80), p_site_url: siteUrl,
    p_host: host, p_token: newSiteToken(), p_verify_token: newVerifyToken(),
  });
  if (error) {
    const m = String(error.message || '');
    if (/pro_only/.test(m)) throw new DsError('pro_only', 'Hosted docs sites are a Pro feature. Upgrade to publish one.', 402);
    if (/site_limit/.test(m)) throw new DsError('site_limit', 'Your plan has all the docs sites it allows. Unpublish or delete one, or upgrade for more.', 402);
    if (/project_not_found/.test(m)) throw new DsError('not_found', 'Project not found.', 404);
    if (/forbidden/.test(m)) throw new DsError('forbidden', 'Only admins and owners can publish a docs site.', 403);
    throw error;
  }
  // First build (or a rebuild when re-enabling a site that missed updates).
  await seedFromLatest(db, data);
  return ownerView(data, await versionList(db, data.id, null));
}

/**
 * Change settings. Anything that names the site publicly (a slug, listing)
 * needs a verified domain and the slug derived from that domain.
 */
export async function updateSite(db, userId, id, patch) {
  const row = await ownedSite(db, userId, id);
  const set = {};

  if (typeof patch.title === 'string') {
    const t = patch.title.trim();
    if (!t || t.length > 80) throw new DsError('bad_title', 'Title must be 1 to 80 characters.');
    set.title = t;
  }
  if (patch.brand !== undefined) {
    const problem = brandProblem(patch.brand);
    if (problem) throw new DsError('bad_brand', problem);
    set.brand = normalizeBrand({ ...row.brand, ...patch.brand });
  }
  if (typeof patch.auto_update === 'boolean') set.auto_update = patch.auto_update;
  if (patch.rotate_token === true) set.token = newSiteToken();

  if (patch.password !== undefined) {
    if (patch.password === null || patch.password === '') {
      set.password_hash = null;
      set.fail_count = 0; set.fail_window_start = null; set.locked_until = null;
    } else {
      const problem = passwordProblem(patch.password);
      if (problem) throw new DsError('bad_password', problem);
      set.password_hash = await hashPassword(patch.password);
      set.fail_count = 0; set.fail_window_start = null; set.locked_until = null;
    }
  }

  if (patch.pinned_version !== undefined) {
    if (patch.pinned_version === null) {
      set.pinned_version = null;
    } else {
      const want = Number(patch.pinned_version);
      const { data: v } = Number.isInteger(want)
        ? await db.from('dssite_versions').select('n').eq('site_id', id).eq('n', want).maybeSingle()
        : { data: null };
      if (!v) throw new DsError('bad_version', 'That version does not exist.', 404);
      set.pinned_version = want;
    }
  }

  const wantsSlug = patch.slug !== undefined && patch.slug !== null && patch.slug !== '';
  if (wantsSlug || patch.listed === true) {
    if (row.enabled === false) throw new DsError('unpublished', 'Publish the site again before giving it an address.');
    // The same rule as the database check: no proof, no name.
    if (!row.verified_at) throw new DsError('verify_required', 'Verify your domain before giving this site a public address.', 403);
    const slug = patch.slug || row.slug || slugFromHost(row.host);
    if (!allowedSlugs(row.host).includes(slug)) {
      throw new DsError('bad_slug', `The address must come from your verified domain: ${allowedSlugs(row.host).join(' or ') || 'none is available for this domain'}.`);
    }
    set.slug = slug;
    if (patch.listed === true) set.listed = true;
  }
  if (patch.listed === false) {
    set.listed = false;
    // Anyone who learned the old link while it was listed loses it.
    if (row.listed) set.token = newSiteToken();
  }

  if (!Object.keys(set).length) return ownerView(row, await versionList(db, id, null));
  const { data, error } = await db.from('dssites').update({ ...set, updated_at: new Date().toISOString() }).eq('id', id).select(SITE_COLUMNS).single();
  if (error) {
    if (error.code === '23505') throw new DsError('slug_taken', 'That address is taken.', 409);
    if (error.code === '23514') throw new DsError('verify_required', 'Verify your domain before giving this site a public address.', 403);
    throw error;
  }
  return ownerView(data, await versionList(db, id, null));
}

/** Take the site offline now. Versions are kept so it can be published again. */
export async function unpublishSite(db, userId, id) {
  const row = await ownedSite(db, userId, id);
  const { data, error } = await db.from('dssites').update({
    enabled: false, listed: false, unpublished_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    ...(row.listed && { token: newSiteToken() }),
  }).eq('id', id).select(SITE_COLUMNS).single();
  if (error) throw error;
  return ownerView(data);
}

export async function deleteSite(db, userId, id) {
  await ownedSite(db, userId, id);
  const { error } = await db.from('dssites').delete().eq('id', id);
  if (error) throw error;
}

export async function verifySite(db, userId, id, deps) {
  const row = await ownedSite(db, userId, id);
  if (row.verified_at) return ownerView(row);
  const res = await verifyDomain(row.host, row.verify_token, deps);
  if (!res.ok) {
    throw new DsError('not_verified', 'We could not find the record yet. DNS can take a few minutes; check the name and value and try again.', 422);
  }
  const { data, error } = await db.from('dssites').update({ verified_at: new Date().toISOString(), verified_via: res.via })
    .eq('id', id).select(SITE_COLUMNS).single();
  if (error) throw error;
  return ownerView(data);
}

/** Rebuild from the project's newest snapshot now (a new version if it differs). */
export async function rebuildSite(db, userId, id) {
  const row = await ownedSite(db, userId, id);
  if (!row.enabled) throw new DsError('unpublished', 'Publish the site again first.');
  await seedFromLatest(db, row, { force: true });
  return ownerView(row, await versionList(db, id, null));
}

/** The static ZIP of what visitors see now (or a named version). Owner only. */
export async function exportSite(db, userId, id, { n = null } = {}) {
  const row = await ownedSite(db, userId, id);
  const versions = await versionList(db, id, null);
  const { version } = resolveVersion(versions, { pinned: n == null ? row.pinned_version : null, n });
  // An explicit version that does not exist is an error, not "whatever is current".
  if (n != null && version?.n !== Number(n)) throw new DsError('no_version', 'That version does not exist.', 404);
  if (!version) throw new DsError('no_version', 'This site has no version to export yet.', 409);
  const { data } = await db.from('dssite_versions').select('doc').eq('site_id', id).eq('n', version.n).maybeSingle();
  if (!data) throw new DsError('no_version', 'That version is no longer available.', 404);
  const changes = await changeList(db, id, version.n);
  const zip = await zipSite({
    title: row.title, doc: data.doc, brand: row.brand, version, changes, downloads: buildDownloads(data.doc),
  });
  return { zip, filename: `${slugFromHost(row.host) || 'design-system'}-docs-v${version.n}.zip` };
}

/* ---- auto update --------------------------------------------------------- */

/**
 * The hook for "a new snapshot was saved": adds a version to every enabled,
 * auto-updating docs site of the project. `extras` (voice, icons) come from a
 * full extraction when there is one; a monitor check passes the diff instead,
 * and a confirmed change is narrated into the changelog page. It never throws,
 * so it cannot disturb a save or a monitor check.
 */
export async function refreshProjectSites(db, { projectId, snapshotId, data, extras = {}, source = 'manual', diff = null }) {
  try {
    const { data: sites } = await db.from('dssites').select(SITE_COLUMNS)
      .eq('project_id', projectId).eq('enabled', true).eq('auto_update', true);
    const made = [];
    for (const row of sites || []) {
      const change = source === 'monitor' && diff ? narrateDiff(diff) : null;
      const v = await addVersion(db, row, { snapshotId, data, source, extras, change });
      if (v) made.push(v);
    }
    return made;
  } catch (err) {
    console.warn('[dssite] could not update docs sites:', err?.message || err);
    return [];
  }
}
