import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendInvite, acceptInvite, previewInvite, postComment, changeComment } from './workspace/service.js';
import { renderInviteEmail, renderMentionEmail, commentLink } from './workspace/emails.js';
import { hashToken } from './workspace/invites.js';

const WS = '11111111-1111-4111-8111-111111111111';
const SNAP = '22222222-2222-4222-8222-222222222222';
const PROJ = '33333333-3333-4333-8333-333333333333';
const U = { owner: 'u-owner', admin: 'u-admin', editor: 'u-editor', viewer: 'u-viewer' };

// Enough of the Supabase client for the service functions.
function fakeDb({ rpc = {}, tables = {} } = {}) {
  const t = {
    workspace_members: [
      { workspace_id: WS, user_id: U.owner, role: 'owner' }, { workspace_id: WS, user_id: U.admin, role: 'admin' },
      { workspace_id: WS, user_id: U.editor, role: 'editor' }, { workspace_id: WS, user_id: U.viewer, role: 'viewer' },
    ],
    profiles: [
      { id: U.owner, email: 'owner@x.test' }, { id: U.admin, email: 'ada@x.test' },
      { id: U.editor, email: 'ed@x.test' }, { id: U.viewer, email: 'vic@x.test' },
    ],
    workspaces: [{ id: WS, name: 'Studio' }],
    projects: [{ id: PROJ, name: 'Stripe' }],
    snapshots: [{ id: SNAP, project_id: PROJ, workspace_id: WS }],
    workspace_invites: [],
    comments: [],
    ...tables,
  };
  const calls = [];
  const from = (table) => {
    const filters = [];
    const api = {
      select: () => api,
      eq: (c, v) => (filters.push((r) => r[c] === v), api),
      in: (c, v) => (filters.push((r) => v.includes(r[c])), api),
      maybeSingle: async () => ({ data: t[table].find((r) => filters.every((f) => f(r))) || null, error: null }),
      then: (res, rej) => Promise.resolve({ data: t[table].filter((r) => filters.every((f) => f(r))), error: null }).then(res, rej),
    };
    return api;
  };
  return {
    t, calls, from,
    rpc: async (name, args) => {
      calls.push([name, args]);
      const out = rpc[name];
      return typeof out === 'function' ? out(args) : out || { data: null, error: null };
    },
  };
}

const user = (id, extra = {}) => ({ id, email: `${id}@x.test`, email_confirmed_at: '2026-01-01', ...extra });
const mailbox = () => {
  const sent = [];
  return { sent, sendEmail: async (m) => { sent.push(m); return { sent: true, id: 'm1' }; } };
};
const allow = () => ({ allowed: true });

test('an admin invites an editor: the token is hashed, the link is emailed, the seat check is the database\'s', async () => {
  const mail = mailbox();
  const db = fakeDb({ rpc: { create_invite: ({ p_role }) => ({ data: { id: 'i1', role: p_role, expires_at: '2026-11-18T00:00:00Z' }, error: null }) } });
  const out = await sendInvite(db, user(U.admin), WS, { email: ' New@Person.test ', role: 'editor' },
    { sendEmail: mail.sendEmail, take: allow, now: new Date('2026-11-11T00:00:00Z'), site: 'https://designlang.app' });
  assert.equal(out.value.emailed, true);
  assert.equal(out.value.link, undefined, 'a delivered link is not echoed back');
  const [, args] = db.calls[0];
  assert.equal(args.p_email, 'new@person.test');
  assert.equal(args.p_expires_at, '2026-11-18T00:00:00.000Z');
  const link = mail.sent[0].text.match(/https:\/\/designlang\.app\/workspace\/join\?token=([\w-]+)/);
  assert.ok(link, 'the email carries the join link');
  assert.equal(args.p_token_hash, hashToken(link[1]), 'only the hash reaches the database');
  assert.equal(mail.sent[0].to, 'new@person.test');
});

test('without a mail provider the link comes back for the admin to pass on', async () => {
  const db = fakeDb({ rpc: { create_invite: { data: { id: 'i1', expires_at: 'x' }, error: null } } });
  const out = await sendInvite(db, user(U.owner), WS, { email: 'a@b.co', role: 'viewer' },
    { sendEmail: async () => ({ sent: false, logged: true }), take: allow });
  assert.equal(out.value.emailed, false);
  assert.match(out.value.link, /\/workspace\/join\?token=/);
});

