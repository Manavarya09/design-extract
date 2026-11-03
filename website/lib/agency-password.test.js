import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword, verifyPassword, passwordProblem, signAccess, verifyAccess, expiryFromDays,
  readCookie, accessCookieName,
} from './agency/password.js';
import { encryptSecret, decryptSecret, agencySecretProblem } from './agency/crypto.js';

const SECRET = 'x'.repeat(40);

test('passwords are hashed with scrypt and a fresh salt', async () => {
  const a = await hashPassword('correct horse');
  const b = await hashPassword('correct horse');
  assert.match(a, /^scrypt\$16384\$8\$1\$[\w-]+\$[\w-]+$/);
  assert.notEqual(a, b);
  assert.ok(!a.includes('correct horse'));
  assert.equal(await verifyPassword('correct horse', a), true);
  assert.equal(await verifyPassword('correct horsf', a), false);
  assert.equal(await verifyPassword('', a), false);
});

test('a malformed stored hash never verifies', async () => {
  for (const bad of ['', null, 'plain', 'scrypt$1$2$3$4', 'bcrypt$a$b$c$d$e']) {
    assert.equal(await verifyPassword('x', bad), false);
  }
});

test('password length rules', () => {
  assert.ok(passwordProblem('short'));
  assert.ok(passwordProblem('x'.repeat(129)));
  assert.equal(passwordProblem('long enough'), null);
});

test('the access cookie opens one link, for an hour, and cannot be forged', () => {
  const now = 1_700_000_000_000;
  const c = signAccess('hashA', SECRET, now);
  assert.equal(verifyAccess(c, 'hashA', SECRET, now + 1000), true);
  assert.equal(verifyAccess(c, 'hashB', SECRET, now + 1000), false, 'other link');
  assert.equal(verifyAccess(c, 'hashA', 'y'.repeat(40), now + 1000), false, 'other secret');
  assert.equal(verifyAccess(c, 'hashA', SECRET, now + 3600_000 + 1000), false, 'expired');
  const [exp, mac] = c.split('.');
  assert.equal(verifyAccess(`${Number(exp) + 99999}.${mac}`, 'hashA', SECRET, now), false, 'expiry edited');
  assert.equal(verifyAccess('garbage', 'hashA', SECRET, now), false);
});

test('expiry is 1 to 90 days from now', () => {
  const now = Date.UTC(2026, 10, 3);
  assert.equal(expiryFromDays(7, now).toISOString(), '2026-11-10T00:00:00.000Z');
  for (const bad of [0, -1, 91, 1.5, 'abc', null, undefined]) assert.equal(expiryFromDays(bad, now), null);
});

test('cookie parsing', () => {
  assert.equal(readCookie('a=1; dlr_abc=xyz; b=2', 'dlr_abc'), 'xyz');
  assert.equal(readCookie('a=1', 'dlr_abc'), null);
  assert.equal(accessCookieName('0123456789abcdef'), 'dlr_0123456789ab');
});

test('stored credentials round-trip and are bound to their project and host', () => {
  const blob = encryptSecret('{"username":"u","password":"p"}', 'project_auth:1:staging.acme.com', SECRET);
  assert.ok(!blob.includes('username'));
  assert.equal(decryptSecret(blob, 'project_auth:1:staging.acme.com', SECRET), '{"username":"u","password":"p"}');
  assert.throws(() => decryptSecret(blob, 'project_auth:2:staging.acme.com', SECRET), 'other project');
  assert.throws(() => decryptSecret(blob, 'project_auth:1:evil.com', SECRET), 'other host');
  assert.throws(() => decryptSecret(blob, 'project_auth:1:staging.acme.com', 'z'.repeat(40)), 'other secret');
  const parts = blob.split('.');
  parts[3] = Buffer.from('tampered').toString('base64url');
  assert.throws(() => decryptSecret(parts.join('.'), 'project_auth:1:staging.acme.com', SECRET), 'tampered');
});

test('encryption refuses a missing or short AGENCY_SECRET', () => {
  assert.ok(agencySecretProblem('short'));
  assert.ok(agencySecretProblem(''));
  assert.equal(agencySecretProblem(SECRET), null);
  assert.throws(() => encryptSecret('x', 'a', 'short'));
});
