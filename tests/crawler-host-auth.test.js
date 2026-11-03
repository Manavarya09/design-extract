import { test } from 'node:test';
import assert from 'node:assert/strict';
import https from 'node:https';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crawlPage, httpsOrigin, withoutSecret } from '../src/crawler.js';

const KEY = 'x-staging-key';
const SECRET = 'sekret-123';

test('httpsOrigin accepts https only and keeps the port', () => {
  assert.equal(httpsOrigin('https://a.test:8443/x?y'), 'https://a.test:8443');
  assert.equal(httpsOrigin('http://a.test'), null);
  assert.equal(httpsOrigin('nope'), null);
});

test('withoutSecret removes the credential header case-insensitively', () => {
  const out = withoutSecret({ [KEY]: SECRET, accept: '*/*' }, { 'X-Staging-Key': SECRET });
  assert.deepEqual(out, { accept: '*/*' });
});

test('a redirect to a second origin does not carry the header, over a real browser', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'hostauth-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(dir, 'k.pem'), '-out', join(dir, 'c.pem'),
    '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'], { stdio: 'ignore' });
  const tls = { key: readFileSync(join(dir, 'k.pem')), cert: readFileSync(join(dir, 'c.pem')) };

  const seen = { a: [], b: [] };
  const mk = (name, handler) => new Promise((res) => {
    const s = https.createServer(tls, (rq, rs) => { seen[name].push({ path: rq.url, key: rq.headers[KEY] ?? null }); handler(rq, rs); });
    s.listen(0, '127.0.0.1', () => res(s));
  });
  const html = (rs, body) => { rs.writeHead(200, { 'content-type': 'text/html' }); rs.end(`<!doctype html><title>t</title><body>${body}`); };
  let a;
  const b = await mk('b', (rq, rs) => {
    if (rq.url === '/back') { rs.writeHead(302, { location: `https://127.0.0.1:${a.address().port}/after` }); return rs.end(); }
    html(rs, '<p>b</p>');
  });
  a = await mk('a', (rq, rs) => {
    if (rq.url === '/') { rs.writeHead(302, { location: `https://127.0.0.1:${b.address().port}/back` }); return rs.end(); }
    html(rs, '<p>a</p>');
  });
  t.after(() => { a.close(); b.close(); });

  const aOrigin = `https://127.0.0.1:${a.address().port}`;
  await crawlPage(`${aOrigin}/`, {
    insecure: true,
    hostAuth: { origin: aOrigin, headers: { 'X-Staging-Key': SECRET } },
  }).catch(() => {});   // extraction may fail on the bare fixture; only the wire matters

  assert.ok(seen.a.some((r) => r.path === '/' && r.key === SECRET), 'first hop on the origin carries the header');
  assert.ok(seen.b.length > 0, 'redirect reached the second origin');
  assert.deepEqual(seen.b.filter((r) => r.key !== null), [], 'second origin never sees the header');
  const after = seen.a.find((r) => r.path === '/after');
  if (after) assert.equal(after.key, null, 'coming back after leaving the origin is not trusted either');
});

test('hostAuth with a non-https origin is refused', async () => {
  await assert.rejects(crawlPage('http://127.0.0.1:1/', { hostAuth: { origin: 'http://127.0.0.1:1', headers: { A: 'b' } } }), /https origin/);
});
