// Invites and comments: the parts of the workspace API with more than one
// step (check the role, call the SQL, send the email). Everything takes the
// Supabase client and the things that touch the world as arguments, so the
// tests can pass fakes.
//
// Each function returns { value } or { error }, where error is a Response (for
// something the caller did wrong) or a database error for rpcFailure().

import { limiter } from '../context/limiter.js';
import { sendEmail as realSendEmail } from '../email.js';
import { snapshotAccess, workspaceRole } from './access.js';
import { commentLink, renderInviteEmail, renderMentionEmail } from './emails.js';
import { hashToken, inviteExpiry, inviteLink, isToken, maskEmail, newInviteToken, normalizeEmail, parseMentions } from './invites.js';
import { invitableRoles } from './permissions.js';
import { fail, siteUrl } from './http.js';

const TARGET_KINDS = ['snapshot', 'token', 'component'];

const respond = (status, code, message) => ({ error: { response: fail(status, code, message) } });

// ---- invites ----

export async function sendInvite(db, user, workspaceId, { email, role }, deps = {}) {
  const { sendEmail = realSendEmail, take = (k, n, w) => limiter.take(k, n, w), now = new Date(), site = siteUrl() } = deps;

  const to = normalizeEmail(email);
  if (!to) return respond(400, 'bad_email', 'Enter a valid email address.');
  const actor = await workspaceRole(db, user.id, workspaceId);
  if (!actor) return respond(404, 'not_found', 'Workspace not found.');
  if (!invitableRoles(actor).includes(role)) {
    return respond(403, 'forbidden', invitableRoles(actor).length
      ? 'You can invite people to a role below your own.'
      : 'Only admins and owners can invite people.');
  }
  // Seats cap how many invites can be open, this caps resend loops.
  const rate = take(`invite:${user.id}`, 30, 3600_000);
  if (!rate.allowed) return respond(429, 'rate_limited', 'Too many invites. Try again in a little while.');

  const token = newInviteToken();
  const expires = inviteExpiry(now);
  const { data: invite, error } = await db.rpc('create_invite', {
    p_user: user.id, p_ws: workspaceId, p_email: to, p_role: role,
    p_token_hash: hashToken(token), p_expires_at: expires.toISOString(),
  });
  if (error) return { error };

  const { data: ws } = await db.from('workspaces').select('name').eq('id', workspaceId).maybeSingle();
  const link = inviteLink(site, token);
  const mail = renderInviteEmail({
    workspaceName: ws?.name || 'a workspace', inviterEmail: user.email, role, link, expiresAt: expires, siteUrl: site,
  });
  const sent = await sendEmail({ to, ...mail });
  return {
    value: {
      invite: { id: invite.id, email: to, role, expires_at: invite.expires_at },
      emailed: !!sent.sent,
      // Without a mail provider the admin has to pass the link on themselves.
      ...(!sent.sent && { link }),
    },
  };
}

export async function resendInvite(db, user, workspaceId, inviteId, deps) {
  const { data: old } = await db.from('workspace_invites').select('email, role, workspace_id, accepted_at, revoked_at')
    .eq('id', inviteId).eq('workspace_id', workspaceId).maybeSingle();
  if (!old || old.accepted_at || old.revoked_at) return respond(404, 'not_found', 'That invite is no longer open.');
  return sendInvite(db, user, workspaceId, { email: old.email, role: old.role }, deps);
}

// What a token's holder sees before signing in. Nothing here is secret enough
// to matter: the workspace name, the role and a masked address.
export async function previewInvite(db, token) {
  if (!isToken(token)) return respond(404, 'invite_invalid', 'This invite link is not valid.');
  const { data: invite } = await db.from('workspace_invites')
    .select('workspace_id, email, role, expires_at, accepted_at, revoked_at')
    .eq('token_hash', hashToken(token)).maybeSingle();
  if (!invite || invite.accepted_at || invite.revoked_at) return respond(410, 'invite_invalid', 'This invite is no longer valid. Ask for a new one.');
  if (new Date(invite.expires_at) <= new Date()) return respond(410, 'invite_expired', 'This invite has expired. Ask for a new one.');
  const { data: ws } = await db.from('workspaces').select('name').eq('id', invite.workspace_id).maybeSingle();
  return { value: { workspace: ws?.name || 'a workspace', role: invite.role, email: maskEmail(invite.email), expires_at: invite.expires_at } };
}

export async function acceptInvite(db, user, token) {
  if (!isToken(token)) return respond(404, 'invite_invalid', 'This invite link is not valid.');
  // The invite goes to an address; only someone who has proved they own it may use it.
  if (!user.email || !user.email_confirmed_at) {
    return respond(403, 'email_unverified', 'Confirm your email address before accepting an invite.');
  }
  const { data, error } = await db.rpc('accept_invite', {
    p_user: user.id, p_email: user.email, p_token_hash: hashToken(token),
  });
  if (error) return { error };
  return { value: data };
}

// ---- comments ----

