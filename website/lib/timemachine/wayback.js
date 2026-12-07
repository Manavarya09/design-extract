// Talking to archive.org politely, and getting a faithful render out of it.
//
// Which replay mode? Measured on stripe.com, 2019-06-01, in Chromium:
//   default   injects the Wayback toolbar at run time (#wm-ipp-base), 67px of
//             extra page height, 136 requests.
//   if_       no toolbar, same site stylesheets, 152 requests. Every asset URL is
//             rewritten into the archive, so the page sees one point in time.
//   id_       raw bytes, 69 requests. Relative URLs only resolve by an archive
//             Referer guess, and absolute ones (CDN stylesheets, web fonts) go to
//             today's live web: anachronisms, and requests to hosts we did not mean to hit.
// So: if_, plus WAYBACK_IGNORE (the engine's `ignore` option removes those
// elements before it reads styles) as a second layer.

import { setTimeout as sleep } from 'node:timers/promises';
import { guardedFetch } from '../ops/breaker.js';

export const ARCHIVE_HOST = 'web.archive.org';

export function replayUrl(ts, original, mode = 'if_') {
  return `https://${ARCHIVE_HOST}/web/${ts}${mode}/${original}`;
}

// Elements the archive adds to a page. Passed to the engine as `ignore`.
export const WAYBACK_IGNORE = [
  '#wm-ipp-base', '#wm-ipp', '#wm-ipp-print', '#wm-ipp-inside', '#donato', '#wm-capinfo',
  '[id^="wm-"]', '.wb-autocomplete-suggestions',
];

// Remove what the archive injects from the text of a page: the toolbar block
// between its marker comments, the playback and rewrite scripts, the banner
// stylesheets and the analytics beacon. For raw HTML we hold as a string
// (previews, fallbacks); a live page gets WAYBACK_IGNORE instead.
export function stripWaybackHtml(html) {
  let out = String(html || '');
  out = out.replace(/<!--\s*BEGIN WAYBACK TOOLBAR INSERT\s*-->[\s\S]*?<!--\s*END WAYBACK TOOLBAR INSERT\s*-->/gi, '');
  out = out.replace(/<!--\s*Wayback Rewrite JS Include\s*-->[\s\S]*?<!--\s*End Wayback Rewrite JS Include\s*-->/gi, '');
  out = out.replace(/<script\b[^>]*\b(?:bundle-playback|wombat|ruffle|playback)\.js[^>]*>\s*<\/script>/gi, '');
  out = out.replace(/<script\b[^>]*>\s*(?:window\.RufflePlayer|__wm\.)[\s\S]*?<\/script>/gi, '');
  out = out.replace(/<script\b[^>]*archive\.org\/includes\/[^>]*>\s*<\/script>/gi, '');
  out = out.replace(/<link\b[^>]*(?:banner-styles|iconochive)\.css[^>]*>/gi, '');
  out = out.replace(/<div\b[^>]*\bid=["']wm-ipp(?:-base|-print)?["'][\s\S]*?<\/div>\s*(?=<|$)/gi, '');
  // Rewritten URLs back to what the page said: /web/2019...(if_|im_|cs_|js_)/https://x
  out = out.replace(/(?:https?:)?(?:\/\/web\.archive\.org)?\/web\/\d{1,14}(?:[a-z]{2}_)?\/(https?:\/\/)/gi, '$1');
  return out;
}

// What the archive says about itself when a replay is not a page of the site.
// Returns a reason, or null when the HTML looks like the site.
export function archiveErrorReason(status, html) {
  if (status === 429) return 'the archive asked us to slow down';
  if (status === 403 || status === 451) return 'the site has opted out of the archive';
  if (status >= 500) return 'the archive had an error';
  if (status === 404) return 'the archive has no such capture';
  const head = String(html || '').slice(0, 6000);
  if (/This URL has been excluded from the Wayback Machine/i.test(head)) return 'the site has opted out of the archive';
  if (/Wayback Machine doesn.t have that page archived/i.test(head)) return 'the archive has no such capture';
  if (/Page cannot be displayed due to robots\.txt/i.test(head)) return 'the site has opted out of the archive';
  if (/Hrm\.\s*<\/h1>|Wayback Machine has not archived that URL/i.test(head)) return 'the archive has no such capture';
  return null;
}

// "20190601013118" out of ".../web/20190601013118if_/https://...", the capture
// the archive actually served (it redirects to the nearest one).
export function servedTimestamp(finalUrl) {
  const m = /\/web\/(\d{14})[a-z_]*\//.exec(String(finalUrl || ''));
  return m ? m[1] : null;
}

// ---- politeness ---------------------------------------------------------

export function backoffMs(attempt, retryAfter, { base = 2000, cap = 60_000 } = {}) {
  const ra = Number(retryAfter);
  if (Number.isFinite(ra) && ra > 0) return Math.min(cap, ra * 1000);
  return Math.min(cap, base * 2 ** attempt);
}

// A token bucket: take() resolves when a request may go. `perSecond` is the
// steady rate; `burst` how many may go at once. Time and sleep are injectable.
export function createLimiter({ perSecond = 4, burst = 8, now = Date.now, wait = (ms) => sleep(ms) } = {}) {
  let tokens = burst;
  let last = now();
  let queue = Promise.resolve();
  return {
    take() {
      const run = async () => {
        for (;;) {
          const t = now();
          tokens = Math.min(burst, tokens + ((t - last) / 1000) * perSecond);
          last = t;
          if (tokens >= 1) { tokens -= 1; return; }
          await wait(Math.ceil(((1 - tokens) / perSecond) * 1000));
        }
      };
      const p = queue.then(run, run);
      queue = p.catch(() => {});
      return p;
    },
  };
}

export const TIMEMACHINE_UA = (version) => `designlang-timemachine/${version || '0'} (+https://designlang.app/bot)`;

// fetch with retries: 429 and 5xx back off (Retry-After wins), at most
// `retries` more tries. One request at a time, spaced by `limiter`.
export async function politeFetch(url, {
  fetchImpl = guardedFetch('archive'), limiter, userAgent, retries = 3, wait = (ms) => sleep(ms), timeoutMs = 45_000, log = () => {},
} = {}) {
  let last;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (limiter) await limiter.take();
    try {
      const res = await fetchImpl(url, {
        headers: { 'user-agent': userAgent || TIMEMACHINE_UA(), accept: 'text/html,application/json;q=0.9,*/*;q=0.5' },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.status !== 429 && res.status < 500) return res;
      last = res;
      if (attempt === retries) return res;
      const delay = backoffMs(attempt, res.headers?.get?.('retry-after'));
      log('archive.org', res.status, 'backing off', delay, 'ms');
      await res.body?.cancel?.().catch(() => {});
      await wait(delay);
    } catch (err) {
      if (attempt === retries) throw err;
      await wait(backoffMs(attempt));
    }
  }
  return last;
}
