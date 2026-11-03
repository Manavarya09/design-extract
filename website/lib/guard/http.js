// Shared plumbing for the /api/guard routes: who is calling, in which
// workspace, with which role and plan.

import { requireUser } from '../vault/core.js';
import { resolveWorkspace } from '../workspace/access.js';
import { createGuardStore } from './store.js';

/** Brand Guard actions and the lowest workspace role that may do them. */
export const GUARD_ROLE = { view: 'workspace.view', manage: 'context.keys' }; // context.keys is admin

export async function guardContext(request, { workspace, action = 'view' } = {}) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const requested = workspace ?? new URL(request.url).searchParams.get('workspace');
  const ws = await resolveWorkspace(auth.db, auth.user, requested || null, GUARD_ROLE[action]);
  if (ws instanceof Response) return ws;
  const { data } = await auth.db.rpc('plan_features', { p_user: auth.user.id, p_workspace: ws.workspaceId });
  return { ...auth, workspaceId: ws.workspaceId, role: ws.role, plan: data?.plan || 'free', store: createGuardStore(auth.db) };
}

export async function jsonBody(request) {
  try {
    const b = await request.json();
    return b && typeof b === 'object' ? b : null;
  } catch { return null; }
}

/** The GitHub user id of a Supabase user who signed in with GitHub, else null. */
export function githubUserId(user) {
  const id = (user?.identities || []).find((i) => i.provider === 'github')?.id
    ?? (user?.app_metadata?.provider === 'github' ? user?.user_metadata?.provider_id : null);
  return id != null && /^\d{1,15}$/.test(String(id)) ? Number(id) : null;
}
