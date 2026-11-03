// Server-side Vault logic shared by the API routes: who is calling, how a SQL
// refusal becomes an HTTP answer, and the save flow (design -> canonical
// snapshot -> save_snapshot -> files on disk).

import { createHash } from 'node:crypto';
import { accountsConfigured, adminClient, getUser } from '../account.js';
import { toSnapshot } from '../../../src/snapshot/index.js';
import { buildBundle } from './bundle.js';
import { writeSnapshotFiles } from './files.js';
import { projectAccess, snapshotAccess } from '../workspace/access.js';
import { mapWorkspaceError } from '../workspace/errors.js';
import { enrichStack } from '../stack-xray/probe.js';
import { docsExtras } from '../dssite/extras.js';
import { refreshProjectSites } from '../dssite/service.js';
import { deepAllowed } from '../deep.js';
import { stripStackForFree } from '../stack-xray/view.js';

export const MAX_SNAPSHOT_BYTES = 64 * 1024;
export const VIEWPORT = { w: 1440, h: 900 };

export function fail(status, code, error) {
  return Response.json({ error, code }, { status });
}

// { user, db } for a signed-in caller, or a Response to send back.
export async function requireUser(request) {
  if (!accountsConfigured()) return fail(503, 'accounts_unavailable', 'The Vault is unavailable right now. Try again soon.');
  const user = await getUser(request);
  if (!user) return fail(401, 'sign_in', 'Sign in to use your projects.');
  return { user, db: adminClient() };
}

// The plain messages are the exceptions raised by the SQL functions.
const SQL_REFUSALS = {
  project_limit: [402, 'project_limit', 'Your plan has all the projects it allows. Upgrade for more, or open an existing one.'],
  project_full: [409, 'project_full', 'This project is full and every snapshot in it is pinned. Unpin one to make room.'],
  project_readonly: [403, 'project_readonly', 'This project is read-only on your current plan. Upgrade to add to it.'],
  project_not_found: [404, 'not_found', 'Project not found.'],
};

// A Response for a database error, or null when it is not one we know.
export function sqlRefusal(error) {
  if (!error) return null;
  const hit = SQL_REFUSALS[String(error.message || '').trim()] || mapWorkspaceError(error);
  if (hit) return fail(...hit);
  if (error.code === '23505') return fail(409, 'project_exists', 'There is already a project with that name in this workspace.');
  return null;
}

export function dbFailure(error, what) {
  console.error(`[vault] ${what} failed`, error?.message);
  return fail(500, 'vault_error', 'Something went wrong with the Vault. Try again in a minute.');
}

// Keys sorted, so equal data always serialises to the same string.
export function stableStringify(v) {
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stableStringify(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}

// Hash of what was captured, not when: capturedAt is left out so two reads of
// an unchanged site hash the same.
export function contentHash(data) {
  const { capturedAt, stackEvidence, ...rest } = data;
  return createHash('sha256').update(stableStringify(rest)).digest('hex');
}

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return String(url || '').slice(0, 80);
  }
}

// A snapshot row without its data, plus the bits of data the lists show.
export const SNAPSHOT_LIST_COLUMNS =
  'id, project_id, url, source, label, pinned, is_baseline, has_screenshot, has_bundle, content_hash, created_at, roles:data->roles, scores:data->scores';

// workspace_id is optional: without it the project goes in the user's personal workspace.
export async function createProjectRow(db, user, { name, root_url, workspace_id = null }) {
  const { data, error } = await db.rpc('create_project', {
    p_user: user.id, p_name: name, p_root_url: root_url, p_workspace: workspace_id,
  });
  if (error) return { response: sqlRefusal(error) || dbFailure(error, 'create_project') };
  return { id: data };
}

// Save a read as a snapshot of `project`. Returns { snapshot, duplicate } or { response }.
// An unchanged read (same content hash as the project's newest snapshot of
// that page) is not stored again.
export async function saveDesign({ db, user, project, url, design, source = 'manual', runId = null, label = null }) {
  await enrichStack(design, url);   // settle stack versions from the site's own manifests (guarded, best effort)
  const data = toSnapshot(design, { url, viewport: VIEWPORT });
  const size = Buffer.byteLength(JSON.stringify(data));
  if (size > MAX_SNAPSHOT_BYTES) return { response: fail(413, 'snapshot_too_large', 'This read is too large to save as a snapshot.') };
  const hash = contentHash(data);

  const { data: latest, error: latestErr } = await db
    .from('snapshots')
    .select(SNAPSHOT_LIST_COLUMNS)
    .eq('project_id', project.id).eq('url', url)
    .order('created_at', { ascending: false }).limit(1);
  if (latestErr) return { response: dbFailure(latestErr, 'latest snapshot') };
  if (latest?.[0]?.content_hash === hash) return { snapshot: latest[0], duplicate: true };

  const { data: id, error } = await db.rpc('save_snapshot', {
    p_user: user.id, p_project: project.id, p_url: url, p_source: source,
    p_engine: String(data.engine || 'unknown'), p_data: data, p_hash: hash, p_run: runId ?? null,
  });
  if (error) return { response: sqlRefusal(error) || dbFailure(error, 'save_snapshot') };

  // Files are best effort: a failed write leaves the snapshot, shown as expired.
  let flags = { has_screenshot: false, has_bundle: false };
  try {
    flags = await writeSnapshotFiles(id, { shot: design?.meta?.viewportShot, bundle: buildBundle(design) });
  } catch (err) {
    console.error('[vault] writing snapshot files failed', err?.message);
  }
  if (label || flags.has_screenshot || flags.has_bundle) {
    const { error: upErr } = await db.from('snapshots').update({ ...flags, ...(label && { label }) }).eq('id', id);
    if (upErr) console.error('[vault] snapshot flags failed', upErr.message);
  }

  // A hosted docs site for this project picks up the new snapshot (never throws).
  await refreshProjectSites(db, { projectId: project.id, snapshotId: id, data, extras: docsExtras(design), source: 'manual' });

  const { data: row } = await db.from('snapshots').select(SNAPSHOT_LIST_COLUMNS).eq('id', id).single();
  return { snapshot: row || { id, ...flags }, duplicate: false };
}

// A project the user can read through any workspace role, or null. Routes that
// write use projectAccess(db, user, id, 'snapshot.save') (and so on) directly,
// which says whether it was missing or only forbidden.
export async function ownedProject(db, user, id) {
  const got = await projectAccess(db, user, id);
  return got instanceof Response ? null : { ...got.project, role: got.role };
}

// A snapshot (with its data) in a workspace the user belongs to, or null.
export async function ownedSnapshot(db, user, id) {
  const got = await snapshotAccess(db, user, id);
  return got instanceof Response ? null : got.snapshot;
}

export async function readLimits(db, user, workspaceId = null) {
  const { data } = await db.rpc('vault_limits', { p_user: user.id, p_workspace: workspaceId });
  return data || null;
}

// A snapshot as the caller's plan may see it. Stack versions, how they were
// read and the evidence are Pro (see /api/vault/stack); every route that hands
// out a whole snapshot goes through this so the line is drawn in one place.
// `limits` can be passed when the route has already read them.
export async function snapshotForPlan(db, user, snapshot, limits) {
  if (!snapshot?.data) return snapshot;
  const l = limits !== undefined ? limits : await readLimits(db, user, snapshot.workspace_id ?? null);
  return deepAllowed(l) ? snapshot : stripStackForFree(snapshot);
}