test('invite rules are refused before the database is asked', async () => {
  const run = (u, body, over = {}) => sendInvite(fakeDb(), user(u), WS, body, { sendEmail: async () => ({ sent: true }), take: allow, ...over });
  assert.equal((await run(U.editor, { email: 'a@b.co', role: 'viewer' })).error.response.status, 403);
  assert.equal((await run(U.viewer, { email: 'a@b.co', role: 'viewer' })).error.response.status, 403);
  assert.equal((await run(U.admin, { email: 'a@b.co', role: 'admin' })).error.response.status, 403, 'admins cannot add admins');
  assert.equal((await run(U.owner, { email: 'a@b.co', role: 'owner' })).error.response.status, 403, 'nobody is invited as owner');
  assert.equal((await run('stranger', { email: 'a@b.co', role: 'viewer' })).error.response.status, 404);
  assert.equal((await run(U.owner, { email: 'not an email', role: 'viewer' })).error.response.status, 400);
  assert.equal((await run(U.owner, { email: 'a@b.co', role: 'viewer' }, { take: () => ({ allowed: false }) })).error.response.status, 429);
  const db = fakeDb();
  await sendInvite(db, user(U.editor), WS, { email: 'a@b.co', role: 'viewer' }, { take: allow });
  assert.equal(db.calls.length, 0, 'no rpc was made');
});

test('a seat_limit from the database is passed up untouched', async () => {
  const db = fakeDb({ rpc: { create_invite: { data: null, error: { message: 'seat_limit' } } } });
  const out = await sendInvite(db, user(U.owner), WS, { email: 'a@b.co', role: 'viewer' }, { take: allow, sendEmail: async () => { throw new Error('no email'); } });
  assert.equal(out.error.message, 'seat_limit');
});

test('accepting needs a well-formed token and a confirmed email', async () => {
  const db = fakeDb({ rpc: { accept_invite: { data: { workspace_id: WS, role: 'editor' }, error: null } } });
  const token = 'A'.repeat(43);
  assert.equal((await acceptInvite(db, user('x'), 'short')).error.response.status, 404);
  assert.equal((await acceptInvite(db, user('x', { email_confirmed_at: null }), token)).error.response.status, 403);
  assert.equal((await acceptInvite(db, user('x', { email: null }), token)).error.response.status, 403);
  assert.equal(db.calls.length, 0);
  const ok = await acceptInvite(db, user('x', { email: 'Ed@X.test' }), token);
  assert.equal(ok.value.role, 'editor');
  assert.deepEqual(db.calls[0][1], { p_user: 'x', p_email: 'Ed@X.test', p_token_hash: hashToken(token) });
});

test('the preview shows the workspace and a masked address, and hides spent invites', async () => {
  const token = 'B'.repeat(43);
  const open = { workspace_id: WS, email: 'ada@x.test', role: 'editor', expires_at: new Date(Date.now() + 86_400_000).toISOString(), accepted_at: null, revoked_at: null, token_hash: hashToken(token) };
  const db = fakeDb({ tables: { workspace_invites: [open] } });
  const out = await previewInvite(db, token);
  assert.deepEqual([out.value.workspace, out.value.role, out.value.email], ['Studio', 'editor', 'a***@x.test']);
  for (const spent of [{ revoked_at: 'x' }, { accepted_at: 'x' }]) {
    const gone = await previewInvite(fakeDb({ tables: { workspace_invites: [{ ...open, ...spent }] } }), token);
    assert.equal(gone.error.response.status, 410);
  }
  const old = await previewInvite(fakeDb({ tables: { workspace_invites: [{ ...open, expires_at: '2020-01-01T00:00:00Z' }] } }), token);
  assert.equal((await old.error.response.json()).code, 'invite_expired');
  assert.equal((await previewInvite(fakeDb(), token)).error.response.status, 410);
});

