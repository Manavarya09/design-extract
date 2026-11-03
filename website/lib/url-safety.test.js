import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateTargetUrl, isPublicIp, normalizeHost } from './url-safety.js';

test('accepts https URL', () => {
  const r = validateTargetUrl('https://stripe.com');
  assert.equal(r.ok, true);
  assert.equal(r.url, 'https://stripe.com/');
});

test('accepts http URL on port 80', () => {
  const r = validateTargetUrl('http://example.com:80');
  assert.equal(r.ok, true);
});

test('normalizes bare hostname to https', () => {
  const r = validateTargetUrl('example.com');
  assert.equal(r.ok, true);
  assert.equal(r.url, 'https://example.com/');
});

test('rejects localhost', () => {
  const r = validateTargetUrl('http://localhost');
  assert.equal(r.ok, false);
  assert.equal(r.status, 400);
});

test('rejects *.local hostnames', () => {
  const r = validateTargetUrl('https://printer.local');
  assert.equal(r.ok, false);
});

test('rejects *.localhost hostnames', () => {
  const r = validateTargetUrl('https://app.localhost');
  assert.equal(r.ok, false);
});

test('rejects 127.0.0.1', () => {
  const r = validateTargetUrl('http://127.0.0.1');
  assert.equal(r.ok, false);
});

test('rejects 10.x private range', () => {
  const r = validateTargetUrl('http://10.1.2.3');
  assert.equal(r.ok, false);
});

test('rejects 192.168.x private range', () => {
  const r = validateTargetUrl('http://192.168.0.1');
  assert.equal(r.ok, false);
});

test('rejects 172.16–31.x private range', () => {
  const r = validateTargetUrl('http://172.20.0.5');
  assert.equal(r.ok, false);
});

test('allows 172.15.x (outside private range)', () => {
  const r = validateTargetUrl('http://172.15.0.1');
  assert.equal(r.ok, true);
});

test('rejects 169.254.x link-local', () => {
  const r = validateTargetUrl('http://169.254.0.1');
  assert.equal(r.ok, false);
});

test('rejects file:// scheme', () => {
  const r = validateTargetUrl('file://evil');
  assert.equal(r.ok, false);
});

test('rejects javascript: scheme', () => {
  const r = validateTargetUrl('javascript:alert(1)');
  assert.equal(r.ok, false);
});

test('rejects non-80/443 port', () => {
  const r = validateTargetUrl('https://example.com:22');
  assert.equal(r.ok, false);
});

test('rejects port 3000', () => {
  const r = validateTargetUrl('https://example.com:3000');
  assert.equal(r.ok, false);
});

test('rejects IPv6 loopback ::1', () => {
  const r = validateTargetUrl('http://[::1]');
  assert.equal(r.ok, false);
});

test('rejects IPv6 [::1]:3000', () => {
  const r = validateTargetUrl('http://[::1]:3000');
  assert.equal(r.ok, false);
});

test('rejects IPv6 unique-local fc00::', () => {
  const r = validateTargetUrl('http://[fc00::1]');
  assert.equal(r.ok, false);
});

test('rejects IPv6 link-local fe80::', () => {
  const r = validateTargetUrl('http://[fe80::1]');
  assert.equal(r.ok, false);
});

test('rejects IPv4-mapped IPv6 loopback ::ffff:127.0.0.1', () => {
  const r = validateTargetUrl('http://[::ffff:127.0.0.1]');
  assert.equal(r.ok, false);
});

test('rejects IPv4-mapped IPv6 in hex-piece form ::ffff:7f00:1', () => {
  // WHATWG URL parser re-serializes "::ffff:127.0.0.1" as "::ffff:7f00:1".
  const r = validateTargetUrl('http://[::ffff:7f00:1]');
  assert.equal(r.ok, false);
});

test('rejects IPv4-mapped IPv6 cloud metadata ::ffff:169.254.169.254', () => {
  const r = validateTargetUrl('http://[::ffff:169.254.169.254]');
  assert.equal(r.ok, false);
});

test('rejects IPv4-mapped IPv6 RFC1918 ::ffff:10.0.0.1', () => {
  const r = validateTargetUrl('http://[::ffff:10.0.0.1]');
  assert.equal(r.ok, false);
});

