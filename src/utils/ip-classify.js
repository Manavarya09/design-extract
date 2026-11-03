// One classifier for "is this IP address a public unicast address". Used by the
// hosted URL guard (website/lib/url-safety.js) and by the font fetcher in the
// published CLI (src/font-intel/fetch.js), so there is a single list of ranges.
// Pure and synchronous. Fails closed: anything unparsable is not public.
//
// Every non-public IPv4 range is refused, and IPv6 is allowed only inside global
// unicast 2000::/3 minus the special ranges. IPv4 embedded in IPv6 (mapped,
// compatible, NAT64, 6to4) is decoded and judged as IPv4.

export const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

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

export function v4ToInt(str) {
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
export function parseIPv6(input) {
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

