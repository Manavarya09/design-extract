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
  return SLUG_RE.test(v) && !RESERVED_SLUGS.has(v);
}

// { by: 'token' | 'slug', value } or null for anything else.
export function parseRef(ref) {
  const v = String(ref || '').trim();
  if (isToken(v)) return { by: 'token', value: v };
  if (isSlug(v)) return { by: 'slug', value: v };
  return null;
}

// The slug for a verified host. The mapping is one-to-one over valid
// hostnames, so two different verified hosts can never produce the same slug:
// a dot becomes "-" and a hyphen becomes "--". (A label never starts or ends
// with a hyphen, so "-" and "--" cannot run together ambiguously.) No "www."
// stripping and no TLD dropping: stripe.com, stripe.io and www.stripe.com are
// three different slugs. null when the encoded host is not a valid slug (for
// example longer than 40 characters), in which case the log stays unlisted.
export function slugFromHost(host) {
  const h = String(host || '').toLowerCase();
  if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(h) || !h.includes('.') || h.includes('..')) return null;
  const s = h.replace(/-/g, '--').replace(/\./g, '-');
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

// The only slug a verified host may list under. Kept as a list so callers
// can say "one of"; short brand-style slugs are deliberately not offered.
export function allowedSlugs(host) {
  const s = slugFromHost(host);
  return s ? [s] : [];
}
