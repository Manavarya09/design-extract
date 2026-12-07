// URL safety guard for the hosted extraction endpoints.
//
// Pure, synchronous layer: no DNS. It validates a raw user-supplied URL and
// exposes the IP/hostname classifiers that net-guard.js builds on (DNS
// resolution, per-request guard). Use assertPublicUrl from net-guard.js on any
// path that spends money or launches a browser; this file alone cannot see
// what a public-looking name resolves to.
//
// Allowed: http(s) URLs on port 80/443, public hostnames with at least two
// labels, public IP literals.
// Rejected: userinfo, single-label hosts, internal suffixes, wildcard-DNS
// hosts that embed a non-public IP, and every non-public IPv4/IPv6 range
// (including IPv4 embedded in IPv6 via mapped, compat, NAT64, 6to4).

import { IPV4, isPublicIp, parseIPv6, v4ToInt } from '../../src/utils/ip-classify.js';

export { isPublicIp };

export function isIpLiteral(host) {
  const s = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  return s.includes(':') || IPV4.test(s);
}

// Suffixes that are never public DNS.
const INTERNAL_SUFFIXES = [
  'localhost', 'local', 'internal', 'lan', 'home.arpa',
  'localdomain', 'intranet', 'corp', 'private',
];

// Wildcard-DNS services that map a name containing an IP to that IP
// (a.b.c.d.nip.io, foo-10-0-0-1.sslip.io, 0a000001.nip.io, and sslip.io's
// dashed IPv6 form 2a01-4f8--1.sslip.io). Defence in depth only: the DNS check
// in net-guard.js and the egress proxy are what actually enforce safety.
const WILDCARD_DNS = [
  'nip.io', 'sslip.io', 'xip.io', 'xip.name', 'traefik.me', 'nip.direct', '1u.ms',
  'localtest.me', 'lvh.me', 'vcap.me', 'localhost.direct', 'local.gd', 'lacolhost.com',
  'localho.st', 'fuf.me', 'lcl.host', 'localdev.me', 'ip6-localhost',
];
// Names that always point at loopback.
const ALWAYS_LOOPBACK = [
  'localtest.me', 'lvh.me', 'vcap.me', 'localhost.direct', 'local.gd', 'lacolhost.com',
  'localho.st', 'fuf.me', 'lcl.host', 'localdev.me', 'ip6-localhost', 'ip6-loopback',
];

function endsWithDomain(host, domain) {
  return host === domain || host.endsWith(`.${domain}`);
}

// Lowercase, drop brackets and trailing dots. "localhost." -> "localhost".
export function normalizeHost(host) {
  let h = String(host || '').trim().toLowerCase();
  if (h.startsWith('[') && h.endsWith(']')) h = h.slice(1, -1);
  return h.replace(/\.+$/, '');
}

// Every IP address a wildcard-DNS prefix could encode, wherever it sits in a
// label: dotted or dashed IPv4 (also behind a prefix such as "foo-127-0-0-1"),
// 8-digit hex IPv4, and dashed IPv6 ('-' stands for ':').
function embeddedAddresses(prefix) {
  const out = [];
  const flat = prefix.replace(/\./g, '-');
  for (const m of prefix.matchAll(/(?<!\d)(\d{1,3})[.-](\d{1,3})[.-](\d{1,3})[.-](\d{1,3})(?!\d)/g)) {
    out.push(`${m[1]}.${m[2]}.${m[3]}.${m[4]}`);
  }
  for (const m of prefix.matchAll(/[0-9a-f]{8}/g)) {
    const n = parseInt(m[0], 16);
    out.push(`${n >>> 24}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`);
  }
  // IPv6: try every start offset of every hex/dash run, so a prefix like
  // "app-fe80--1" still reveals fe80::1.
  for (const run of flat.match(/[0-9a-f-]{2,}/g) || []) {
    for (let i = 0; i < run.length; i++) {
      // Start at the run's start or just after a dash, never on a dash, so the
      // tail of a public address ("4f8--1" inside 2a01-4f8--1) isn't misread.
      if (i > 0 && (run[i - 1] !== '-' || run[i] === '-')) continue;
      const cand = run.slice(i).replace(/^-(?!-)/, '').replace(/-/g, ':');
      if (cand.includes(':') && parseIPv6(cand)) out.push(cand);
    }
  }
  return out;
}

// Syntactic hostname check for a normalized, non-IP hostname.
// Returns a reason string when rejected, else null.
export function hostnameProblem(host) {
  if (!host) return 'Missing hostname';
  for (const suffix of INTERNAL_SUFFIXES) {
    if (endsWithDomain(host, suffix)) return 'Local hostnames are not allowed';
  }
  if (!host.includes('.')) return 'Single-label hostnames are not allowed';
  for (const d of ALWAYS_LOOPBACK) {
    if (endsWithDomain(host, d)) return 'Local hostnames are not allowed';
  }
  for (const d of WILDCARD_DNS) {
    if (!host.endsWith(`.${d}`)) continue;
    const embedded = host.slice(0, -(d.length + 1));
    if (embeddedAddresses(embedded).some((ip) => !isPublicIp(ip))) {
      return 'Private IP addresses are not allowed';
    }
  }
  return null;
}

export function validateTargetUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, reason: 'URL is required', status: 400 };
  }
  let input = rawUrl.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) {
    input = `https://${input}`;
  }

  let parsed;
  try { parsed = new URL(input); } catch {
    return { ok: false, reason: 'Invalid URL', status: 400 };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only http(s) URLs are allowed', status: 400 };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'Credentials in URLs are not allowed', status: 400 };
  }

  // URL leaves `port` empty for defaults (80 for http, 443 for https).
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return { ok: false, reason: 'Port not allowed (only 80/443)', status: 400 };
  }

  const host = normalizeHost(parsed.hostname);
  if (!host) {
    return { ok: false, reason: 'Missing hostname', status: 400 };
  }

  if (isIpLiteral(host)) {
    if (!isPublicIp(host)) {
      return { ok: false, reason: 'Private IP addresses are not allowed', status: 400 };
    }
  } else {
    const problem = hostnameProblem(host);
    if (problem) return { ok: false, reason: problem, status: 400 };
  }

  // Hand back a URL without a trailing-dot hostname so later layers agree.
  if (parsed.hostname.endsWith('.')) {
    parsed.hostname = parsed.hostname.replace(/\.+$/, '');
  }
  return { ok: true, url: parsed.toString() };
}