test('comments: mentioned members are saved on the comment and emailed, others are not', async () => {
  const mail = mailbox();
  const db = fakeDb({
    rpc: {
      add_comment: (a) => ({
        data: { id: 'c1', project_id: PROJ, snapshot_id: SNAP, workspace_id: WS, body: a.p_body, target_kind: a.p_kind, target_key: a.p_key, mentions: a.p_mentions },
        error: null,
      }),
    },
  });
  const out = await postComment(db, user(U.editor, { email: 'ed@x.test' }),
    { snapshot_id: SNAP, kind: 'token', key: 'colors.role.primary', body: 'Is this AA? @ada and @owner, also @nobody' },
    { sendEmail: mail.sendEmail, site: 'https://designlang.app' });
  const args = db.calls[0][1];
  assert.deepEqual(args.p_mentions.sort(), [U.admin, U.owner].sort());
  assert.equal(args.p_key, 'colors.role.primary');
  assert.deepEqual(mail.sent.map((m) => m.to).sort(), ['ada@x.test', 'owner@x.test']);
  assert.match(mail.sent[0].subject, /ed@x\.test mentioned you in Stripe/);
  assert.match(mail.sent[0].text, /the colors\.role\.primary token/);
  assert.match(mail.sent[0].text, /projects\/view\?id=3{8}-3{4}-4333-8333-3{12}&snapshot=2{8}/);
  assert.equal(out.value.comment.id, 'c1');
});

test('you are not emailed for mentioning yourself', async () => {
  const mail = mailbox();
  const db = fakeDb({ rpc: { add_comment: (a) => ({ data: { id: 'c1', project_id: PROJ, snapshot_id: SNAP, workspace_id: WS, body: a.p_body, mentions: a.p_mentions }, error: null }) } });
  await postComment(db, user(U.editor), { snapshot_id: SNAP, body: 'note to self @ed' }, { sendEmail: mail.sendEmail });
  assert.equal(mail.sent.length, 0);
});

test('comment input is checked, and viewers cannot comment', async () => {
  const mail = mailbox();
  const post = (u, input) => postComment(fakeDb(), user(u), input, { sendEmail: mail.sendEmail });
  assert.equal((await post(U.editor, { snapshot_id: SNAP, body: '   ' })).error.response.status, 400);
  assert.equal((await post(U.editor, { snapshot_id: SNAP, body: 'x'.repeat(4001) })).error.response.status, 400);
  assert.equal((await post(U.editor, { snapshot_id: SNAP, kind: 'token', body: 'hi' })).error.response.status, 400, 'a token comment names its token');
  assert.equal((await post(U.editor, { snapshot_id: SNAP, kind: 'bogus', body: 'hi' })).error.response.status, 400);
  assert.equal((await post(U.viewer, { snapshot_id: SNAP, body: 'hi' })).error.response.status, 403);
  assert.equal((await post('stranger', { snapshot_id: SNAP, body: 'hi' })).error.response.status, 404);
  assert.equal((await post(U.editor, { snapshot_id: 'nope', body: 'hi' })).error.response.status, 404);
  assert.equal(mail.sent.length, 0);
});

test('editing a comment emails only newly mentioned people', async () => {
  const mail = mailbox();
  const db = fakeDb({
    tables: { comments: [{ id: 'c1', workspace_id: WS, mentions: [U.admin] }] },
    rpc: { edit_comment: (a) => ({ data: { id: 'c1', project_id: PROJ, snapshot_id: SNAP, workspace_id: WS, body: a.p_body, mentions: a.p_mentions }, error: null }) },
  });
  await changeComment(db, user(U.editor), 'c1', 'cc @ada and @owner', { sendEmail: mail.sendEmail });
  assert.deepEqual(mail.sent.map((m) => m.to), ['owner@x.test']);
  assert.equal((await changeComment(db, user(U.editor), 'missing', 'hi', { sendEmail: mail.sendEmail })).error.response.status, 404);
});

test('emails escape what people type', () => {
  const m = renderMentionEmail({
    authorEmail: 'a@x.test', workspaceName: '<b>Studio</b>', projectName: 'P', target: null,
    excerpt: '<script>alert(1)</script>', link: 'https://designlang.app/projects/view?id=1',
  });
  assert.ok(!m.html.includes('<script>'));
  assert.ok(m.html.includes('&lt;script&gt;'));
  assert.ok(!m.html.includes('<b>Studio</b>'));
  const inv = renderInviteEmail({ workspaceName: 'Studio', inviterEmail: 'a@x.test', role: 'admin', link: 'https://designlang.app/workspace/join?token=t', expiresAt: new Date(Date.now() + 7 * 86_400_000) });
  assert.match(inv.text, /works for 7 days/);
  assert.match(inv.subject, /invited you to Studio/);
  assert.equal(commentLink('https://x.test/', { projectId: 'p', snapshotId: 's', commentId: 'c' }), 'https://x.test/projects/view?id=p&snapshot=s&comments=1#comment-c');
});
