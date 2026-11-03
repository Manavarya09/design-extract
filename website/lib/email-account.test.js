// Snapshot tests for the account emails. Snapshots live in
// lib/__snapshots__/email-account/ as <name>.html and <name>.txt. After an
// intended change to the copy or layout, regenerate them with
//   UPDATE_SNAPSHOTS=1 node --test lib/email-account.test.js
// and read the diff before committing.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  renderWelcomeEmail, renderProStartedEmail, renderPaymentFailedEmail, renderCancelledEmail,
  renderCreditsEmail, renderUsageSummaryEmail,
} from './email-account.js';
import { billingEmailFor, deliverAccountEmail } from './lifecycle-email.js';
import { mayEmail, normalizePrefs, prefsUnsubscribeUrl, verifyPrefsToken, prefsToken, unsubscribeHeadersFor } from './email-prefs.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '__snapshots__', 'email-account');
const SITE = 'https://designlang.app';
const UNSUB = 'https://api.designlang.app/api/account/email-prefs/unsubscribe?u=u1&p=usage_summary&t=tok';

function snap(name, msg) {
  mkdirSync(DIR, { recursive: true });
  for (const [ext, value] of [['html', msg.html], ['txt', `Subject: ${msg.subject}\n\n${msg.text}\n`]]) {
    const file = join(DIR, `${name}.${ext}`);
    if (process.env.UPDATE_SNAPSHOTS === '1' || !existsSync(file)) writeFileSync(file, value);
    assert.equal(value, readFileSync(file, 'utf8'), `${name}.${ext} changed; run with UPDATE_SNAPSHOTS=1 if intended`);
  }
}

const CASES = {
  welcome: () => renderWelcomeEmail({ siteUrl: SITE }),
  'pro-started-month': () => renderProStartedEmail({ interval: 'month', renewsAt: '2026-12-12T00:00:00Z', siteUrl: SITE }),
  'pro-started-year': () => renderProStartedEmail({ interval: 'year', siteUrl: SITE }),
  'payment-failed': () => renderPaymentFailedEmail({ siteUrl: SITE }),
  cancelled: () => renderCancelledEmail({ endsAt: '2026-12-12T00:00:00Z', siteUrl: SITE }),
  'credits-80': () => renderCreditsEmail({ level: 80, used: 160, limit: 200, resetsAt: '2026-12-01T00:00:00Z', unsubscribeUrl: UNSUB.replace('usage_summary', 'credit_warning'), siteUrl: SITE }),
  'credits-100': () => renderCreditsEmail({ level: 100, used: 200, limit: 200, resetsAt: '2026-12-01T00:00:00Z', siteUrl: SITE }),
  'usage-summary': () => renderUsageSummaryEmail({
    month: 'October 2026', used: 142, limit: 200, runs: 150,
    byTool: [{ key: 'extract', units: 120 }, { key: 'motion', units: 22 }],
    bySource: [{ key: 'web', units: 100 }, { key: 'monitor', units: 42 }],
    unsubscribeUrl: UNSUB, siteUrl: SITE,
  }),
};

