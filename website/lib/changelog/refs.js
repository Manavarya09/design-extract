// Identifiers for public changelogs.
//
// A log is reachable two ways:
//   /log/u_<22 chars>   unlisted: the unguessable token (16 random bytes)
//   /log/<slug>         listed: only after the owner verified the domain
// Tokens start with "u_" and slugs can't contain "_", so a ref is never
// ambiguous. Browser-safe: token generation lives in tokens.js.

// Pages and folders under /log that a slug must not shadow.
export const RESERVED_SLUGS = new Set([
  'view', 'embed', 'manage', 'new', 'api', 'feed', 'badge', 'listed', 'admin', 'u',
]);

const TOKEN_RE = /^u_[A-Za-z0-9_-]{22}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

export function isToken(s) {
  return TOKEN_RE.test(String(s || ''));
}

export function isSlug(s) {
  const v = String(s || '');
  return SLUG_RE.test(v) && !v.includes('--') && !RESERVED_SLUGS.has(v);
}

// { by: 'token' | 'slug', value } or null for anything else.
export function parseRef(ref) {
  const v = String(ref || '').trim();
  if (isToken(v)) return { by: 'token', value: v };
  if (isSlug(v)) return { by: 'slug', value: v };
  return null;
}

export function slugFromHost(host) {
  const s = String(host || '')
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  return isSlug(s) ? s : null;
}

// The site's host from a URL: lowercase, no port, no trailing dot.
export function hostOf(rawUrl) {
  try {
    return new URL(String(rawUrl)).hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return null;
  }
}

// The ref a public URL should use.
// Slugs a verified host may list under: the host with dots as hyphens
// ("blog-stripe-com") and the same without its TLD ("blog-stripe"). Never an
// arbitrary name, so a verified owner can't take another brand's address.
export function allowedSlugs(host) {
  const parts = String(host || '').toLowerCase().replace(/^www\./, '').split('.').filter(Boolean);
  if (parts.length < 2) return [];
  const sld = new Set(['co', 'com', 'org', 'net', 'gov', 'edu', 'ac']);
  const drop = parts.length >= 3 && sld.has(parts[parts.length - 2]) && parts[parts.length - 1].length === 2 ? 2 : 1;
  const out = [parts.join('-'), parts.slice(0, -drop).join('-')]
    .map((x) => x.replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, ''))
    .filter(isSlug);
  return [...new Set(out)];
}
