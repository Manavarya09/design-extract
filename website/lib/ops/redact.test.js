import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRedactor, hashId, userHashFromAuthHeader, secretValues } from './redact.js';
import { createLogger, captureConsole } from './log.js';

const redact = createRedactor({ env: { SUPABASE_SERVICE_ROLE_KEY: 'srv-role-key-0123456789', PATH: '/usr/bin' } });
const jwt = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ sub: 'user-123' })).toString('base64url')}.sig-abcdefgh`;

test('sensitive keys are replaced whatever the value', () => {
  const out = redact({ authorization: 'Bearer abc', password: 'x', email: 'a@b.co', apiKey: 'k', user_email: 'a@b.co', ok: 'fine', nested: { token: 't', n: 1 } });
  assert.equal(out.authorization, '[redacted]');
  assert.equal(out.password, '[redacted]');
  assert.equal(out.email, '[redacted]');
  assert.equal(out.apiKey, '[redacted]');
  assert.equal(out.user_email, '[redacted]');
  assert.equal(out.nested.token, '[redacted]');
  assert.equal(out.nested.n, 1);
  assert.equal(out.ok, 'fine');
});

test('strings are scrubbed for tokens, keys, emails and URL credentials', () => {
  const s = redact.scrub(`call failed for jane@example.com with ${jwt} and Bearer abcdef123456 at https://u:pw@host.io/x?token=zzz&a=1 key sk_live_abcdefghijkl`);
  for (const leak of ['jane@example.com', jwt, 'abcdef123456', 'u:pw', 'zzz', 'sk_live_abcdefghijkl']) assert.ok(!s.includes(leak), `leaked ${leak}`);
  assert.match(s, /a=1/);
});

test('exact values of secret env vars are removed anywhere', () => {
  assert.deepEqual(secretValues({ SOME_API_KEY: 'longenoughvalue', SHORT_TOKEN: 'abc', HOME: '/home/x' }), ['longenoughvalue']);
  assert.equal(redact.scrub('using srv-role-key-0123456789 now'), 'using [secret] now');
});

test('errors, cycles, binary and depth are handled', () => {
  const a = { name: 'a' }; a.self = a;
  const out = redact({ err: new Error('failed for bob@x.org'), a, buf: Buffer.from('abc') });
  assert.ok(!JSON.stringify(out).includes('bob@x.org'));
  assert.equal(out.a.self, '[circular]');
  assert.equal(out.buf, '[binary 3 bytes]');
});

test('user ids are hashed, never logged raw, and the token is not recoverable', () => {
  const h = hashId('user-123', 'salt');
  assert.equal(h, hashId('user-123', 'salt'));
  assert.notEqual(h, hashId('user-124', 'salt'));
  assert.equal(h.length, 12);
  assert.equal(userHashFromAuthHeader(`Bearer ${jwt}`, 'salt'), h);
  assert.equal(userHashFromAuthHeader('Bearer not-a-jwt'), null);
  assert.equal(userHashFromAuthHeader(undefined), null);
});

test('the logger writes one redacted JSON object per line', () => {
  const lines = [];
  const log = createLogger({ write: (l) => lines.push(l), now: () => new Date('2026-11-03T00:00:00Z'), base: { service: 'api' }, level: 'info', redact });
  log.info('request done for jane@example.com', { reqId: 'r1', headers: { authorization: `Bearer ${jwt}`, 'x-ok': 'y' }, user: 'abc' });
  log.debug('hidden');
  assert.equal(lines.length, 1);
  const rec = JSON.parse(lines[0]);
  assert.equal(rec.service, 'api');
  assert.equal(rec.level, 'info');
  assert.equal(rec.ts, '2026-11-03T00:00:00.000Z');
  assert.equal(rec.reqId, 'r1');
  assert.equal(rec.headers.authorization, '[redacted]');
  assert.ok(!lines[0].includes('jane@example.com'));
  assert.ok(!lines[0].includes(jwt));
});

test('captureConsole routes console output through the logger and can restore it', () => {
  const lines = [];
  const log = createLogger({ write: (l) => lines.push(l), redact });
  const fake = { log() {}, info() {}, warn() {}, error() {}, debug() {} };
  const restore = captureConsole(log, fake);
  fake.log('[worker] checked', 'a@b.com', { n: 1 });
  fake.error(new Error('boom'));
  assert.equal(JSON.parse(lines[0]).level, 'info');
  assert.ok(!lines[0].includes('a@b.com'));
  assert.equal(JSON.parse(lines[1]).level, 'error');
  restore();
  assert.equal(typeof fake.log, 'function');
  assert.notEqual(fake.log.name, '');
});

test('GitHub tokens and designlang keys are redacted', () => {
  const out = redact('push with github_pat_11ABCDEFG0123456789_abcdefXYZ and ghp_0123456789abcdefABCDEF and dlk_0-123456789abcdef');
  assert.doesNotMatch(out, /github_pat_11|ghp_0123|dlk_0123/);
  assert.match(out, /\[key\]/);
});
