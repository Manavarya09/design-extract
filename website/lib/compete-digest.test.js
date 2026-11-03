// The weekly Competitor Watch email and the worker job that sends it.

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildComparison } from './compete/compare.js';
import {
  compareUrl, digestHeaders, digestReady, digestToken, digestUnsubscribeUrl, renderCompeteDigest, verifyDigestToken,
} from './compete/digest.js';
import { sendCompeteDigests } from '../worker/compete.mjs';

const NOW = Date.parse('2026-11-18T09:00:00Z');
const DAY = 86400e3;

function snap(over = {}) {
  return {
    roles: { primary: '#8a4fe0', accent: '#d4f56b', text: '#1c1f3b', background: '#ffffff', fontHeading: 'inter', fontBody: 'inter', ...(over.roles || {}) },
    colors: [{ hex: '#ffffff', share: 0.6, count: 30 }, { hex: '#8a4fe0', share: 0.1, count: 10 }],
    fonts: [{ family: 'inter', share: 1 }], sizes: [16], spacing: { base: 8, scale: [8, 16] }, radii: [8],
    shadows: [], motion: { durations: [], easings: [] }, components: {}, componentStyles: {}, tokens: {},
    scores: { overall: 80, a11y: 88, ...(over.scores || {}) },
  };
}

function comparison({ moved = true } = {}) {
  const oldRival = { id: 'r0', at: NOW - 10 * DAY, data: snap() };
  const newRival = { id: 'r1', at: NOW - DAY, data: snap({ roles: { primary: '#2f9e44' }, scores: { a11y: 95 } }) };
  return buildComparison({
    now: NOW,
    sites: [
      { id: 'm', url: 'https://www.mine.test/', role: 'mine', snaps: [{ id: 'm0', at: NOW - 10 * DAY, data: snap() }] },
      moved
        ? { id: 'a', url: 'https://rival.test/', role: 'competitor', snaps: [oldRival, newRival], full: { weekAgo: oldRival.data, latest: newRival.data } }
        : { id: 'a', url: 'https://rival.test/', role: 'competitor', snaps: [oldRival] },
    ],
  });
}

const group = { id: '11111111-1111-1111-1111-111111111111', name: 'My <market>' };

test('tokens: signed, verified, and tied to the group', () => {
  const t = digestToken(group.id, 'secret');
  assert.equal(verifyDigestToken(group.id, t, 'secret'), true);
  assert.equal(verifyDigestToken(group.id, t, 'other'), false);
  assert.equal(verifyDigestToken('22222222-2222-2222-2222-222222222222', t, 'secret'), false);
  assert.equal(verifyDigestToken(group.id, 'x', 'secret'), false);
  assert.equal(verifyDigestToken(group.id, t, ''), false);
  assert.throws(() => digestToken(group.id, ''));
  const url = digestUnsubscribeUrl('https://api.designlang.app/', group.id, 'secret');
  assert.match(url, /^https:\/\/api\.designlang\.app\/api\/compete\/unsubscribe\?g=1111/);
  assert.equal(compareUrl('https://designlang.app/', group.id), `https://designlang.app/compete?id=${group.id}`);
  assert.equal(digestHeaders(null), undefined);
  assert.match(digestHeaders(url)['List-Unsubscribe'], /^<https:/);
});

test('digestReady needs two sites with a reading', () => {
  assert.equal(digestReady(comparison()), true);
  assert.equal(digestReady({ rows: [{ ready: true }, { ready: false }] }), false);
  assert.equal(digestReady(null), false);
});

