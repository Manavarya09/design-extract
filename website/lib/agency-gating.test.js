import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeFeatures, gate } from './agency/features.js';
import { parseAuthInput, engineAuthFor, describeAuth, authAad } from './agency/auth.js';
import { normalizeBrand, logoProblem } from './agency/brand.js';

const row = (o) => normalizeFeatures(o);

test('free gets nothing, pro gets the API only, agency gets everything', () => {
  const free = row({ plan: 'free' });
  const pro = row({ plan: 'pro', api_access: true, api_rate_per_min: 10 });
  const agency = row({ plan: 'agency', white_label: true, api_access: true, bulk_access: true, auth_crawl: true, api_rate_per_min: 120, bulk_max_urls: 100 });
  for (const f of ['white_label', 'bulk_access', 'auth_crawl', 'api_access']) assert.equal(gate(agency, f), null);
  assert.equal(gate(pro, 'api_access'), null);
  for (const f of ['white_label', 'bulk_access', 'auth_crawl']) assert.equal(gate(pro, f).code, 'plan_required');
  for (const f of ['white_label', 'bulk_access', 'auth_crawl', 'api_access']) assert.equal(gate(free, f).status, 403);
});

test('missing or odd database values mean no', () => {
  assert.equal(gate(row(null), 'api_access').code, 'plan_required');
  assert.equal(gate(row({ api_access: 'true' }), 'api_access').code, 'plan_required');
  assert.equal(row({ api_rate_per_min: -5 }).api_rate_per_min, 0);
  assert.throws(() => gate(row({}), 'nope'));
});

test('the refusal names the plan', () => {
  assert.match(gate(row({}), 'white_label').error, /Agency plan/);
  assert.match(gate(row({}), 'api_access').error, /Pro plan and above/);
});

test('the migration seeds every plan and covers either merge order', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261111000500_agency.sql', import.meta.url), 'utf8');
  assert.match(sql, /add column if not exists white_label boolean/);
  assert.match(sql, /add column if not exists api_access boolean/);
  for (const k of ['free', 'pro', 'team', 'agency']) assert.match(sql, new RegExp(`\\('${k}',`));
  assert.match(sql, /create trigger plans_agency_flags before insert on public\.plans/);
  assert.match(sql, /update public\.plans p set/);
  // pro gets the API but not the agency features
  assert.match(sql, /\('pro',\s+false, true,\s+false, false,\s+10,\s+0\)/);
  assert.match(sql, /\('agency', true,\s+true,\s+true,\s+true,\s+120, 100\)/);
});

test('brand validation: colours, logo type and size', () => {
  const png = 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).toString('base64');
  assert.equal(normalizeBrand({ name: 'Acme Studio', primary_color: '#112233', accent_color: '#aabbcc', logo: png }).ok, true);
  assert.equal(normalizeBrand({ name: '' }).ok, false);
  assert.equal(normalizeBrand({ name: 'A', primary_color: 'red' }).ok, false);
  assert.equal(normalizeBrand({ name: 'A', primary_color: '#fff' }).ok, false);
  assert.ok(logoProblem('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='), 'svg is refused');
  assert.ok(logoProblem('https://evil.test/logo.png'), 'a URL is refused');
  const fake = 'data:image/png;base64,' + Buffer.from('not a png at all').toString('base64');
  assert.ok(logoProblem(fake), 'bytes must match the type');
  assert.ok(logoProblem('data:image/png;base64,' + 'A'.repeat(230_000)));
  const b = normalizeBrand({ name: ' Acme\u0000 ', footer: 'x'.repeat(500) });
  assert.equal(b.value.name, 'Acme');
  assert.equal(b.value.footer.length, 200);
});

test('credentials parse by kind and reject header injection', () => {
  assert.equal(parseAuthInput({ kind: 'basic', username: 'u', password: 'p' }).ok, true);
  assert.equal(parseAuthInput({ kind: 'basic', username: 'u:x', password: 'p' }).ok, false);
  assert.deepEqual(parseAuthInput({ kind: 'cookie', cookie: 'a=1; b=2' }).secret.cookies, [{ name: 'a', value: '1' }, { name: 'b', value: '2' }]);
  assert.equal(parseAuthInput({ kind: 'cookie', cookie: 'novalue' }).ok, false);
  assert.equal(parseAuthInput({ kind: 'header', header_name: 'X-Staging-Key', header_value: 'k' }).ok, true);
  for (const bad of ['Host', 'cookie', 'Content-Length', 'X Bad', 'a:b', '']) {
    assert.equal(parseAuthInput({ kind: 'header', header_name: bad, header_value: 'v' }).ok, false, bad);
  }
  assert.equal(parseAuthInput({ kind: 'header', header_name: 'X-A', header_value: 'v\r\nX-B: 1' }).ok, false);
  assert.equal(parseAuthInput({ kind: 'oauth' }).ok, false);
});

test('a credential is used for its own host only', () => {
  const basic = { host: 'staging.acme.com', kind: 'basic', secret: { username: 'u', password: 'p' } };
  const hit = engineAuthFor('https://staging.acme.com/pricing?x=1', basic);
  assert.equal(hit.hostAuth.origin, 'https://staging.acme.com');
  assert.equal(hit.hostAuth.host, 'staging.acme.com');
  for (const url of ['https://acme.com/', 'https://evil.com/', 'https://staging.acme.com.evil.com/', 'https://x.staging.acme.com/', 'not a url']) {
    assert.equal(engineAuthFor(url, basic), null, url);
  }
  const cookie = engineAuthFor('https://staging.acme.com/', { host: 'staging.acme.com', kind: 'cookie', secret: { cookies: [{ name: 's', value: 'v' }] } });
  assert.deepEqual(cookie.hostAuth, { host: 'staging.acme.com', origin: 'https://staging.acme.com', cookies: [{ name: 's', value: 'v' }] });
  assert.equal(engineAuthFor('http://staging.acme.com/', basic), null);
  const header = engineAuthFor('https://staging.acme.com/', { host: 'staging.acme.com', kind: 'header', secret: { name: 'X-K', value: 'v' } });
  assert.deepEqual(header.hostAuth.headers, { 'X-K': 'v' });
  assert.equal(engineAuthFor('https://staging.acme.com/', null), null);
});

test('describing a credential never includes its value', () => {
  const d = JSON.stringify(describeAuth({ host: 'h.com', kind: 'basic', secret: { username: 'topsecret', password: 'hunter2' } }));
  assert.ok(!d.includes('topsecret') && !d.includes('hunter2'));
  assert.equal(authAad('p1', 'h.com'), 'project_auth:p1:h.com');
});
