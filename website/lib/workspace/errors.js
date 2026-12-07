// How the workspace SQL functions' exceptions become HTTP answers.
// The message of a raised exception is the key.

const REFUSALS = {
  forbidden: [403, 'forbidden', 'Your role in this workspace does not allow that.'],
  workspace_not_found: [404, 'not_found', 'Workspace not found.'],
  member_not_found: [404, 'not_found', 'That person is not in this workspace.'],
  comment_not_found: [404, 'not_found', 'Comment not found.'],
  snapshot_not_found: [404, 'not_found', 'Snapshot not found.'],
  parent_not_found: [404, 'not_found', 'The comment you are replying to was not found.'],
  personal_workspace: [409, 'personal_workspace', 'Your personal workspace is just for you. Create a team workspace to work with others.'],
  seat_limit: [402, 'seat_limit', 'This workspace has used all its seats. Upgrade the plan, or revoke an open invite.'],
  already_member: [409, 'already_member', 'That person is already in this workspace.'],
  invite_invalid: [410, 'invite_invalid', 'This invite is no longer valid. Ask for a new one.'],
  invite_expired: [410, 'invite_expired', 'This invite has expired. Ask for a new one.'],
  email_mismatch: [403, 'email_mismatch', 'This invite was sent to a different email address. Sign in with that one.'],
  bad_role: [400, 'bad_request', 'Unknown role.'],
  workspace_limit: [409, 'workspace_limit', 'You own as many team workspaces as are allowed.'],
  subscription_active: [409, 'subscription_active', 'Cancel the subscription first, then delete the workspace once it has ended.'],
  owner_cannot_leave: [409, 'owner_cannot_leave', 'Hand the workspace to someone else before you leave it.'],
};

// [status, code, message] for a Postgres error, or null when it is not one of ours.
export function mapWorkspaceError(error) {
  const key = String(error?.message ?? error ?? '').trim();
  return REFUSALS[key] || null;
}

export function workspaceFailure(error) {
  const hit = mapWorkspaceError(error);
  if (!hit) return null;
  const [status, code, message] = hit;
  return Response.json({ error: message, code }, { status });
}