test('rejects IPv4-compatible IPv6 ::127.0.0.1', () => {
  const r = validateTargetUrl('http://[::127.0.0.1]');
  assert.equal(r.ok, false);
});

test('rejects NAT64 64:ff9b:: with private IPv4 tail', () => {
  const r = validateTargetUrl('http://[64:ff9b::169.254.169.254]');
  assert.equal(r.ok, false);
});

test('rejects fully expanded IPv4-mapped 0:0:0:0:0:ffff:7f00:1', () => {
  const r = validateTargetUrl('http://[0:0:0:0:0:ffff:7f00:1]');
  assert.equal(r.ok, false);
});

test('allows public IPv6 (Google DNS)', () => {
  const r = validateTargetUrl('http://[2001:4860:4860::8888]');
  assert.equal(r.ok, true);
});

test('allows public IPv6 (Cloudflare DNS)', () => {
  const r = validateTargetUrl('http://[2606:4700:4700::1111]');
  assert.equal(r.ok, true);
});

test('allows IPv4-mapped public IPv4 ::ffff:8.8.8.8', () => {
  const r = validateTargetUrl('http://[::ffff:8.8.8.8]');
  assert.equal(r.ok, true);
});

test('rejects empty string', () => {
  const r = validateTargetUrl('');
  assert.equal(r.ok, false);
});

test('rejects garbage', () => {
  const r = validateTargetUrl('http://');
  assert.equal(r.ok, false);
});

// ---- SSRF hardening (Stream A) ----------------------------------------

const REJECTED_URLS = [
  // Regressions found in the review: these used to pass.
  'localhost.', 'localhost..', 'http://localhost.:80', 'http://api', 'http://api/', 'https://redis',
  '169.254.169.254.nip.io', 'http://169.254.169.254.nip.io', '10.0.0.5.sslip.io', 'www.192-168-1-1.nip.io',
  '7f000001.nip.io', 'localtest.me', 'foo.localtest.me', 'lvh.me',
  '100.64.0.1', '100.127.255.254', '224.0.0.1', '239.255.255.250', '240.0.0.1', '255.255.255.255',
  // Internal names
  'metadata.google.internal', 'foo.internal', 'router.lan', 'nas.home.arpa', 'printer.local', 'x.localhost',
  'db.localdomain', 'wiki.intranet', 'host.corp',
  // Userinfo
  'https://user:pw@example.com', 'https://user@example.com', 'https://evil.com@example.com@10.0.0.1',
  // Special ranges and alternate IPv4 spellings
  '192.0.0.1', '192.0.2.1', '198.18.0.1', '198.19.255.255', '198.51.100.7', '203.0.113.9', '192.88.99.1',
  '0.0.0.0', '0.1.2.3', '127.1', '2130706433', '0x7f.0.0.1', '017700000001', '0177.0.0.1',
  '127.0.0.1.', '169.254.169.254', '172.31.255.255', '192.168.255.255',
  // IPv6
  'http://[::]', 'http://[::1]', 'http://[0:0:0:0:0:0:0:1]', 'http://[fd12:3456::1]', 'http://[fe80::1]',
  'http://[fec0::1]', 'http://[ff02::1]', 'http://[ff00::]', 'http://[2001:db8::1]', 'http://[2001::1]',
  'http://[2002:7f00:1::]', 'http://[2002:a9fe:a9fe::1]', 'http://[2002:c0a8:1::]',
  'http://[64:ff9b:1::1]', 'http://[64:ff9b::7f00:1]', 'http://[64:ff9b::10.0.0.1]',
  'http://[::ffff:100.64.0.1]', 'http://[::ffff:224.0.0.1]', 'http://[::ffff:a9fe:a9fe]',
  'http://[::10.0.0.1]', 'http://[100::1]', 'http://[3fff::1]', 'http://[5f00::1]',
];

for (const u of REJECTED_URLS) {
  test(`rejects ${u}`, () => {
    const r = validateTargetUrl(u);
    assert.equal(r.ok, false, `${u} should be rejected, got ${JSON.stringify(r)}`);
    assert.equal(r.status, 400);
  });
}

const ACCEPTED_URLS = [
  'example.com', 'https://stripe.com', 'https://www.example.co.uk/path?q=1', 'https://example.com.',
  'http://8.8.8.8', 'http://1.1.1.1:443', 'http://[2606:4700:4700::1111]', 'http://[2002:808:808::1]',
  'http://[::ffff:8.8.8.8]', 'http://[64:ff9b::808:808]', 'https://xn--bcher-kva.example',
  'https://1.2.3.4.nip.io', 'https://a.local-domain.com', 'https://internal.example.com',
];

