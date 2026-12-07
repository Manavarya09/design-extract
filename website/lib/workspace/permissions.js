// Roles and what they may do. The database is the authority (the SQL
// functions in 20261111000200_workspaces.sql raise 'forbidden'); this mirrors
// it so the API can refuse early and the UI can hide what a person can't use.

export const ROLES = ['viewer', 'editor', 'admin', 'owner'];

export const ROLE_LABEL = {
  owner: 'Owner',
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer',
};

export const ROLE_BLURB = {
  owner: 'Everything, including billing and deleting the workspace.',
  admin: 'Manages people, changelogs and Brand Context keys.',
  editor: 'Reads sites, saves snapshots, runs monitors and comments.',
  viewer: 'Read-only access to projects, snapshots and comments.',
};

const RANK = { viewer: 1, editor: 2, admin: 3, owner: 4 };

export function roleRank(role) {
  return RANK[role] || 0;
}

export function isRole(role) {
  return Object.hasOwn(RANK, role);
}

// The lowest role that may do each thing.
export const ACTIONS = {
  'workspace.view': 'viewer',
  'comment.read': 'viewer',
  'project.create': 'editor',
  'snapshot.save': 'editor',
  'snapshot.pin': 'editor',
  'snapshot.baseline': 'editor',
  'credits.spend': 'editor',
  'monitor.manage': 'editor',
  'comment.write': 'editor',
  'comment.resolve': 'editor',
  'share.create': 'editor',
  'log.publish': 'admin',
  'docs.publish': 'admin',            // hosted design-system docs sites
  'context.keys': 'admin',
  'project.auth': 'admin',           // stored crawl credentials (Agency)
  'member.invite': 'admin',
  'member.manage': 'admin',
  'invite.revoke': 'admin',
  'workspace.rename': 'admin',
  'billing.manage': 'owner',
  'owner.transfer': 'owner',
  'workspace.delete': 'owner',
};

export function can(role, action) {
  const need = ACTIONS[action];
  if (!need) throw new Error(`unknown action: ${action}`);
  return roleRank(role) >= roleRank(need);
}

// Roles `actor` may hand out when inviting (strictly below their own, and
// never owner: ownership moves only by transfer).
export function invitableRoles(actor) {
  if (!can(actor, 'member.invite')) return [];
  return ROLES.filter((r) => r !== 'owner' && roleRank(r) < roleRank(actor)).reverse();
}

// May `actor` change `target` (currently `current`) to `next`?
// 'owner' as next is a transfer: the owner only.
export function canChangeRole(actor, current, next, { self = false } = {}) {
  if (self || !isRole(actor) || !isRole(current) || !isRole(next)) return false;
  if (!can(actor, 'member.manage')) return false;
  if (next === 'owner') return actor === 'owner';
  return roleRank(actor) > roleRank(current) && roleRank(actor) > roleRank(next);
}

// May `actor` remove `target`? Leaving is allowed for everyone but the owner.
export function canRemoveMember(actor, target, { self = false } = {}) {
  if (!isRole(actor) || !isRole(target)) return false;
  if (self) return target !== 'owner';
  return can(actor, 'member.manage') && roleRank(actor) > roleRank(target);
}

// May `actor` delete a comment written by `authorId`?
export function canDeleteComment(actor, { authorId, userId }) {
  if (!isRole(actor)) return false;
  return (authorId != null && authorId === userId) || roleRank(actor) >= roleRank('admin');
}

export function canEditComment({ authorId, userId }) {
  return authorId != null && authorId === userId;
}
