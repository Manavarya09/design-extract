// Stack X-ray, hosted: settle versions from a site's own manifests.
//
// A page rarely says which release of WordPress or Next.js it runs, but a small
// file next to it often does (the feed's <generator>, the framework's client
// chunk). src/stack-xray/probes.js plans those requests and folds the answers
// back in; this file sends them, and that is the part that must be careful.
//
// Every request:
//   - goes to the page's own origin only (the plan never leaves it),
//   - passes assertPublicUrl() from net-guard.js first (scheme, port, a public
//     DNS answer for every record), and the same check runs again before a
//     redirect would be followed, which it never is: a redirect ends the probe,
//   - is a plain GET with a short timeout and a hard cap on the bytes read,
//   - is skipped for the whole run when the first one fails or times out.
// Fetch resolves DNS again after our check, a window the egress firewall
// (website/server/firewall.sh) closes for the hosted server, as for every
// other server-side fetch here. A probe never throws and never fails a run.

import { applyProbe, planProbes } from '../../../src/stack-xray/index.js';
import { assertPublicUrl } from '../net-guard.js';

export const PROBE_TIMEOUT_MS = 4000;
export const PROBE_MAX_BYTES = 256 * 1024;
export const PROBE_BUDGET_MS = 9000;
const ACCEPT = 'text/html,application/json,application/javascript,application/xml,text/xml,text/plain,*/*;q=0.5';

async function readCapped(res, maxBytes) {
  if (!res.body?.getReader) return (await res.text()).slice(0, maxBytes);
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  while (total < maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  reader.cancel().catch(() => {});
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).subarray(0, maxBytes).toString('utf8');
}

/**
 * GET one URL under the rules above. Returns the body text, or null when the
 * URL is refused, redirects, is not 2xx, times out or fails.
 */
export async function guardedGet(url, { fetchImpl = fetch, assert = assertPublicUrl, timeoutMs = PROBE_TIMEOUT_MS, maxBytes = PROBE_MAX_BYTES, userAgent } = {}) {
  try {
    const check = await assert(url);
    if (!check.ok) return null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetchImpl(check.url, {
        method: 'GET',
        redirect: 'manual',
        credentials: 'omit',
        signal: ctrl.signal,
        headers: { accept: ACCEPT, ...(userAgent && { 'user-agent': userAgent }) },
      });
      if (res.status < 200 || res.status >= 300) { res.body?.cancel?.().catch(() => {}); return null; }
      const declared = Number(res.headers.get('content-length'));
      if (Number.isFinite(declared) && declared > maxBytes * 8) { res.body?.cancel?.().catch(() => {}); return null; }
      return await readCapped(res, maxBytes);
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

/**
 * Settle what probes can on `design.stackXray`, in place, and return it. Needs
 * the crawler's signals (design._raw.light.stackXray); without them it does
 * nothing. Never throws.
 */
export async function enrichStack(design, url, { get = guardedGet, now = Date.now, budgetMs = PROBE_BUDGET_MS, ...opts } = {}) {
  try {
    const result = design?.stackXray;
    const signals = design?._raw?.light?.stackXray;
    if (!result?.detections?.length || !signals) return result || null;
    const plan = planProbes(result, { ...signals, url: signals.url || url });
    if (!plan.length) return result;
    const started = now();
    let current = result;
    for (const probe of plan) {
      if (now() - started > budgetMs) break;
      const body = await get(probe.url, opts);
      if (body === null) {
        // A refused or dead first request means the rest will not do better.
        if (probe === plan[0]) break;
        continue;
      }
      current = applyProbe(current, probe, body);
    }
    design.stackXray = current;
    return current;
  } catch {
    return design?.stackXray || null;
  }
}
