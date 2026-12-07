import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  GateError, gateState, grantAccess, hashPassword, isProtected, passwordProblem, scopeOf, unlock,
} from './dssite/access.js';

const SECRET = 'test-secret';

// A stand-in for the two SQL functions: the same rules as dssite_unlock_begin.
function fakeDb(site) {
  const s = { fail_count: 0, window: null, locked_until: null, ...site };
  const calls = [];
  return {
    calls,
    s,
    async rpc(name) {
      calls.push(name);
      if (name === 'dssite_unlock_success') { s.fail_count = 0; s.window = null; s.locked_until = null; return { data: null, error: null }; }
      if (!s.enabled) return { data: { state: 'missing' }, error: null };
      if (!s.password_hash) return { data: { state: 'open' }, error: null };
      const now = Date.now();
      if (s.locked_until && s.locked_until > now) return { data: { state: 'locked', until: s.locked_until }, error: null };
      if (!s.window || s.window < now - 15 * 60e3) { s.fail_count = 0; s.window = now; }
      if (s.fail_count >= 5) { s.locked_until = now + 15 * 60e3; return { data: { state: 'locked', until: s.locked_until }, error: null }; }
      s.fail_count += 1;
      return { data: { state: 'ok', password_hash: s.password_hash }, error: null };
    },
  };
}

const makeSite = async (password = 'correct horse') => ({
  id: 'site-1', enabled: true, password_hash: password ? await hashPassword(password) : null,
});

test('password rules: 8 to 128 characters', () => {
  assert.ok(passwordProblem('short'));
  assert.ok(passwordProblem('x'.repeat(129)));
  assert.equal(passwordProblem('long enough'), null);
});

test('a site without a password is open to everyone', async () => {
  const site = await makeSite(null);
  assert.equal(isProtected(site), false);
  assert.equal(gateState(site, null, SECRET), 'open');
});

test('a protected site is locked without a valid access token', async () => {
  const site = await makeSite();
  assert.equal(isProtected(site), true);
  assert.equal(gateState(site, null, SECRET), 'locked');
  assert.equal(gateState(site, 'garbage', SECRET), 'locked');
  assert.equal(gateState(site, grantAccess(site, SECRET), SECRET), 'granted');
});

test('an access token is bound to the site, the secret, the password and the clock', async () => {
  const site = await makeSite();
  const now = Date.now();
  const token = grantAccess(site, SECRET, now);
  assert.equal(gateState({ ...site, id: 'site-2' }, token, SECRET, now), 'locked');
  assert.equal(gateState(site, token, 'other-secret', now), 'locked');
  assert.equal(gateState(site, token, SECRET, now + 7 * 3600e3), 'locked', 'expires');
  const changed = { ...site, password_hash: await hashPassword('a new password') };
  assert.notEqual(scopeOf(site), scopeOf(changed));
  assert.equal(gateState(changed, token, SECRET, now), 'locked', 'a new password signs everyone out');
});

test('the right password unlocks and returns a working token', async () => {
  const db = fakeDb(await makeSite());
  const { token } = await unlock(db, db.s, 'correct horse', { secret: SECRET });
  assert.equal(gateState(db.s, token, SECRET), 'granted');
  assert.equal(db.s.fail_count, 0);
  assert.ok(db.calls.includes('dssite_unlock_success'));
});

test('a wrong password is refused and counted', async () => {
  const db = fakeDb(await makeSite());
  await assert.rejects(unlock(db, db.s, 'nope nope nope', { secret: SECRET }), (e) => e instanceof GateError && e.code === 'wrong_password' && e.status === 401);
  assert.equal(db.s.fail_count, 1);
  assert.ok(!db.calls.includes('dssite_unlock_success'));
  await assert.rejects(unlock(db, db.s, undefined, { secret: SECRET }), (e) => e.code === 'wrong_password');
});

test('five wrong attempts lock the site, even for the right password', async () => {
  const db = fakeDb(await makeSite());
  for (let i = 0; i < 5; i += 1) {
    await assert.rejects(unlock(db, db.s, 'wrong wrong', { secret: SECRET }), (e) => e.code === 'wrong_password');
  }
  await assert.rejects(unlock(db, db.s, 'wrong wrong', { secret: SECRET }), (e) => e.code === 'locked' && e.status === 429);
  await assert.rejects(unlock(db, db.s, 'correct horse', { secret: SECRET }), (e) => e.code === 'locked');
});

test('parallel guesses cannot beat the counter: it runs before any check', async () => {
  const db = fakeDb(await makeSite());
  const results = await Promise.allSettled(Array.from({ length: 12 }, () => unlock(db, db.s, 'wrong wrong', { secret: SECRET })));
  const codes = results.map((r) => r.reason?.code);
  assert.equal(codes.filter((c) => c === 'wrong_password').length, 5);
  assert.equal(codes.filter((c) => c === 'locked').length, 7);
});

test('an unpublished site cannot be unlocked', async () => {
  const db = fakeDb({ ...(await makeSite()), enabled: false });
  await assert.rejects(unlock(db, db.s, 'correct horse', { secret: SECRET }), (e) => e.code === 'not_found' && e.status === 404);
});

test('a database error is reported as unavailable, never as a wrong password', async () => {
  const db = { rpc: async () => ({ data: null, error: { message: 'down' } }) };
  await assert.rejects(unlock(db, { id: 'x' }, 'whatever1', { secret: SECRET }), (e) => e.code === 'unavailable' && e.status === 503);
});