for (const u of ACCEPTED_URLS) {
  test(`accepts ${u}`, () => {
    assert.equal(validateTargetUrl(u).ok, true, u);
  });
}

const WILDCARD_REJECTED = [
  // IPv4 embedded in part of a label, behind or ahead of other text.
  'foo-127-0-0-1.sslip.io', 'app.foo-10-0-0-1.sslip.io', 'x169-254-169-254.nip.io', '127-0-0-1-app.nip.io',
  'a.b.192.168.1.1.nip.io', 'pre-0a000001-post.nip.io', 'zz7f000001.nip.io', 'foo.169.254.169.254.xip.io',
  // sslip.io dashed IPv6 ('-' -> ':').
  '--1.sslip.io', 'fe80--1.sslip.io', 'fd00-1--2.sslip.io', 'app-fe80--1.sslip.io', '0-0-0-0-0-ffff-7f00-1.sslip.io',
  '--ffff-127-0-0-1.sslip.io',
  // Loopback wildcard domains.
  'localhost.direct', 'api.localhost.direct', 'local.gd', 'foo.local.gd', 'lacolhost.com', 'x.localho.st',
  'fuf.me', 'a.b.lcl.host', 'myapp.localdev.me', 'foo.vcap.me',
];
for (const u of WILDCARD_REJECTED) {
  test(`rejects wildcard-DNS host ${u}`, () => {
    assert.equal(validateTargetUrl(u).ok, false, u);
  });
}

test('wildcard-DNS hosts embedding a public address are not rejected syntactically', () => {
  for (const u of ['foo-8-8-8-8.sslip.io', '8.8.8.8.nip.io', '2a01-4f8-c17-b8f-1-2-3-4.sslip.io']) {
    assert.equal(validateTargetUrl(u).ok, true, u);
  }
});

test('strips the trailing dot from an accepted hostname', () => {
  assert.equal(validateTargetUrl('https://example.com.').url, 'https://example.com/');
});

test('isPublicIp covers every blocked IPv4 range edge', () => {
  const blocked = ['0.0.0.0', '0.255.255.255', '10.0.0.0', '10.255.255.255', '100.64.0.0', '100.127.255.255',
    '127.0.0.0', '127.255.255.255', '169.254.0.0', '169.254.255.255', '172.16.0.0', '172.31.255.255',
    '192.0.0.0', '192.0.0.255', '192.0.2.0', '192.168.0.0', '198.18.0.0', '198.19.255.255',
    '198.51.100.0', '203.0.113.255', '224.0.0.0', '239.255.255.255', '240.0.0.0', '255.255.255.255'];
  for (const ip of blocked) assert.equal(isPublicIp(ip), false, ip);
  const open = ['1.1.1.1', '8.8.8.8', '9.255.255.255', '11.0.0.0', '100.63.255.255', '100.128.0.0',
    '126.255.255.255', '128.0.0.0', '169.253.255.255', '169.255.0.0', '172.15.255.255', '172.32.0.0',
    '192.0.1.0', '192.167.255.255', '192.169.0.0', '198.17.255.255', '198.20.0.0', '223.255.255.255'];
  for (const ip of open) assert.equal(isPublicIp(ip), true, ip);
});

test('isPublicIp fails closed on junk', () => {
  for (const bad of ['', 'abc', '1.2.3', '256.1.1.1', '1.2.3.4.5', ':::', '1::2::3', 'fe80::1%eth0', null, undefined, 42]) {
    assert.equal(isPublicIp(bad), false, String(bad));
  }
});

test('isPublicIp accepts bracketed and compressed IPv6', () => {
  assert.equal(isPublicIp('[2606:4700:4700::1111]'), true);
  assert.equal(isPublicIp('2606:4700:4700:0:0:0:0:1111'), true);
  assert.equal(isPublicIp('[::1]'), false);
});

test('normalizeHost lowercases and drops brackets and trailing dots', () => {
  assert.equal(normalizeHost('LocalHost.'), 'localhost');
  assert.equal(normalizeHost('[::1]'), '::1');
});
