// Network safety for Market Intel. A competitor is one site: every page we
// load or save must be on that site (the apex and www count as the same
// site, nothing else does, not even a subdomain), and must pass the
// DNS-resolving public-address check. Plain fetches (robots.txt, sitemaps)
// re-check every redirect hop and connect to the address that was checked,
// so a second DNS answer cannot point them somewhere else. The browser runs
// with the hosted request guard and the pinned egress proxy (intel-deps.mjs).

import { assertPublicUrl } from '../net-guard.js';

export const bareHost = (h) => String(h || '').toLowerCase().replace(/\.$/, '').replace(/^www\./, '');

/** Same site as the competitor's origin: same scheme family, same host up to www. */
export function sameSite(url, origin) {
  try {
    const u = new URL(url), o = new URL(origin);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    if (u.username || u.password) return false;
    if (u.port && u.port !== '443' && u.port !== '80') return false;
    return bareHost(u.hostname) === bareHost(o.hostname);
  } catch { return false; }
}

/**
 * The pages that may be captured or saved: same site and public, at most
 * `max`, home kept first. `assert` is assertPublicUrl (injectable for tests).
 * -> { pages, blocked: [{ url, reason }] }
 */
export async function filterPages(pages, origin, { assert = assertPublicUrl, max = 8 } = {}) {
  const out = [];
  const blocked = [];
  for (const p of Array.isArray(pages) ? pages : []) {
    if (!p?.url || !p?.kind) continue;
    if (!sameSite(p.url, origin)) { blocked.push({ url: String(p.url).slice(0, 200), reason: 'off_site' }); continue; }
    const r = await assert(p.url).catch(() => ({ ok: false, reason: 'check failed' }));
    if (!r.ok) { blocked.push({ url: String(p.url).slice(0, 200), reason: r.reason || 'not_public' }); continue; }
    out.push({ kind: p.kind, url: r.url || p.url, ...(p.source && { source: p.source }) });
    if (out.length >= max) break;
  }
  return { pages: out, blocked };
}

// An undici dispatcher that connects only to the addresses already checked.
async function pinnedDispatcher(addresses) {
  const { Agent } = await import('undici');
  const pick = addresses.map((a) => ({ address: a, family: a.includes(':') ? 6 : 4 }));
  return new Agent({
    connect: {
      lookup: (_host, opts, cb) => (opts?.all ? cb(null, pick) : cb(null, pick[0].address, pick[0].family)),
    },
  });
}

async function readCapped(res, max) {
  if (!res.body?.getReader) return (await res.text()).slice(0, max);
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  while (total < max) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  reader.cancel().catch(() => {});
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).subarray(0, max).toString('utf8');
}

/**
 * GET a URL on the competitor's site, following at most `maxHops` redirects,
 * each one re-checked (same site, public address) and connected to the
 * checked address. Never throws.
 *   checker   createHostChecker() (net-guard.js): check(host) -> { ok, addresses, reason }
 * -> { ok: true, url, status, text } | { ok: false, url, reason }
 */
export async function guardedGet(url, { site, checker, fetchImpl = fetch, dispatcherFor = pinnedDispatcher, maxHops = 3, timeoutMs = 8000, maxBytes = 2 * 1024 * 1024, userAgent } = {}) {
  let cur = url;
  for (let hop = 0; hop <= maxHops; hop++) {
    if (site && !sameSite(cur, site)) return { ok: false, url: cur, reason: 'off_site' };
    let u;
    try { u = new URL(cur); } catch { return { ok: false, url: cur, reason: 'bad_url' }; }
    const check = await assertPublicUrl(cur, { checker }).catch(() => ({ ok: false, reason: 'check failed' }));
    if (!check.ok) return { ok: false, url: cur, reason: check.reason || 'not_public' };
    const resolved = await checker.check(u.hostname);
    if (!resolved?.ok || !resolved.addresses?.length) return { ok: false, url: cur, reason: resolved?.reason || 'not_public' };
    let res;
    try {
      const dispatcher = dispatcherFor ? await dispatcherFor(resolved.addresses) : undefined;
      res = await fetchImpl(cur, {
        redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(timeoutMs),
        headers: { accept: 'text/html,application/xml,text/xml,text/plain;q=0.9,*/*;q=0.5', ...(userAgent && { 'user-agent': userAgent }) },
        ...(dispatcher && { dispatcher }),
      });
    } catch (err) {
      return { ok: false, url: cur, reason: String(err?.name === 'TimeoutError' ? 'timeout' : 'fetch_failed') };
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers?.get?.('location');
      res.body?.cancel?.().catch(() => {});
      if (!loc) return { ok: false, url: cur, reason: 'redirect_without_location' };
      cur = new URL(loc, cur).toString();
      continue;
    }
    if (!res.ok) { res.body?.cancel?.().catch(() => {}); return { ok: false, url: cur, reason: `http_${res.status}` }; }
    return { ok: true, url: cur, status: res.status, text: await readCapped(res, maxBytes) };
  }
  return { ok: false, url: cur, reason: 'too_many_redirects' };
}

/**
 * A fetch-shaped function for src/discovery.js fetchSitemapUrls: it already
 * follows redirects by hand and asks `requestGuard` per hop; this makes each
 * hop also stay on the site and connect to the checked address.
 */
export function guardedFetchFor({ site, checker, dispatcherFor = pinnedDispatcher, fetchImpl = fetch }) {
  return async (url, init = {}) => {
    if (!sameSite(url, site)) throw new Error('off_site');
    const check = await assertPublicUrl(url, { checker });
    if (!check.ok) throw new Error(check.reason || 'not_public');
    const resolved = await checker.check(new URL(url).hostname);
    if (!resolved?.ok) throw new Error(resolved?.reason || 'not_public');
    const dispatcher = dispatcherFor ? await dispatcherFor(resolved.addresses) : undefined;
    return fetchImpl(url, { ...init, redirect: 'manual', credentials: 'omit', ...(dispatcher && { dispatcher }) });
  };
}
