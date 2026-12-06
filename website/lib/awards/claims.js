// Claiming a site's awards page. The owner proves control of the domain with
// a meta tag on the home page or a DNS TXT record, and can then hide or
// remove the page, ask for a new reading, and use the badge and certificate.
// A claim never changes a score.
//
// Everything here takes its store and its network checks as arguments, so the
// rules are tested without a database or the network. Errors are thrown as
// ClaimError with the HTTP status and code the routes send back.

import { randomBytes } from 'node:crypto';
import { validateTargetUrl } from '../url-safety.js';
import { checkDns, defaultFetchText, VERIFY_PREFIX } from '../changelog/verify.js';
import { KIND_IDS } from './categories.js';

export const META_NAME = 'designlang-verify';
export const VISIBILITY = ['public', 'hidden', 'removed'];
export const REREAD_EVERY_DAYS = 7;
const DAY = 86400000;

export class ClaimError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

// "https://www.Stripe.com/pricing" -> "stripe.com". Null for anything that is
// not a public host name (IP addresses, localhost, internal names).
export function normalizeHost(input) {
  const raw = String(input || '').trim().toLowerCase();
  if (!raw || raw.length > 253) return null;
  const check = validateTargetUrl(/^https?:\/\//.test(raw) ? raw : `https://${raw}`);
  if (!check.ok) return null;
  const host = new URL(check.url).hostname.replace(/^www\./, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) || /^\d+(\.\d+){3}$/.test(host)) return null;
  return host;
}

export const newClaimToken = () => randomBytes(16).toString('hex');

export function instructions(host, token) {
  return {
    meta: { where: `the <head> of https://${host}/`, tag: `<meta name="${META_NAME}" content="${token}">` },
    dns: { name: `_designlang.${host}`, type: 'TXT', value: `${VERIFY_PREFIX}${token}` },
  };
}

// The <head> of a page with everything that is not markup taken out:
// comments, and the text of script, style, noscript, template, textarea and
// title elements. A tag quoted inside any of those is text, not a tag.
function headMarkup(html) {
  const text = String(html || '')
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/<(script|style|noscript|template|textarea|title)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, '');
  const end = text.search(/<\/head\s*>|<body\b/i);
  return end < 0 ? text : text.slice(0, end);
}

