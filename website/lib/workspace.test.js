import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ROLES, ACTIONS, can, invitableRoles, canChangeRole, canRemoveMember, canDeleteComment, canEditComment, roleRank,
} from './workspace/permissions.js';
import {
  hashToken, newInviteToken, inviteExpiry, normalizeEmail, isToken, maskEmail, seatSummary, inviteLink, handleOf, parseMentions,
} from './workspace/invites.js';

test('roles are ordered viewer < editor < admin < owner', () => {
  assert.deepEqual([...ROLES].sort((a, b) => roleRank(a) - roleRank(b)), ROLES);
});

test('the permission matrix', () => {
  const grid = {
    viewer: ['workspace.view', 'comment.read'],
    editor: ['project.create', 'snapshot.save', 'snapshot.baseline', 'credits.spend', 'monitor.manage', 'comment.write', 'share.create'],
    admin: ['log.publish', 'docs.publish', 'context.keys', 'project.auth', 'member.invite', 'member.manage', 'workspace.rename'],
    owner: ['billing.manage', 'owner.transfer', 'workspace.delete'],
  };
  for (const [lowest, actions] of Object.entries(grid)) {
    for (const action of actions) {
      for (const role of ROLES) {
        assert.equal(can(role, action), roleRank(role) >= roleRank(lowest), `${role} / ${action}`);
      }
    }
  }
  // Every action is covered above, and nothing unknown is silently allowed.
  assert.equal(Object.keys(ACTIONS).length, Object.values(grid).flat().length + 3);
  assert.equal(can(undefined, 'workspace.view'), false);
  assert.throws(() => can('owner', 'nope'));
});

test('admins invite editors and viewers; owners add admins; nobody invites an owner', () => {
  assert.deepEqual(invitableRoles('owner'), ['admin', 'editor', 'viewer']);
  assert.deepEqual(invitableRoles('admin'), ['editor', 'viewer']);
  assert.deepEqual(invitableRoles('editor'), []);
  assert.deepEqual(invitableRoles('viewer'), []);
});

test('changing roles needs to outrank both the current and the new role', () => {
  assert.equal(canChangeRole('owner', 'admin', 'editor'), true);
  assert.equal(canChangeRole('admin', 'editor', 'viewer'), true);
  assert.equal(canChangeRole('admin', 'admin', 'viewer'), false);
  assert.equal(canChangeRole('admin', 'viewer', 'admin'), false);
  assert.equal(canChangeRole('admin', 'owner', 'viewer'), false);
  assert.equal(canChangeRole('editor', 'viewer', 'editor'), false);
  assert.equal(canChangeRole('owner', 'owner', 'admin', { self: true }), false, 'not your own role');
  assert.equal(canChangeRole('owner', 'viewer', 'bogus'), false);
});

test('only the owner can hand the workspace over', () => {
  assert.equal(canChangeRole('owner', 'admin', 'owner'), true);
  assert.equal(canChangeRole('admin', 'editor', 'owner'), false);
});

test('removing and leaving', () => {
  assert.equal(canRemoveMember('owner', 'admin'), true);
  assert.equal(canRemoveMember('admin', 'editor'), true);
  assert.equal(canRemoveMember('admin', 'admin'), false);
  assert.equal(canRemoveMember('admin', 'owner'), false);
  assert.equal(canRemoveMember('editor', 'viewer'), false);
  assert.equal(canRemoveMember('viewer', 'viewer', { self: true }), true, 'anyone can leave');
  assert.equal(canRemoveMember('owner', 'owner', { self: true }), false, 'the owner must hand over first');
});

test('comments: authors edit, authors and admins delete', () => {
  assert.equal(canEditComment({ authorId: 'u1', userId: 'u1' }), true);
  assert.equal(canEditComment({ authorId: 'u1', userId: 'u2' }), false);
  assert.equal(canEditComment({ authorId: null, userId: 'u1' }), false);
  assert.equal(canDeleteComment('editor', { authorId: 'u1', userId: 'u1' }), true);
  assert.equal(canDeleteComment('editor', { authorId: 'u1', userId: 'u2' }), false);
  assert.equal(canDeleteComment('admin', { authorId: 'u1', userId: 'u2' }), true);
});

test('invite tokens: random, url-safe, stored only as a hash', () => {
  const a = newInviteToken();
  assert.equal(isToken(a), true);
  assert.notEqual(a, newInviteToken());
  assert.match(hashToken(a), /^[0-9a-f]{64}$/);
  assert.equal(hashToken(a), hashToken(a));
  assert.notEqual(hashToken(a), a);
  assert.equal(isToken('short'), false);
  assert.equal(isToken(`${a}!`), false);
});

test('invites expire after seven days', () => {
  const now = new Date('2026-11-11T10:00:00Z');
  assert.equal(inviteExpiry(now).toISOString(), '2026-11-18T10:00:00.000Z');
});

test('emails are normalised or refused', () => {
  assert.equal(normalizeEmail('  Ada@Example.COM '), 'ada@example.com');
  for (const bad of ['', 'nope', 'a@b', 'a b@c.com', 'a@b.com, c@d.com', '<x@y.com>', null]) {
    assert.equal(normalizeEmail(bad), null, String(bad));
  }
  assert.equal(maskEmail('ada@example.com'), 'a***@example.com');
});

test('seat summary', () => {
  assert.deepEqual(seatSummary(3, 5), { used: 3, seats: 5, left: 2, full: false });
  assert.deepEqual(seatSummary(5, 5), { used: 5, seats: 5, left: 0, full: true });
  assert.deepEqual(seatSummary(7, 5), { used: 7, seats: 5, left: 0, full: true }, 'over after a downgrade');
});

test('the invite link goes to the join page with the token', () => {
  assert.equal(inviteLink('https://designlang.app/', 'abc_-'), 'https://designlang.app/workspace/join?token=abc_-');
});

test('mentions match members by the start of their email', () => {
  const members = [
    { user_id: 'u1', email: 'ada@x.test' },
    { user_id: 'u2', email: 'Grace.Hopper@y.test' },
    { user_id: 'u3', email: 'sam@a.test' },
    { user_id: 'u4', email: 'sam@b.test' },
    { user_id: 'u5', email: null },
  ];
  assert.equal(handleOf('Grace.Hopper@y.test'), 'grace.hopper');
  assert.deepEqual(parseMentions('hey @ada, look at this', members), ['u1']);
  assert.deepEqual(parseMentions('@grace.hopper. thoughts?', members), ['u2']);
  assert.deepEqual(parseMentions('@Ada and @grace.hopper', members), ['u1', 'u2']);
  assert.deepEqual(parseMentions('@ada @ada', members), ['u1'], 'once each');
  assert.deepEqual(parseMentions('@ada', members, 'u1'), [], 'not the author');
  assert.deepEqual(parseMentions('@sam', members), [], 'ambiguous handles mention nobody');
  assert.deepEqual(parseMentions('@nobody and mail me at ada@x.test', members), [], 'an email address is not a mention');
  assert.deepEqual(parseMentions('no mentions here', members), []);
});
