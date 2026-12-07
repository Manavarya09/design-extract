// Claiming a site's awards page. The owner proves control of the domain with
// a meta tag on the home page or a DNS TXT record, and can then hide or
// remove the page, ask for a new reading, and use the badge and certificate.
// A claim never changes a score.
//
// Everything here takes its store and its network checks as arguments, so the
// rules are tested without a database or the network. Errors are thrown as
// ClaimError with the HTTP status and code the routes send back.

import { randomBytes } from 'node:crypto';
import dns from 'node:dns/promises';
import { validateTargetUrl } from '../url-safety.js';
import { checkDns, defaultFetchText, VERIFY_PREFIX } from '../changelog/verify.js';
import { KIND_IDS } from './categories.js';

export const META_NAME = 'designlang-verify';
export const VISIBILITY = ['public', 'hidden', 'removed'];
export const REREAD_EVERY_DAYS = 7;
// How long an owner's proof must be missing before someone else can take the host.
export const RELEASE_AFTER_DAYS = 7;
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

const RAW_TEXT = new Set(['script', 'style', 'noscript', 'template', 'textarea', 'title', 'iframe', 'noembed', 'noframes', 'xmp']);
const SPACE = /[\s/]/;

// Every <meta> tag in the <head> of a page, as its attributes. The page is
// walked once, in order, the way a browser reads it: comments and the text of
// script, style, noscript, template, textarea and title elements are skipped,
// quoted attribute values are read whole (a ">" inside quotes does not end a
// tag), the first of two attributes with one name wins, and reading stops at
// </head> or <body>.
export function headMetas(html) {
  const src = String(html || '');
  const low = src.toLowerCase();
  const metas = [];
  let i = 0;
  while ((i = src.indexOf('<', i)) >= 0) {
    if (low.startsWith('<!--', i)) { const end = low.indexOf('-->', i + 4); if (end < 0) break; i = end + 3; continue; }
    const open = /^<([a-z][a-z0-9-]*)/.exec(low.slice(i, i + 40));
    if (!open) {
      if (/^<\/head[\s/>]/.test(low.slice(i, i + 8))) break;
      const end = src.indexOf('>', i); if (end < 0) break; i = end + 1; continue;
    }
    const name = open[1];
    if (name === 'body') break;
    const attrs = {};
    let j = i + open[0].length;
    let closed = false;
    while (j < src.length) {
      while (j < src.length && SPACE.test(src[j])) j += 1;
      if (j >= src.length) break;
      if (src[j] === '>') { closed = true; j += 1; break; }
      let k = j;
      while (k < src.length && !SPACE.test(src[k]) && src[k] !== '>' && (src[k] !== '=' || k === j)) k += 1;
      const key = low.slice(j, k);
      j = k;
      while (j < src.length && /\s/.test(src[j])) j += 1;
      let value = '';
      if (src[j] === '=') {
        j += 1;
        while (j < src.length && /\s/.test(src[j])) j += 1;
        if (src[j] === '"' || src[j] === "'") {
          const end = src.indexOf(src[j], j + 1);
          if (end < 0) { j = src.length; break; }
          value = src.slice(j + 1, end); j = end + 1;
        } else {
          k = j;
          while (k < src.length && !/\s/.test(src[k]) && src[k] !== '>') k += 1;
          value = src.slice(j, k); j = k;
        }
      }
      if (key && !(key in attrs)) attrs[key] = value;
    }
    if (!closed) break;
    if (name === 'meta') metas.push(attrs);
    if (RAW_TEXT.has(name)) { const end = low.indexOf(`</${name}`, j); if (end < 0) break; j = end; }
    i = j;
  }
  return metas;
}

// True when the page's <head> carries <meta name="designlang-verify"
// content="<token>">. Only the head counts, so text a visitor can post on the
// page cannot stand in for the owner.
export function hasMetaTag(html, token) {
  if (!token) return false;
  return headMetas(html).some((m) => String(m.name || '').trim().toLowerCase() === META_NAME && m.content === token);
}

const PAGE_BYTES = 262144;

// 'present' when the tag is on the home page. 'absent' only when nothing
// went wrong: at least one of the two addresses answered 200 with a whole
// page that lacks the tag, and the other did the same or answered with a
// redirect (3xx, which is never followed). Anything else is 'unknown': a
// failed request, a timeout, any other status (a 403, 429 or 5xx page says
// nothing about the head), or a page cut off at the size limit.
export async function metaState(host, token, { fetchText = defaultFetchText } = {}) {
  let pages = 0;
  let unsure = false;
  for (const name of [host, `www.${host}`]) {
    const info = {};
    let html;
    try { html = await fetchText(`https://${name}/`, { maxBytes: PAGE_BYTES, timeoutMs: 8000, info }); } catch { unsure = true; continue; }
    if (typeof html !== 'string') { if (!(info.status >= 300 && info.status < 400)) unsure = true; continue; }
    if (hasMetaTag(html, token)) return 'present';
    if (Buffer.byteLength(html) >= PAGE_BYTES) unsure = true; else pages += 1;
  }
  return !unsure && pages > 0 ? 'absent' : 'unknown';
}