// Members of a workspace with their emails: [{ user_id, email, role }].
export async function membersWithEmail(db, workspaceId) {
  const { data: members } = await db.from('workspace_members').select('user_id, role').eq('workspace_id', workspaceId);
  const ids = (members || []).map((m) => m.user_id);
  if (!ids.length) return [];
  const { data: profiles } = await db.from('profiles').select('id, email').in('id', ids);
  const email = new Map((profiles || []).map((p) => [p.id, p.email]));
  return members.map((m) => ({ ...m, email: email.get(m.user_id) || null }));
}

function excerpt(body) {
  return body.length > 300 ? `${body.slice(0, 297)}...` : body;
}

async function notifyMentions(db, { comment, mentionIds, author, members, projectName, workspaceName, target }, { sendEmail, site }) {
  const byId = new Map(members.map((m) => [m.user_id, m.email]));
  const results = [];
  for (const id of mentionIds) {
    const to = byId.get(id);
    if (!to || id === author.id) continue;
    const mail = renderMentionEmail({
      authorEmail: author.email, workspaceName, projectName, target, excerpt: excerpt(comment.body), siteUrl: site,
      link: commentLink(site, { projectId: comment.project_id, snapshotId: comment.snapshot_id, commentId: comment.id }),
    });
    results.push(await sendEmail({ to, ...mail }));
  }
  return results;
}

function targetLabel(kind, key) {
  if (kind === 'token') return `the ${key} token`;
  if (kind === 'component') return `the ${key} component`;
  return null;
}

/**
 * Add a comment (or a reply) on a snapshot, a token of it or a component of it.
 * @mentions of members are saved on the comment and emailed.
 */
export async function postComment(db, user, input, deps = {}) {
  const { sendEmail = realSendEmail, site = siteUrl() } = deps;
  const body = String(input.body ?? '').trim();
  if (!body || body.length > 4000) return respond(400, 'bad_request', 'A comment is 1 to 4000 characters.');
  const kind = input.kind || 'snapshot';
  if (!TARGET_KINDS.includes(kind)) return respond(400, 'bad_request', 'Comment on a snapshot, a token or a component.');
  const key = kind === 'snapshot' ? null : String(input.key ?? '').trim().slice(0, 200);
  if (kind !== 'snapshot' && !key) return respond(400, 'bad_request', 'Say which token or component the comment is about.');

  const access = await snapshotAccess(db, user, input.snapshot_id, 'comment.write', 'id, project_id, workspace_id');
  if (access instanceof Response) return { error: { response: access } };
  const { snapshot } = access;

  const members = await membersWithEmail(db, snapshot.workspace_id);
  const mentionIds = parseMentions(body, members, user.id);

  const { data: comment, error } = await db.rpc('add_comment', {
    p_user: user.id, p_snapshot: snapshot.id, p_kind: kind, p_key: key, p_body: body,
    p_parent: input.parent_id || null, p_mentions: mentionIds,
  });
  if (error) return { error };

  const [{ data: project }, { data: ws }] = await Promise.all([
    db.from('projects').select('name').eq('id', snapshot.project_id).maybeSingle(),
    db.from('workspaces').select('name').eq('id', snapshot.workspace_id).maybeSingle(),
  ]);
  await notifyMentions(db, {
    comment, mentionIds: comment.mentions || [], author: user, members,
    projectName: project?.name || 'a project', workspaceName: ws?.name || 'a workspace',
    target: targetLabel(comment.target_kind, comment.target_key),
  }, { sendEmail, site });
  return { value: { comment } };
}

/** Edit your own comment. Only people newly mentioned are emailed. */
export async function changeComment(db, user, id, bodyText, deps = {}) {
  const { sendEmail = realSendEmail, site = siteUrl() } = deps;
  const body = String(bodyText ?? '').trim();
  if (!body || body.length > 4000) return respond(400, 'bad_request', 'A comment is 1 to 4000 characters.');

  const { data: before } = await db.from('comments').select('workspace_id, mentions').eq('id', id).maybeSingle();
  if (!before) return respond(404, 'not_found', 'Comment not found.');
  const members = await membersWithEmail(db, before.workspace_id);
  const mentionIds = parseMentions(body, members, user.id);

  const { data: comment, error } = await db.rpc('edit_comment', { p_user: user.id, p_comment: id, p_body: body, p_mentions: mentionIds });
  if (error) return { error };

  const fresh = (comment.mentions || []).filter((m) => !(before.mentions || []).includes(m));
  if (fresh.length) {
    const [{ data: project }, { data: ws }] = await Promise.all([
      db.from('projects').select('name').eq('id', comment.project_id).maybeSingle(),
      db.from('workspaces').select('name').eq('id', comment.workspace_id).maybeSingle(),
    ]);
    await notifyMentions(db, {
      comment, mentionIds: fresh, author: user, members,
      projectName: project?.name || 'a project', workspaceName: ws?.name || 'a workspace',
      target: targetLabel(comment.target_kind, comment.target_key),
    }, { sendEmail, site });
  }
  return { value: { comment } };
}