for (const [name, make] of Object.entries(CASES)) {
  test(`snapshot: ${name}`, () => {
    const msg = make();
    snap(name, msg);
    assert.ok(msg.subject && msg.html.startsWith('<!doctype html>'));
    assert.ok(msg.text.length > 40 && !/<[a-z][^>]*>/i.test(msg.text.replace(/<site>/g, '')), 'plain text has no markup');
    assert.match(msg.html, /#1b1d3a/, 'navy shell');
    assert.match(msg.html, /#8a4fe0/, 'purple button');
  });
}

test('only the optional emails carry an unsubscribe link, in HTML and text', () => {
  for (const name of ['credits-80', 'usage-summary']) {
    const msg = CASES[name]();
    assert.match(msg.html, /Unsubscribe: /);
    assert.match(msg.text, /Unsubscribe: [^\n]*: https:\/\/api\.designlang\.app/);
  }
  for (const name of ['welcome', 'pro-started-month', 'payment-failed', 'cancelled', 'credits-100']) {
    const msg = CASES[name]();
    assert.doesNotMatch(msg.html, /Unsubscribe/);
    assert.doesNotMatch(msg.text, /Unsubscribe/);
  }
});

test('user supplied text is escaped', () => {
  const msg = renderUsageSummaryEmail({ month: '<b>x</b>', used: 1, limit: 2, runs: 1, byTool: [{ key: '<i>', units: 1 }], siteUrl: SITE });
  assert.doesNotMatch(msg.html, /<b>x<\/b>/);
  assert.doesNotMatch(msg.html, /<i>/);
});

test('the cancelled email carries the end date', () => {
  const msg = renderCancelledEmail({ endsAt: '2026-12-12T00:00:00Z', siteUrl: SITE });
  assert.match(msg.subject, /12 Dec 2026/);
  assert.match(msg.text, /until 12 Dec 2026/);
});

// ---- preferences and links ----------------------------------------------

test('only optional kinds can be switched off', () => {
  assert.equal(mayEmail('usage_summary', { usage_summary: false }), false);
  assert.equal(mayEmail('credits_80', { credit_warning: false }), false);
  assert.equal(mayEmail('credits_80', {}), true);
  for (const k of ['welcome', 'pro_started', 'payment_failed', 'cancelled', 'credits_100']) {
    assert.equal(mayEmail(k, { usage_summary: false, credit_warning: false }), true, k);
  }
  assert.deepEqual(normalizePrefs({ usage_summary: false, junk: 1, credit_warning: 'no' }), { usage_summary: false });
});

test('unsubscribe tokens bind to the user and the preference', () => {
  const t = prefsToken('u1', 'usage_summary', 's3cret');
  assert.ok(verifyPrefsToken('u1', 'usage_summary', t, 's3cret'));
  assert.ok(!verifyPrefsToken('u2', 'usage_summary', t, 's3cret'));
  assert.ok(!verifyPrefsToken('u1', 'credit_warning', t, 's3cret'));
  assert.ok(!verifyPrefsToken('u1', 'usage_summary', t, 'other'));
  assert.ok(!verifyPrefsToken('u1', 'bogus', t, 's3cret'));
  const url = prefsUnsubscribeUrl('https://api.example/', 'u1', 'usage_summary', 's3cret');
  assert.match(url, /^https:\/\/api\.example\/api\/account\/email-prefs\/unsubscribe\?u=u1&p=usage_summary&t=/);
  assert.equal(unsubscribeHeadersFor(url)['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.equal(unsubscribeHeadersFor(null), undefined);
});

// ---- billing events -> emails -------------------------------------------

const change = (over = {}) => ({ target: 'profile', id: 'u1', update: { subscription_id: 'sub_1', billing_interval: 'year', current_period_end: '2027-11-12T00:00:00Z', ...over } });

test('billing events map to the right email', () => {
  const kind = (type, ch = change()) => billingEmailFor({ type, timestamp: '2026-11-12T00:00:00Z' }, ch)?.kind ?? null;
  assert.equal(kind('subscription.active'), 'pro_started');
  assert.equal(kind('subscription.on_hold'), 'payment_failed');
  assert.equal(kind('subscription.failed'), 'payment_failed');
  assert.equal(kind('subscription.cancelled'), 'cancelled');
  assert.equal(kind('subscription.renewed'), null, 'a renewal is not news');
  assert.equal(kind('subscription.plan_changed'), null);
  assert.equal(kind('subscription.active', { ...change(), target: 'workspace' }), null);
  const mail = billingEmailFor({ type: 'subscription.cancelled' }, change());
  assert.match(mail.render({ siteUrl: SITE }).subject, /Dec|2027/);
  assert.equal(billingEmailFor({ type: 'subscription.failed', timestamp: '2026-11-12T00:00:00Z' }, change()).period,
    billingEmailFor({ type: 'subscription.on_hold', timestamp: '2026-11-20T00:00:00Z' }, change()).period, 'same cycle, one email');
});

// ---- delivery -----------------------------------------------------------

function fakeDb({ profile = { email: 'a@x.example', email_prefs: {} }, claim = true } = {}) {
  const calls = [];
  return {
    calls,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: profile }) }) }) }),
    rpc: async (name, args) => { calls.push([name, args]); return { data: name === 'claim_email_slot' ? claim : null, error: null }; },
  };
}
const ENV = { WORKER_HMAC_SECRET: 's3cret', SITE_URL: SITE };

test('delivery sends once, adds one-click headers to optional mail only', async () => {
  const sent = [];
  const send = async (m) => { sent.push(m); return { sent: true }; };
  const db = fakeDb();
  const r = await deliverAccountEmail({ db, userId: 'u1', kind: 'usage_summary', period: '2026-10', env: ENV, send, render: ({ unsubscribeUrl }) => ({ subject: 's', html: 'h', text: unsubscribeUrl }) });
  assert.equal(r.sent, true);
  assert.ok(sent[0].headers['List-Unsubscribe']);
  assert.match(sent[0].text, /email-prefs\/unsubscribe/);
  await deliverAccountEmail({ db, userId: 'u1', kind: 'welcome', period: 'once', env: ENV, send, render: () => ({ subject: 's', html: 'h', text: 't' }) });
  assert.equal(sent[1].headers, undefined);
});

test('delivery respects unsubscribes, duplicates and failures', async () => {
  const send = async () => ({ sent: true });
  const render = () => ({ subject: 's', html: 'h', text: 't' });
  assert.equal((await deliverAccountEmail({ db: fakeDb({ profile: { email: 'a@x', email_prefs: { usage_summary: false } } }), userId: 'u1', kind: 'usage_summary', env: ENV, send, render })).skipped, 'unsubscribed');
  assert.equal((await deliverAccountEmail({ db: fakeDb({ profile: { email: null } }), userId: 'u1', kind: 'welcome', env: ENV, send, render })).skipped, 'no_email');
  assert.equal((await deliverAccountEmail({ db: fakeDb({ claim: false }), userId: 'u1', kind: 'welcome', period: 'once', env: ENV, send, render })).skipped, 'already_sent');
  assert.equal((await deliverAccountEmail({ db: fakeDb(), userId: 'u1', kind: 'usage_summary', env: {}, send, render })).skipped, 'no_secret', 'optional mail never goes without an unsubscribe link');
  const db = fakeDb();
  const failed = await deliverAccountEmail({ db, userId: 'u1', kind: 'welcome', period: 'once', env: ENV, send: async () => ({ sent: false, error: 'boom' }), render });
  assert.equal(failed.sent, false);
  assert.ok(db.calls.some(([n]) => n === 'release_email_slot'), 'slot handed back so a retry can send');
  const thrown = await deliverAccountEmail({ db: fakeDb(), userId: 'u1', kind: 'welcome', env: ENV, send: async () => { throw new Error('x'); }, render, log: () => {} });
  assert.equal(thrown.sent, false);
});
