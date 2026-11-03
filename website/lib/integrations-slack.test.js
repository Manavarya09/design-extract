import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateSlackWebhook, buildAlertMessage, buildWeeklyMessage, buildTestMessage, sendSlack, swatch, esc,
} from './integrations/slack.js';
import { encryptSecret, decryptSecret, integrationsConfigured } from './integrations/crypto.js';
import { handleSlack } from './integrations/api.js';
import { createLimiter } from './context/limiter.js';

const GOOD = 'https://hooks.slack.com/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234';
const SECRET = 'x'.repeat(40);
const publicChecker = { check: async () => ({ ok: true }) };

// ---- URL validation ----

test('a classic Slack webhook is accepted and masked for display', () => {
  const v = validateSlackWebhook(`  ${GOOD}  `);
  assert.equal(v.ok, true);
  assert.equal(v.url, GOOD);
  assert.ok(!v.hint.includes('abcdEFGH1234abcdEFGH'), 'the secret part never appears in the hint');
  assert.match(v.hint, /^hooks\.slack\.com\/services\/\.\.\.\/1234$/);
});

test('anything that is not exactly an https hooks.slack.com webhook is refused', () => {
  const bad = [
    '', null, undefined, 42,
    'http://hooks.slack.com/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234',
    'https://hooks.slack.com.evil.example/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234',
    'https://evil.example/hooks.slack.com/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234',
    'https://user:pw@hooks.slack.com/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234',
    'https://hooks.slack.com:8443/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234',
    'https://hooks.slack.com/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234?x=1',
    'https://hooks.slack.com/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234#frag',
    'https://hooks.slack.com/triggers/T0123ABCD/123/abcdEFGH1234abcdEFGH1234',
    'https://hooks.slack.com/services/T0123ABCD/B0123ABCD',
    'https://hooks.slack.com/services/../admin',
    'https://127.0.0.1/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234',
    'https://hooks.slack-gov.com/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234',
    `${GOOD}${'a'.repeat(300)}`,
  ];
  for (const u of bad) assert.equal(validateSlackWebhook(u).ok, false, String(u));
});

// ---- payloads ----

const summary = {
  headline: '2 changes, led by colors role primary', host: 'stripe.com', score: 12.34, severity: 'major', count: 8,
  changes: [
    { key: 'colors.role.primary', label: 'Colors role primary', kind: 'changed', severity: 'major', from: '#635bff', to: '#d4f56b' },
    { key: 'font.body', label: 'Font body', kind: 'changed', severity: 'minor', from: 'Inter', to: 'Söhne' },
    { key: 'colors.palette:#111111', label: 'Palette', kind: 'removed', severity: 'patch', from: '#111111', to: null },
  ],
};

test('an alert is a Block Kit message with the summary, swatches as text and a diff link', () => {
  const m = buildAlertMessage({ summary, severity: 'major', url: 'https://stripe.com/', diffUrl: 'https://designlang.app/projects/diff?id=p&a=1&b=2' });
  assert.match(m.text, /stripe\.com/);
  assert.equal(m.blocks[0].type, 'header');
  assert.match(m.blocks[0].text.text, /stripe\.com/);
  const body = JSON.stringify(m.blocks);
  assert.match(body, /Major/);
  assert.match(body, /12\.3 \/ 100/);
  assert.match(body, /`#635bff`/);
  assert.match(body, /`#d4f56b`/);
  assert.match(body, /and 5 more in the full diff/);
  assert.match(body, /<https:\/\/designlang\.app\/projects\/diff\?id=p&a=1&b=2\|See the full diff>/);
  assert.ok(m.blocks.length <= 50);
  for (const b of m.blocks) if (b.text?.type === 'mrkdwn') assert.ok(b.text.text.length <= 3000);
});

