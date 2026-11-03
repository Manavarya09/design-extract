import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml, sendEmail, renderDigestEmail, renderFailingEmail, renderQuotaEmail,
  renderPlanEndedEmail, renderPausedEmail, formatValue, humanizeKey, hostOf, COLORS,
} from './email.js';

const item = (over = {}) => ({
  monitor: { id: 'm1', url: 'https://www.stripe.com/pricing' },
  alert: {
    id: 1, severity: 'major',
    summary: {
      headline: '2 changes, led by colors role primary', score: 12.34, count: 8,
      changes: [
        { key: 'colors.role.primary', label: 'Colors role primary', kind: 'changed', severity: 'major', from: '#635bff', to: '#0a2540' },
        { key: 'font.body', label: 'Font body', kind: 'added', severity: 'minor', from: null, to: 'Inter' },
      ],
    },
  },
  diffUrl: 'https://designlang.app/vault/compare?a=s1&b=s2',
  unsubscribeUrl: 'https://api.designlang.app/api/alerts/unsubscribe?m=m1&t=abc',
  ...over,
});

test('escapeHtml neutralises markup', () => {
  assert.equal(escapeHtml(`<a href="x">&'`), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
});

test('the digest names the site and links to the diff and unsubscribe', () => {
  const { subject, html, text } = renderDigestEmail({ items: [item()], siteUrl: 'https://designlang.app' });
  assert.equal(subject, 'Design change on stripe.com');
  assert.ok(html.includes('href="https://designlang.app/vault/compare?a=s1&amp;b=s2"'));
  assert.ok(html.includes('See the full diff'));
  assert.ok(html.includes('Stop emails for this monitor'));
  assert.ok(html.includes('#635bff') && html.includes('#0a2540'), 'colour values shown');
  assert.ok(html.includes('and 6 more in the full diff'));
  assert.ok(html.includes('drift 12.3 / 100'));
  assert.match(text, /Full diff: https:\/\/designlang\.app\/vault\/compare\?a=s1&b=s2/);
  assert.match(text, /#635bff -> #0a2540/);
});

test('the digest uses the site palette: navy header, purple button, lime chip', () => {
  const { html } = renderDigestEmail({ items: [item()] });
  assert.ok(html.includes(COLORS.navy));
  assert.ok(html.includes(COLORS.purple));
  assert.ok(html.includes(COLORS.lime));
  assert.ok(html.startsWith('<!doctype html>'));
});

test('several monitors become one email with a section each', () => {
  const two = item({
    monitor: { id: 'm2', url: 'https://linear.app' },
    alert: { id: 2, severity: 'minor', summary: { headline: 'x', score: 6, count: 1, changes: [] } },
  });
  const { subject, html } = renderDigestEmail({ items: [item(), two] });
  assert.equal(subject, 'Design changes on 2 sites you monitor');
  assert.ok(html.includes('stripe.com') && html.includes('linear.app'));
  assert.equal(html.split('See the full diff').length - 1, 2);
});

test('user-controlled text is escaped in the HTML', () => {
  const evil = item({
    monitor: { id: 'm', url: 'https://x.test/<script>alert(1)</script>' },
    alert: {
      id: 1, severity: 'minor',
      summary: { headline: '<img src=x onerror=1>', score: 1, count: 1, changes: [{ key: 'font.body', kind: 'changed', severity: 'minor', from: '<b>', to: '"q"' }] },
    },
  });
  const { html } = renderDigestEmail({ items: [evil] });
  assert.ok(!html.includes('<script>alert'));
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;img src=x onerror=1&gt;'));
});

test('lengths carry their unit and a reassigned role says so', () => {
  const summary = {
    headline: 'Primary colour changed', score: 3.8, count: 2,
    changes: [
      { key: 'type.size.h1', label: 'H1 size', kind: 'changed', severity: 'minor', from: 48, to: 72, unit: 'px' },
      { key: 'colors.role.accent', label: 'Accent colour', kind: 'added', severity: 'minor', from: null, to: '#003b95', reassigned: true },
    ],
  };
  const { html, text } = renderDigestEmail({ items: [item({ alert: { id: 2, severity: 'minor', summary } })] });
  assert.match(text, /H1 size changed: 48px -> 72px/);
  assert.match(text, /Accent colour reassigned: none -> #003b95/);
  assert.match(html, />48px</);
  assert.match(html, /reassigned/);
});

test('transactional emails carry a heading, a link and a plain text part', () => {
  const m = { url: 'https://example.com' };
  for (const r of [
    renderFailingEmail({ monitor: m, error: 'timeout' }),
    renderQuotaEmail({ count: 3 }),
    renderPlanEndedEmail({ count: 1 }),
    renderPausedEmail({ monitor: m }),
  ]) {
    assert.ok(r.subject && r.html.includes('<a ') && r.text.includes('https://designlang.app'));
  }
  assert.match(renderFailingEmail({ monitor: m }).subject, /Can't reach example\.com/);
  assert.match(renderQuotaEmail({ count: 3 }).text, /3 monitors are paused/);
});

test('value and key helpers', () => {
  assert.deepEqual(formatValue('#ABCDEF'), { text: '#abcdef', hex: '#abcdef' });
  assert.equal(formatValue(null).text, 'none');
  assert.ok(formatValue('x'.repeat(100)).text.length <= 60);
  assert.equal(humanizeKey('colors.role.primary'), 'Colors role primary');
  assert.equal(hostOf('https://www.a.com/x'), 'a.com');
});

test('with no RESEND_API_KEY the email is logged, not sent', async () => {
  const logs = [];
  let called = false;
  const r = await sendEmail({ to: 'a@b.co', subject: 'S', html: '<p>x</p>', text: 'plain body' }, {
    env: {}, fetchImpl: async () => { called = true; }, log: (s) => logs.push(s),
  });
  assert.deepEqual(r, { sent: false, logged: true });
  assert.equal(called, false);
  assert.match(logs[0], /a@b\.co/);
  assert.match(logs[0], /plain body/);
});

test('with a key it posts to Resend with the from address and headers', async () => {
  let req;
  const r = await sendEmail(
    { to: 'a@b.co', subject: 'S', html: '<p>x</p>', text: 't', headers: { 'List-Unsubscribe': '<u>' } },
    {
      env: { RESEND_API_KEY: 're_123', ALERTS_FROM: 'designlang <alerts@designlang.app>' },
      fetchImpl: async (url, init) => { req = { url, init }; return { ok: true, json: async () => ({ id: 'em_1' }) }; },
    },
  );
  assert.deepEqual(r, { sent: true, id: 'em_1' });
  assert.equal(req.url, 'https://api.resend.com/emails');
  assert.equal(req.init.headers.authorization, 'Bearer re_123');
  const body = JSON.parse(req.init.body);
  assert.equal(body.from, 'designlang <alerts@designlang.app>');
  assert.deepEqual(body.to, ['a@b.co']);
  assert.equal(body.headers['List-Unsubscribe'], '<u>');
});

test('a Resend error or a network failure is returned, never thrown', async () => {
  const env = { RESEND_API_KEY: 're_1' };
  const bad = await sendEmail({ to: 'a@b.co', subject: 's', html: '', text: '' }, {
    env, fetchImpl: async () => ({ ok: false, status: 422, json: async () => ({ message: 'bad from' }) }),
  });
  assert.equal(bad.sent, false);
  assert.match(bad.error, /422.*bad from/);
  const down = await sendEmail({ to: 'a@b.co', subject: 's', html: '', text: '' }, {
    env, fetchImpl: async () => { throw new Error('ECONNRESET'); },
  });
  assert.match(down.error, /ECONNRESET/);
});
