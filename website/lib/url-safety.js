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

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

// [network, prefix length]. Anything inside is not a public unicast address.
const BLOCKED_V4 = [
  ['0.0.0.0', 8],          // "this network"
  ['10.0.0.0', 8],         // RFC1918
  ['100.64.0.0', 10],      // CGNAT
  ['127.0.0.0', 8],        // loopback
  ['169.254.0.0', 16],     // link-local, cloud metadata
  ['172.16.0.0', 12],      // RFC1918
  ['192.0.0.0', 24],       // IETF protocol assignments
  ['192.0.2.0', 24],       // TEST-NET-1
  ['192.88.99.0', 24],     // 6to4 relay anycast (deprecated)
  ['192.168.0.0', 16],     // RFC1918
  ['198.18.0.0', 15],      // benchmarking
  ['198.51.100.0', 24],    // TEST-NET-2
  ['203.0.113.0', 24],     // TEST-NET-3
  ['224.0.0.0', 4],        // multicast
  ['240.0.0.0', 4],        // reserved, incl. 255.255.255.255 broadcast
];

function v4ToInt(str) {
  const m = IPV4.exec(str);
  if (!m) return null;
  const parts = m.slice(1).map(Number);
  if (parts.some((p) => p > 255)) return null;
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

const BLOCKED_V4_INT = BLOCKED_V4.map(([net, bits]) => {
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return { net: (v4ToInt(net) & mask) >>> 0, mask };
});

function isPublicIPv4Int(n) {
  return !BLOCKED_V4_INT.some(({ net, mask }) => ((n & mask) >>> 0) === net);
}

// Parse an IPv6 literal (no brackets) into eight 16-bit numbers, or null.
// Accepts "::" compression and a dotted IPv4 tail.
function parseIPv6(input) {
  let s = input.toLowerCase();
  if (s.includes('%') || !s.includes(':')) return null;
  const tail = /^(.*:)(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(s);
  if (tail) {
    const n = v4ToInt(tail[2]);
    if (n === null) return null;
    s = `${tail[1]}${(n >>> 16).toString(16)}:${(n & 0xffff).toString(16)}`;
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const toPieces = (h) => (h === '' ? [] : h.split(':'));
  let pieces;
  if (halves.length === 2) {
    const left = toPieces(halves[0]);
    const right = toPieces(halves[1]);
    const missing = 8 - left.length - right.length;
    if (missing < 1) return null;
    pieces = [...left, ...Array(missing).fill('0'), ...right];
  } else {
    pieces = toPieces(s);
  }
  if (pieces.length !== 8) return null;
  if (!pieces.every((p) => /^[0-9a-f]{1,4}$/.test(p))) return null;
  return pieces.map((p) => parseInt(p, 16));
}

function embeddedV4(p, i) {
  return (((p[i] << 16) | p[i + 1]) >>> 0);
}

function isPublicIPv6Pieces(p) {
  const zero = (from, to) => p.slice(from, to).every((x) => x === 0);
  // ::/96 covers unspecified, loopback and deprecated IPv4-compatible.
  if (zero(0, 6)) return false;
  // ::ffff:0:0/96 IPv4-mapped: judge by the embedded IPv4.
  if (zero(0, 5) && p[5] === 0xffff) return isPublicIPv4Int(embeddedV4(p, 6));
  // 64:ff9b::/96 NAT64: judge by the embedded IPv4. 64:ff9b:1::/48 is local-use.
  if (p[0] === 0x64 && p[1] === 0xff9b) {
    if (zero(2, 6)) return isPublicIPv4Int(embeddedV4(p, 6));
    return false;
  }
  // Only global unicast 2000::/3 is ever public. This drops fc00::/7, fe80::/10,
  // fec0::/10, ff00::/8, 100::/64 and everything else unassigned in one rule.
  if ((p[0] & 0xe000) !== 0x2000) return false;
  // 6to4 2002::/16 embeds the IPv4 in bits 16-47.
  if (p[0] === 0x2002) return isPublicIPv4Int(embeddedV4(p, 1));
  if (p[0] === 0x2001) {
    if (p[1] === 0) return false;                       // 2001::/32 Teredo
    if (p[1] === 0x0db8) return false;                  // 2001:db8::/32 documentation
    if (p[1] === 0x0002 && p[2] === 0) return false;    // 2001:2::/48 benchmarking
    if (p[1] >= 0x10 && p[1] <= 0x2f) return false;     // 2001:10::/28 ORCHID, 2001:20::/28
  }
  if (p[0] === 0x3fff && (p[1] & 0xf000) === 0) return false; // 3fff::/20 documentation
  return true;
}

// True only for a public unicast IP literal (v4 or v6, brackets allowed).
// Fails closed: anything unparsable is "not public".
export function isPublicIp(addr) {
  if (typeof addr !== 'string') return false;
  let s = addr.trim();
  if (s.startsWith('[') && s.endsWith(']')) s = s.slice(1, -1);
  if (s.includes(':')) {
    const p = parseIPv6(s);
    return p ? isPublicIPv6Pieces(p) : false;
  }
  const n = v4ToInt(s);
  return n === null ? false : isPublicIPv4Int(n);
}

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