test('text from a monitored site cannot ping a channel or break out of the link', () => {
  const evil = { ...summary, headline: '<!channel> look <@U123|x>', changes: [{ key: 'font.body', kind: 'changed', from: 'A`<!here>', to: 'B', severity: 'minor' }] };
  const m = buildAlertMessage({ summary: evil, severity: 'minor', url: 'https://x.example', diffUrl: 'https://x.example/a|b>c' });
  const body = JSON.stringify(m);
  assert.ok(!body.includes('<!channel>') && !body.includes('<!here>') && !body.includes('<@U123'));
  assert.ok(!body.includes('See the full diff'), 'an unsafe link is left out');
  assert.equal(esc('<a>&'), '&lt;a&gt;&amp;');
});

test('swatch maps a hex to the nearest colour square', () => {
  assert.equal(swatch('#ff0000'), '🟥');
  assert.equal(swatch('#00aa00'), '🟩');
  assert.equal(swatch('#2255dd'), '🟦');
  assert.equal(swatch('#8a4fe0'), '🟪');
  assert.equal(swatch('#000000'), '⬛');
  assert.equal(swatch('#fafafa'), '⬜');
  assert.equal(swatch('red'), '');
});

test('the weekly message lists each site with its trend and caps the block count', () => {
  const site = (i) => ({
    host: `site${i}.example`, url: `https://site${i}.example`, checks: 7, failed: 0, latest: 4.5, spark: '▁▃█', trendLabel: 'up 3.0',
    topChanges: i % 2 ? summary.changes.slice(0, 1) : [], diffUrl: 'https://designlang.app/projects/diff?id=p&a=1&b=2',
  });
  const report = { weekLabel: 'Nov 2 to Nov 9', totals: { changes: 4, sitesChanged: 2 }, sites: Array.from({ length: 30 }, (_, i) => site(i)) };
  const m = buildWeeklyMessage({ report, siteUrl: 'https://designlang.app' });
  assert.ok(m.blocks.length <= 50);
  const text = JSON.stringify(m.blocks);
  assert.match(text, /Weekly design report, Nov 2 to Nov 9/);
  assert.match(text, /site0\.example/);
  assert.match(text, /▁▃█/);
  assert.match(text, /_No changes\._/);
  assert.match(text, /\/integrations/);
  assert.equal(buildTestMessage().blocks.length, 1);
});

// ---- sending ----

test('sendSlack posts JSON to the validated URL, without following redirects', async () => {
  let seen;
  const res = await sendSlack(GOOD, buildTestMessage(), {
    checker: publicChecker,
    fetchImpl: async (url, init) => { seen = { url, init }; return new Response('ok', { status: 200 }); },
  });
  assert.deepEqual(res, { ok: true });
  assert.equal(seen.url, GOOD);
  assert.equal(seen.init.redirect, 'manual');
  assert.equal(seen.init.method, 'POST');
  assert.ok(JSON.parse(seen.init.body).blocks);
});

test('sendSlack refuses a bad URL or a non-public address before any request is made', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; return new Response('ok'); };
  assert.equal((await sendSlack('https://evil.example/x', {}, { fetchImpl, checker: publicChecker })).ok, false);
  const priv = await sendSlack(GOOD, {}, { fetchImpl, checker: { check: async () => ({ ok: false, reason: 'private address' }) } });
  assert.equal(priv.ok, false);
  assert.equal(calls, 0);
});

test('sendSlack reports a dead webhook, rate limits, redirects and network failures', async () => {
  const run = (impl) => sendSlack(GOOD, {}, { checker: publicChecker, fetchImpl: impl });
  assert.equal((await run(async () => new Response('no_service', { status: 404 }))).revoked, true);
  assert.equal((await run(async () => new Response('x', { status: 429 }))).retry, true);
  const redirect = await run(async () => new Response(null, { status: 302, headers: { location: 'http://169.254.169.254/' } }));
  assert.equal(redirect.ok, false);
  const down = await run(async () => { throw new Error('ECONNRESET'); });
  assert.equal(down.ok, false);
  assert.ok(!JSON.stringify(down).includes(GOOD), 'errors never echo the webhook');
});

// ---- encryption ----