test('the digest names the biggest mover, what changed, and how rivals sit against you', () => {
  const unsub = digestUnsubscribeUrl('https://api.designlang.app', group.id, 'secret');
  const { subject, html, text } = renderCompeteDigest({ group, comparison: comparison(), siteUrl: 'https://designlang.app', unsubscribeUrl: unsub });
  assert.match(subject, /^rival\.test moved most this week/);
  assert.match(html, /Primary colour/);
  assert.match(html, /#8a4fe0/);
  assert.match(html, /#2f9e44/);
  assert.match(html, /Open the comparison/);
  assert.ok(html.includes(`https://designlang.app/compete?id=${group.id}`));
  assert.ok(html.includes('Stop this weekly email'));
  assert.match(text, /Primary colour changed: #8a4fe0 -> #2f9e44/);
  assert.match(text, /rival\.test: palette/);
  assert.match(text, /accessibility 95 \(\+7 vs you\)/);
  assert.ok(text.includes(unsub));
});

test('group names and urls are escaped in the html', () => {
  const { html } = renderCompeteDigest({ group, comparison: comparison(), siteUrl: 'https://designlang.app' });
  assert.ok(!html.includes('My <market>'));
  assert.ok(html.includes('My &lt;market&gt;'));
});

test('a quiet week and a first week say so', () => {
  const quiet = renderCompeteDigest({ group, comparison: comparison({ moved: false }), siteUrl: 'https://designlang.app' });
  assert.match(quiet.subject, /^Nothing moved this week/);
  assert.match(quiet.text, /No site in this group changed/);
  assert.ok(!quiet.text.includes('WHO CHANGED WHAT'));

  const first = buildComparison({
    now: NOW,
    sites: [
      { id: 'm', url: 'https://mine.test/', role: 'mine', snaps: [{ id: 'm0', at: NOW - DAY, data: snap() }] },
      { id: 'a', url: 'https://rival.test/', role: 'competitor', snaps: [{ id: 'a0', at: NOW - DAY, data: snap() }] },
    ],
  });
  const msg = renderCompeteDigest({ group, comparison: first, siteUrl: 'https://designlang.app' });
  assert.match(msg.subject, /set up/);
  assert.match(msg.text, /first reading/);
});

// ---- the worker job ----------------------------------------------------------

function fakeDeps(over = {}) {
  const sent = [], stamped = [], counted = [], logs = [];
  const deps = {
    sent, stamped, counted, logs,
    siteUrl: 'https://designlang.app', apiBase: 'https://api.designlang.app', hmacSecret: 'secret',
    log: (...a) => logs.push(a.join(' ')),
    emailsSentToday: async () => 0,
    countEmail: async () => { counted.push(1); },
    sendEmail: async (m) => { sent.push(m); return { sent: true }; },
    competeDue: async () => [{ id: group.id, user_id: 'u1' }],
    competeLoad: async () => ({ group, comparison: comparison() }),
    competeEmail: async () => 'me@example.com',
    competeStamp: async (id) => { stamped.push(id); },
    ...over,
  };
  return deps;
}

test('sends one email per due group, counts it and stamps the group', async () => {
  const deps = fakeDeps();
  const r = await sendCompeteDigests(deps, { now: new Date(NOW) });
  assert.deepEqual(r, { sent: 1, waiting: 0, deferred: 0, failed: 0 });
  assert.equal(deps.sent[0].to, 'me@example.com');
  assert.match(deps.sent[0].subject, /moved most/);
  assert.match(deps.sent[0].headers['List-Unsubscribe'], /compete\/unsubscribe/);
  assert.deepEqual(deps.stamped, [group.id]);
  assert.equal(deps.counted.length, 1);
});

test('does nothing when the deps have no Competitor Watch', async () => {
  const r = await sendCompeteDigests({ emailsSentToday: async () => 0 }, { now: new Date(NOW) });
  assert.deepEqual(r, { sent: 0, waiting: 0, deferred: 0, failed: 0 });
});

test('a group not read twice yet waits and is not stamped', async () => {
  const deps = fakeDeps({ competeLoad: async () => ({ group, comparison: { rows: [{ ready: true }], changes: [], movers: [] } }) });
  const r = await sendCompeteDigests(deps, { now: new Date(NOW) });
  assert.equal(r.waiting, 1);
  assert.equal(deps.sent.length, 0);
  assert.equal(deps.stamped.length, 0);
});

test('respects the daily email budget and keeps the group due', async () => {
  const deps = fakeDeps({ emailsSentToday: async () => 90 });
  const r = await sendCompeteDigests(deps, { now: new Date(NOW) });
  assert.equal(r.deferred, 1);
  assert.equal(deps.sent.length, 0);
  assert.equal(deps.stamped.length, 0);
});

test('a failed send is not stamped, so tomorrow retries it', async () => {
  const deps = fakeDeps({ sendEmail: async () => ({ sent: false, error: 'resend 500' }) });
  const r = await sendCompeteDigests(deps, { now: new Date(NOW) });
  assert.equal(r.failed, 1);
  assert.equal(deps.stamped.length, 0);
  assert.match(deps.logs.join('\n'), /not sent/);
});

test('one group failing to load does not stop the next', async () => {
  const deps = fakeDeps({
    competeDue: async () => [{ id: 'bad', user_id: 'u1' }, { id: group.id, user_id: 'u1' }],
    competeLoad: async (id) => { if (id === 'bad') throw new Error('db down'); return { group, comparison: comparison() }; },
  });
  const r = await sendCompeteDigests(deps, { now: new Date(NOW) });
  assert.equal(r.failed, 1);
  assert.equal(r.sent, 1);
});

test('an owner with no email address is stamped and not retried daily', async () => {
  const deps = fakeDeps({ competeEmail: async () => null });
  await sendCompeteDigests(deps, { now: new Date(NOW) });
  assert.deepEqual(deps.stamped, [group.id]);
  assert.equal(deps.sent.length, 0);
});

test('without a signing secret the email still goes, just without an unsubscribe link', async () => {
  const deps = fakeDeps({ hmacSecret: '' });
  const r = await sendCompeteDigests(deps, { now: new Date(NOW) });
  assert.equal(r.sent, 1);
  assert.equal(deps.sent[0].headers, undefined);
});
