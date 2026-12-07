// Identifiers and pages for hosted docs sites.
//
// A site is reachable two ways:
//   /ds/d_<22 chars>   unlisted: the unguessable token (16 random bytes)
//   /ds/<slug>         under a slug, only after the owner verified the domain
// Tokens start with "d_" and slugs cannot contain "_", so a ref is never
// ambiguous. A slug must be the one derived from the verified host (the same
// one-to-one mapping the public changelog uses). Browser-safe: secrets are
// generated in tokens.js.

import { allowedSlugs as changelogSlugs } from '../changelog/refs.js';

export { hostOf, slugFromHost } from '../changelog/refs.js';

// Folders under /ds that a slug must not shadow.
export const RESERVED_SLUGS = new Set([
  'view', 'manage', 'new', 'api', 'admin', 'listed', 'assets', 'static', 'd',
]);

const TOKEN_RE = /^d_[A-Za-z0-9_-]{22}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

export const isToken = (s) => TOKEN_RE.test(String(s || ''));
export const isSlug = (s) => {
  const v = String(s || '');
  return SLUG_RE.test(v) && !RESERVED_SLUGS.has(v);
};

// { by: 'token' | 'slug', value } or null for anything else.
export function parseRef(ref) {
  const v = String(ref || '').trim();
  if (isToken(v)) return { by: 'token', value: v };
  if (isSlug(v)) return { by: 'slug', value: v };
  return null;
}

// The slugs a verified host may be served under (one, or none when the host
// does not encode to a valid slug or would shadow a reserved name).
export function allowedSlugs(host) {
  return changelogSlugs(host).filter(isSlug);
}

// Pages of a docs site, in navigation order. `needs` says what the document
// must hold for the page to exist.
export const PAGES = [
  { id: 'overview', label: 'Overview' },
  { id: 'colors', label: 'Colours' },
  { id: 'typography', label: 'Typography' },
  { id: 'spacing', label: 'Spacing' },
  { id: 'shape', label: 'Radii, shadows, borders' },
  { id: 'motion', label: 'Motion' },
  { id: 'components', label: 'Components' },
  { id: 'icons', label: 'Icons', needs: 'icons' },
  { id: 'voice', label: 'Voice', needs: 'voice' },
  { id: 'changelog', label: 'Changelog', needs: 'changes' },
  { id: 'downloads', label: 'Downloads' },
];

export const PAGE_IDS = PAGES.map((p) => p.id);
export const isPageId = (id) => PAGE_IDS.includes(id);

// The pages that exist for this document: icons and voice only when the
// extraction found some, the changelog only when a monitor-confirmed change
// produced a version.
export function availablePages(doc, { changes = 0 } = {}) {
  return PAGES.filter((p) => {
    if (p.needs === 'icons') return !!doc?.icons?.length;
    if (p.needs === 'voice') return !!doc?.voice;
    if (p.needs === 'changes') return changes > 0;
    return true;
  });
}