export const checkMeta = async (host, token, deps) => (await metaState(host, token, deps)) === 'present';

// The same three answers for the DNS record, over the names checkDns reads.
// 'absent' only when every name answered cleanly: records without the token,
// or "no such name" or "no TXT records" from the resolver.
export async function dnsState(host, token, { resolveTxt = dns.resolveTxt } = {}) {
  const want = `${VERIFY_PREFIX}${token}`;
  let unsure = false;
  for (const name of [`_designlang.${host}`, host]) {
    try {
      const records = (await resolveTxt(name)).map((r) => (Array.isArray(r) ? r.join('') : String(r)));
      if (records.some((r) => r.trim() === want)) return 'present';
    } catch (e) {
      if (!['ENOTFOUND', 'ENODATA'].includes(e?.code)) unsure = true;
    }
  }
  return unsure ? 'unknown' : 'absent';
}

// -> { ok, via?: 'meta' | 'dns' }
export async function verifyOwnership(host, token, deps = {}) {
  if (!host || !token) return { ok: false };
  if (await checkMeta(host, token, deps)) return { ok: true, via: 'meta' };
  if (await checkDns(host, token, deps)) return { ok: true, via: 'dns' };
  return { ok: false };
}

// Whether a verified owner's proof is still up: 'present', 'absent' (both the
// page and the DNS answered, and neither carries it) or 'unknown'.
export async function proofState(host, token, deps = {}) {
  const meta = await metaState(host, token, deps);
  if (meta === 'present') return 'present';
  const record = await dnsState(host, token, deps);
  if (record === 'present') return 'present';
  return meta === 'absent' && record === 'absent' ? 'absent' : 'unknown';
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
    // Someone else proved control and this owner's proof was not found.
    proofMissingSince: claim.proof_missing_since || null,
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
// proof is checked again and the check fails closed:
//   still on the site, or the check could not be made: they keep the claim;
//   confirmed gone: the date is recorded and they still keep the claim;
//   confirmed gone again 7 to 14 days later: the claim moves to the person
//   who can prove control today. After 14 days the clock starts again.
// The new owner inherits the page's visibility, so a hidden or removed page
// does not come back just because the claim changed hands.
export async function verifyClaim(store, user, id, deps = {}) {
  const claim = await own(store, user, id);
  if (claim.verified_at) return claim;
  const now = deps.now ?? Date.now();
  const verify = deps.verify || verifyOwnership;
  const result = await verify(claim.host, claim.verify_token, deps);
  if (!result.ok) throw new ClaimError(422, 'not_verified', `We could not find the meta tag or the DNS record on ${claim.host} yet. DNS changes can take up to an hour to show.`);
  const owner = await store.findVerifiedByHost(claim.host);
  let visibility = claim.visibility;
  if (owner && owner.id !== claim.id) {
    const state = await (deps.proofState || proofState)(owner.host, owner.verify_token, deps);
    if (state !== 'absent') {
      if (state === 'present' && owner.proof_missing_since) await store.update(owner.id, { proof_missing_since: null });
      throw new ClaimError(409, 'claimed', `${claim.host} is already claimed. ${state === 'present' ? "That owner's proof is still on the site." : "We could not check that owner's proof just now, so the claim stays with them. Try again later."}`);
    }
    // The proof must be seen missing twice: once to start the clock, and
    // again RELEASE_AFTER_DAYS to twice that many days later. An older
    // sighting is stale (nobody looked in between) and starts the clock again.
    const since = owner.proof_missing_since ? Date.parse(owner.proof_missing_since) : null;
    const age = since === null ? null : now - since;
    if (age === null || age < RELEASE_AFTER_DAYS * DAY || age > 2 * RELEASE_AFTER_DAYS * DAY) {
      const fresh = age === null || age > 2 * RELEASE_AFTER_DAYS * DAY;
      const from = fresh ? now : since;
      if (fresh) await store.update(owner.id, { proof_missing_since: new Date(now).toISOString() });
      const when = new Date(from + RELEASE_AFTER_DAYS * DAY).toISOString().slice(0, 10);
      throw new ClaimError(409, 'contested', `${claim.host} is claimed by someone else, but their proof is no longer on the site. If it is still missing on ${when}, check again within seven days of that date and the claim moves to you.`);
    }
    visibility = owner.visibility;
    await store.update(owner.id, { verified_at: null, verified_via: null, visibility: 'public', kind: null, proof_missing_since: null });
  }
  return store.update(claim.id, { verified_at: new Date(now).toISOString(), verified_via: result.via, visibility });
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