// True when the page's <head> carries <meta name="designlang-verify"
// content="<token>">. Only the head counts, so text a visitor can post on the
// page cannot stand in for the owner. Attribute order and quote style vary,
// so each tag is read on its own; an attribute name must stand alone
// ("data-name" is not "name").
export function hasMetaTag(html, token) {
  if (!token) return false;
  for (const [tag] of headMarkup(html).matchAll(/<meta\s[^>]*>/gi)) {
    const attr = (name) => (tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i')) || []).slice(1).find((v) => v !== undefined);
    if (String(attr('name') || '').toLowerCase() === META_NAME && attr('content') === token) return true;
  }
  return false;
}

export async function checkMeta(host, token, { fetchText = defaultFetchText } = {}) {
  for (const name of [host, `www.${host}`]) {
    let html;
    try { html = await fetchText(`https://${name}/`, { maxBytes: 262144, timeoutMs: 8000 }); } catch { continue; }
    if (typeof html === 'string' && hasMetaTag(html, token)) return true;
  }
  return false;
}

// -> { ok, via?: 'meta' | 'dns' }
export async function verifyOwnership(host, token, deps = {}) {
  if (!host || !token) return { ok: false };
  if (await checkMeta(host, token, deps)) return { ok: true, via: 'meta' };
  if (await checkDns(host, token, deps)) return { ok: true, via: 'dns' };
  return { ok: false };
}

// What the owner sees. The token is theirs to publish, so it is included.
export function publicClaim(claim, { lastReread = null, now = Date.now() } = {}) {
  const next = lastReread ? Date.parse(lastReread) + REREAD_EVERY_DAYS * DAY : 0;
  return {
    id: claim.id,
    host: claim.host,
    verified: !!claim.verified_at,
    verifiedAt: claim.verified_at || null,
    verifiedVia: claim.verified_via || null,
    visibility: claim.visibility,
    kind: claim.kind || null,
    instructions: claim.verified_at ? null : instructions(claim.host, claim.verify_token),
    reread: { last: lastReread, allowedAt: next > now ? new Date(next).toISOString() : null },
  };
}

// Start a claim, or return the one this user already has for the host. A
// host that someone else holds can still be claimed: see verifyClaim.
export async function startClaim(store, user, input) {
  const host = normalizeHost(input);
  if (!host) throw new ClaimError(400, 'bad_host', 'Enter the public address of a website, for example example.com.');
  const mine = await store.findByUserHost(user.id, host);
  if (mine) return mine;
  return store.insert({ user_id: user.id, host, verify_token: newClaimToken(), visibility: 'public' });
}

async function own(store, user, id) {
  const claim = await store.findById(id);
  if (!claim || claim.user_id !== user.id) throw new ClaimError(404, 'not_found', 'No such claim.');
  return claim;
}

// Proof is checked now, not remembered. If someone else holds the host, their
// proof is checked again: while it is still on the site they keep the claim;
// once it is gone (the domain changed hands, or the tag was taken down), the
// person who can prove control today takes over and the old claim is released.
export async function verifyClaim(store, user, id, deps = {}) {
  const claim = await own(store, user, id);
  if (claim.verified_at) return claim;
  const verify = deps.verify || verifyOwnership;
  const result = await verify(claim.host, claim.verify_token, deps);
  if (!result.ok) throw new ClaimError(422, 'not_verified', `We could not find the meta tag or the DNS record on ${claim.host} yet. DNS changes can take up to an hour to show.`);
  const owner = await store.findVerifiedByHost(claim.host);
  if (owner && owner.id !== claim.id) {
    if ((await verify(owner.host, owner.verify_token, deps)).ok) {
      throw new ClaimError(409, 'claimed', `${claim.host} is already claimed, and that owner's proof is still on the site.`);
    }
    await store.update(owner.id, { verified_at: null, verified_via: null, visibility: 'public', kind: null });
  }
  return store.update(claim.id, { verified_at: new Date(deps.now ?? Date.now()).toISOString(), verified_via: result.via });
}

function verified(claim) {
  if (!claim.verified_at) throw new ClaimError(403, 'verify_first', 'Prove you own the domain first.');
  return claim;
}

// Hide, show or remove the page, or set the kind of site. 'removed' is final
// from the owner's side: the site leaves the board and is not read again.
export async function updateClaim(store, user, id, patch = {}) {
  const claim = verified(await own(store, user, id));
  const next = {};
  if (patch.visibility !== undefined) {
    if (!VISIBILITY.includes(patch.visibility)) throw new ClaimError(400, 'bad_visibility', 'Visibility is public, hidden or removed.');
    if (claim.visibility === 'removed' && patch.visibility !== 'removed') throw new ClaimError(409, 'removed', 'This page was removed. Write to us to list the site again.');
    next.visibility = patch.visibility;
  }
  if (patch.kind !== undefined) {
    if (!KIND_IDS.includes(patch.kind)) throw new ClaimError(400, 'bad_kind', 'That is not one of the kinds of site.');
    next.kind = patch.kind;
  }
  if (!Object.keys(next).length) throw new ClaimError(400, 'bad_request', 'Nothing to change.');
  return store.update(claim.id, next);
}

// Queue a new reading. One per site every REREAD_EVERY_DAYS days.
export async function requestReread(store, user, id, { now = Date.now() } = {}) {
  const claim = verified(await own(store, user, id));
  if (claim.visibility === 'removed') throw new ClaimError(409, 'removed', 'This page was removed, so the site is not read.');
  const last = await store.lastReread(claim.id);
  if (last && Date.parse(last) + REREAD_EVERY_DAYS * DAY > now) {
    const when = new Date(Date.parse(last) + REREAD_EVERY_DAYS * DAY).toISOString().slice(0, 10);
    throw new ClaimError(429, 'too_soon', `A new reading was asked for recently. The next one can be asked for on ${when}.`);
  }
  return store.insertReread({ claim_id: claim.id, host: claim.host, requested_by: user.id, requested_at: new Date(now).toISOString() });
}

// What anyone may know about a host: whether its owner claimed it, and
// whether they hid or removed it.
export async function publicState(store, input) {
  const host = normalizeHost(input);
  if (!host) throw new ClaimError(400, 'bad_host', 'Not a website address.');
  const claim = await store.findVerifiedByHost(host);
  return { host, claimed: !!claim, visibility: claim?.visibility || 'public' };
}