test('secrets round-trip and fail closed on a wrong key or tampering', () => {
  const blob = encryptSecret(GOOD, SECRET);
  assert.ok(!blob.includes('hooks.slack.com'));
  assert.equal(decryptSecret(blob, SECRET), GOOD);
  assert.notEqual(encryptSecret(GOOD, SECRET), blob, 'a fresh salt and iv every time');
  assert.throws(() => decryptSecret(blob, 'y'.repeat(40)));
  const parts = blob.split('.');
  parts[4] = Buffer.from('tampered').toString('base64url');
  assert.throws(() => decryptSecret(parts.join('.'), SECRET));
  assert.throws(() => encryptSecret('x', 'short'));
  assert.equal(integrationsConfigured({ INTEGRATIONS_SECRET: SECRET }), true);
  assert.equal(integrationsConfigured({}), false);
});

// ---- the route handler ----

function world({ sendResult = { ok: true } } = {}) {
  const w = { row: null, sent: [] };
  w.deps = {
    secret: SECRET,
    limiter: createLimiter(),
    getUser: async (req) => (req.headers.get('authorization') ? { id: 'u1' } : null),
    send: async (url, msg) => { w.sent.push([url, msg]); return sendResult; },
    store: {
      get: async () => w.row,
      upsert: async (_u, f) => { w.row = { alerts: true, weekly_report: true, ...f }; return w.row; },
      update: async (_u, p) => { if (!w.row) return null; w.row = { ...w.row, ...p }; return w.row; },
      remove: async () => { w.row = null; },
    },
  };
  return w;
}
const req = (method, body) => new Request('https://x.example/api/integrations/slack', {
  method, headers: { authorization: 'Bearer t', 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }),
});

test('connecting sends a test message first and stores only the encrypted URL', async () => {
  const w = world();
  const res = await handleSlack(req('POST', { url: GOOD }), w.deps);
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.connected, true);
  assert.equal(body.sent, true);
  assert.ok(!JSON.stringify(body).includes('abcdEFGH'), 'the response has no secret');
  assert.equal(w.sent.length, 1);
  assert.ok(!w.row.secret_enc.includes('hooks.slack.com'));
  assert.equal(decryptSecret(w.row.secret_enc, SECRET), GOOD);
  const status = await (await handleSlack(req('GET'), w.deps)).json();
  assert.equal(status.secret_enc, undefined);
});

test('a webhook that fails its test message is not saved', async () => {
  const w = world({ sendResult: { ok: false, error: 'Slack says this webhook no longer exists.' } });
  const res = await handleSlack(req('POST', { url: GOOD }), w.deps);
  assert.equal(res.status, 422);
  assert.equal(w.row, null);
});

test('a non-Slack URL is a 400 and sends nothing', async () => {
  const w = world();
  const res = await handleSlack(req('POST', { url: 'https://evil.example/services/T0123ABCD/B0123ABCD/abcdEFGH1234abcdEFGH1234' }), w.deps);
  assert.equal(res.status, 400);
  assert.equal(w.sent.length, 0);
});

test('test, toggle and disconnect work on the stored webhook; signed-out and unconfigured are refused', async () => {
  const w = world();
  await handleSlack(req('POST', { url: GOOD }), w.deps);
  const tested = await handleSlack(req('POST', { test: true }), w.deps);
  assert.equal(tested.status, 200);
  assert.equal(w.sent[1][0], GOOD);
  const patched = await (await handleSlack(req('PATCH', { weekly_report: false }), w.deps)).json();
  assert.equal(patched.weekly_report, false);
  assert.equal((await handleSlack(req('PATCH', { weekly_report: 'no' }), w.deps)).status, 400);
  assert.equal((await handleSlack(req('DELETE'), w.deps)).status, 200);
  assert.equal(w.row, null);
  assert.equal((await handleSlack(req('POST', { test: true }), w.deps)).status, 404);

  const anon = await handleSlack(new Request('https://x.example/', { method: 'GET' }), w.deps);
  assert.equal(anon.status, 401);
  assert.equal((await handleSlack(req('GET'), { ...w.deps, secret: '' })).status, 503);
});

test('test messages are rate limited per user', async () => {
  const w = world();
  let last;
  for (let i = 0; i < 8; i++) last = await handleSlack(req('POST', { url: GOOD }), w.deps);
  assert.equal(last.status, 429);
});
