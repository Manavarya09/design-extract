import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHUNK_SIZE, COOKIE_DOMAIN, browserAuthStorage, cookieDomainFor, createCookieStorage, parseCookies, splitEncoded,
} from './session-storage.js';

// A document.cookie that behaves like a browser's for one domain: set by
// assignment ("name=value; attrs"), Max-Age=0 deletes, reading lists name=value.
function fakeDocument() {
  const jar = new Map();
  const writes = [];
  return {
    writes,
    get cookie() { return [...jar].map(([k, v]) => `${k}=${v}`).join('; '); },
    set cookie(line) {
      writes.push(line);
      const [pair, ...attrs] = line.split(';');
      const eq = pair.indexOf('=');
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1);
      if (attrs.some((a) => /^\s*max-age=0\s*$/i.test(a))) jar.delete(name);
      else jar.set(name, value);
    },
  };
}

function fakeLocal(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

test('the cookie domain covers the apex and every subdomain, nothing else', () => {
  assert.equal(cookieDomainFor('designlang.app'), COOKIE_DOMAIN);
  assert.equal(cookieDomainFor('app.designlang.app'), '.designlang.app');
  assert.equal(cookieDomainFor('APP.designlang.app.'), '.designlang.app');
  assert.equal(cookieDomainFor('www.designlang.app'), '.designlang.app');
  for (const h of ['localhost', '127.0.0.1', 'designlang.app.evil.com', 'notdesignlang.app', 'designlang.pages.dev', '']) {
    assert.equal(cookieDomainFor(h), null, h);
  }
});

test('localhost and plain http keep the Supabase default (localStorage)', () => {
  const win = (hostname, protocol) => ({ location: { hostname, protocol }, document: fakeDocument(), localStorage: fakeLocal() });
  assert.equal(browserAuthStorage(win('localhost', 'http:')), undefined);
  assert.equal(browserAuthStorage(win('designlang.app', 'http:')), undefined);
  assert.equal(browserAuthStorage(null), undefined);
  const s = browserAuthStorage(win('app.designlang.app', 'https:'));
  assert.equal(typeof s.getItem, 'function');
});

test('every cookie is scoped to .designlang.app, Secure and SameSite=Lax', () => {
  const doc = fakeDocument();
  const s = createCookieStorage({ doc });
  s.setItem('sb-x-auth-token', '{"a":1}');
  assert.equal(doc.writes.length, 1);
  assert.match(doc.writes[0], /; Domain=\.designlang\.app; Path=\/; Max-Age=\d+; SameSite=Lax; Secure$/);
  assert.equal(s.getItem('sb-x-auth-token'), '{"a":1}');
});

test('a large session is split into chunks and read back whole', () => {
  const doc = fakeDocument();
  const s = createCookieStorage({ doc });
  const big = JSON.stringify({ access_token: 'x'.repeat(5000), user: { name: 'Zoë Ünïcode ✓', meta: 'é'.repeat(900) } });
  s.setItem('k', big);
  const jar = parseCookies(doc.cookie);
  assert.ok(jar.size >= 3, `chunks: ${[...jar.keys()]}`);
  for (const [, v] of jar) assert.ok(v.length <= CHUNK_SIZE);
  assert.equal(s.getItem('k'), big);
  // Shrinking drops the old extra chunks.
  s.setItem('k', 'small');
  assert.deepEqual([...parseCookies(doc.cookie).keys()], ['k.0']);
  assert.equal(s.getItem('k'), 'small');
  s.removeItem('k');
  assert.equal(doc.cookie, '');
  assert.equal(s.getItem('k'), null);
});

test('chunks never cut through a percent escape', () => {
  const enc = encodeURIComponent('ab✓✓✓✓');
  for (let size = 3; size < 12; size += 1) {
    const parts = splitEncoded(enc, size);
    assert.equal(parts.join(''), enc);
    for (const p of parts) assert.match(p, /^(?:[^%]|%[0-9A-F]{2})+$/, `${size}: ${p}`);
    assert.equal(decodeURIComponent(parts.join('')), 'ab✓✓✓✓');
  }
});

test('a session saved in localStorage before the switch moves into the cookie', () => {
  const doc = fakeDocument();
  const legacy = fakeLocal({ 'sb-x-auth-token': '{"old":true}' });
  const s = createCookieStorage({ doc, legacy });
  assert.equal(s.getItem('sb-x-auth-token'), '{"old":true}');
  assert.equal(legacy.getItem('sb-x-auth-token'), null);
  assert.equal(s.getItem('sb-x-auth-token'), '{"old":true}', 'now read from the cookie');
  assert.equal(s.getItem('other'), null);
});

test('two hosts sharing the cookie jar share the session', () => {
  const doc = fakeDocument(); // the browser's jar for .designlang.app
  const marketing = createCookieStorage({ doc, legacy: fakeLocal() });
  const app = createCookieStorage({ doc, legacy: fakeLocal() });
  marketing.setItem('sb-x-auth-token', '{"signed":"in"}');
  marketing.setItem('sb-x-auth-token-code-verifier', 'verifier');
  assert.equal(app.getItem('sb-x-auth-token'), '{"signed":"in"}');
  assert.equal(app.getItem('sb-x-auth-token-code-verifier'), 'verifier', 'the PKCE verifier crosses hosts for the OAuth return');
  app.removeItem('sb-x-auth-token');
  assert.equal(marketing.getItem('sb-x-auth-token'), null, 'signing out on one host signs out on both');
});
