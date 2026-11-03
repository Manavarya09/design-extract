import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateApiKey, keyFromHeaders, looksLikeApiKey, sha256Hex, generateReportToken, looksLikeReportToken,
} from './agency/secrets.js';
import { createKeyLimiter } from './agency/ratelimit.js';

test('API keys start with dla_, are unique, and only the hash is derived', () => {
  const a = generateApiKey();
  const b = generateApiKey();
  assert.match(a.key, /^dla_[A-Za-z0-9_-]{43}$/);
  assert.notEqual(a.key, b.key);
  assert.equal(a.hash, sha256Hex(a.key));
  assert.match(a.hash, /^[0-9a-f]{64}$/);
  assert.ok(!a.hash.includes(a.key.slice(4, 12)));
  assert.equal(a.prefix, a.key.slice(0, 8));
  assert.ok(a.prefix.length < a.key.length / 2, 'the display prefix is short');
});

test('the hash is stable and sensitive to every character', () => {
  const { key, hash } = generateApiKey();
  assert.equal(sha256Hex(key), hash);
  assert.notEqual(sha256Hex(key + 'x'), hash);
  assert.notEqual(sha256Hex(key.replace(/.$/, key.endsWith('A') ? 'B' : 'A')), hash);
});

test('keyFromHeaders reads Bearer and X-API-Key, and rejects look-alikes', () => {
  const { key } = generateApiKey();
  assert.equal(keyFromHeaders(new Headers({ authorization: `Bearer ${key}` })), key);
  assert.equal(keyFromHeaders(new Headers({ 'x-api-key': key })), key);
  assert.equal(keyFromHeaders(new Headers({ authorization: `bearer ${key}` })), key);
  assert.equal(keyFromHeaders(new Headers({ authorization: 'Bearer eyJhbGciOi.supabase.jwt' })), null);
  assert.equal(keyFromHeaders(new Headers({ authorization: `Bearer ${key}x` })), null);
  assert.equal(keyFromHeaders(new Headers()), null);
  assert.equal(looksLikeApiKey('dla_short'), false);
});

test('report tokens are 256 bits and unguessable in shape', () => {
  const seen = new Set();
  for (let i = 0; i < 50; i++) {
    const { token, hash } = generateReportToken();
    assert.ok(looksLikeReportToken(token));
    assert.equal(token.length, 43);
    assert.equal(hash, sha256Hex(token));
    seen.add(token);
  }
  assert.equal(seen.size, 50);
  assert.equal(looksLikeReportToken('../etc/passwd'), false);
});

test('rate limit is per key, per minute, and resets', () => {
  let t = 1_000_000;
  const take = createKeyLimiter({ now: () => t });
  for (let i = 0; i < 3; i++) assert.equal(take('k1', 3).allowed, true);
  const over = take('k1', 3);
  assert.equal(over.allowed, false);
  assert.equal(over.remaining, 0);
  assert.ok(over.resetMs > 0 && over.resetMs <= 60_000);
  assert.equal(take('k2', 3).allowed, true, 'another key has its own window');
  t += 60_001;
  assert.equal(take('k1', 3).allowed, true, 'a new window opens');
});

test('a limit of zero refuses everything', () => {
  const take = createKeyLimiter();
  assert.equal(take('k', 0).allowed, false);
});
