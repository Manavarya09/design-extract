// Who may touch what, for the API routes. The service-role client bypasses
// row-level security, so every route that reads or writes workspace data goes
// through here first. The SQL functions check roles again on writes.

import { can, roleRank } from './permissions.js';
import { isUuid } from '../vault/files.js';

function fail(status, code, error) {
  return Response.json({ error, code }, { status });
}

export const denied = {
  not_found: () => fail(404, 'not_found', 'Not found.'),
  forbidden: () => fail(403, 'forbidden', 'Your role in this workspace does not allow that.'),
};

// The user's role in a workspace, or null.
export async function workspaceRole(db, userId, workspaceId) {
  if (!userId || !isUuid(workspaceId)) return null;
  const { data } = await db.from('workspace_members').select('role')
    .eq('workspace_id', workspaceId).eq('user_id', userId).maybeSingle();
  return data?.role || null;
}

// The workspace a request is about: the one it names (the user must be a
// member), or their personal workspace. { workspaceId, role } or a Response.
export async function resolveWorkspace(db, user, requested, action = 'workspace.view') {
  if (requested) {
    const role = await workspaceRole(db, user.id, String(requested));
    if (!role) return denied.not_found();
    if (!can(role, action)) return denied.forbidden();
    return { workspaceId: String(requested), role };
  }
  const { data, error } = await db.rpc('ensure_personal_workspace', { p_user: user.id });
  if (error || !data) return fail(503, 'accounts_unavailable', 'Could not open your workspace. Try again in a minute.');
  return { workspaceId: data, role: 'owner' };
}

// A project the user can reach, with their role: { project, role }, or a
// Response (404 when they are not in its workspace, 403 when their role is too low).
export async function projectAccess(db, user, projectId, action = 'workspace.view') {
  if (!isUuid(projectId)) return denied.not_found();
  const { data: project } = await db.from('projects')
    .select('id, name, root_url, created_at, workspace_id').eq('id', projectId).maybeSingle();
  if (!project) return denied.not_found();
  const role = await workspaceRole(db, user.id, project.workspace_id);
  if (!role) return denied.not_found();
  if (!can(role, action)) return denied.forbidden();
  return { project, role };
}

// The same for a snapshot (with its data unless `columns` says otherwise).
export async function snapshotAccess(db, user, snapshotId, action = 'workspace.view', columns) {
  if (!isUuid(snapshotId)) return denied.not_found();
  const { data: snapshot } = await db.from('snapshots')
    .select(columns || 'id, project_id, workspace_id, url, source, label, pinned, is_baseline, has_screenshot, has_bundle, created_at, data')
    .eq('id', snapshotId).maybeSingle();
  if (!snapshot) return denied.not_found();
  const role = await workspaceRole(db, user.id, snapshot.workspace_id);
  if (!role) return denied.not_found();
  if (!can(role, action)) return denied.forbidden();
  return { snapshot, role };
}

export function atLeast(role, min) {
  return roleRank(role) >= roleRank(min);
}
