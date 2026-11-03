// Where the gate gets its two token trees: the baseline (a committed file or
// the saved project's latest snapshot) and the preview (the free engine in
// the runner, or the hosted API). Network access is injected.
//
// The context key is only ever sent as a Bearer header to the API base, and
// no error message here includes it.

export const DEFAULT_API = 'https://api.designlang.app';
const KEY_RE = /^dlk_[A-Za-z0-9_-]{20,}$/;

export function normalizeApiBase(raw) {
  const v = String(raw || DEFAULT_API).trim().replace(/\/+$/, '');
  let u;
  try { u = new URL(v); } catch { throw new Error('api-url is not a valid URL'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) throw new Error('api-url must be https://');
  if (u.username || u.password) throw new Error('api-url must not contain credentials');
  return `${u.origin}`;
}

export function requireKey(key) {
  if (!KEY_RE.test(String(key || ''))) throw new Error('designlang-key is missing or malformed. Store it as a repository secret (it starts with dlk_).');
  return key;
}

function apiError(res, body, what) {
  const text = typeof body?.error === 'string' ? body.error : body?.error?.message;
  if (res.status === 401) return new Error(`${what}: the designlang key was rejected. It may have been revoked.`);
  if (res.status === 402) return new Error(`${what}: ${text || 'this needs a Pro plan or more credits.'}`);
  if (res.status === 429) return new Error(`${what}: rate limited, try again later.`);
  return new Error(`${what}: designlang answered ${res.status}${text ? ` (${String(text).slice(0, 160)})` : ''}.`);
}

async function call(fetchImpl, url, init, what, timeoutMs) {
  let res;
  try { res = await fetchImpl(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(timeoutMs) }); } catch { throw new Error(`${what}: could not reach designlang.`); }
  let body = null;
  try { body = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) throw apiError(res, body, what);
  return body;
}

/** The saved project's current tokens, for use as the baseline. */
export async function fetchProjectBaseline({ apiBase, key, fetchImpl = fetch }) {
  const body = await call(fetchImpl, `${apiBase}/api/context/figma`, { headers: { authorization: `Bearer ${requireKey(key)}`, accept: 'application/json' } }, 'Baseline', 20_000);
  if (!body?.dtcg) throw new Error('Baseline: the project has no tokens yet. Save a snapshot first.');
  return { tree: body.dtcg, label: `project snapshot from ${body.capturedAt ? body.capturedAt.slice(0, 10) : 'the Vault'}${body.site ? ` (${body.site})` : ''}` };
}

/** Hosted extraction: costs the key owner 1 credit. */
export async function hostedExtract({ apiBase, key, url, fetchImpl = fetch }) {
  const body = await call(fetchImpl, `${apiBase}/api/context/extract`, {
    method: 'POST',
    headers: { authorization: `Bearer ${requireKey(key)}`, 'content-type': 'application/json' },
    body: JSON.stringify({ url }),
  }, 'Hosted extraction', 120_000);
  if (!body?.dtcg) throw new Error('Hosted extraction returned no tokens.');
  return body.dtcg;
}

/** The Brand Check system for the key's project. */
export async function fetchSystem({ apiBase, key, fetchImpl = fetch }) {
  const body = await call(fetchImpl, `${apiBase}/api/context/system`, { headers: { authorization: `Bearer ${requireKey(key)}`, accept: 'application/json' } }, 'Brand system', 20_000);
  return body.system;
}

/** Poll until the preview answers (any non-5xx), so a deploy that is still building does not fail the gate. */
export async function waitForUrl(url, { seconds = 120, fetchImpl = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), now = Date.now } = {}) {
  const deadline = now() + seconds * 1000;
  for (;;) {
    try {
      const res = await fetchImpl(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(10_000) });
      if (res.status < 500 && res.status !== 404) return res.status;
    } catch { /* not up yet */ }
    if (now() >= deadline) throw new Error(`The preview did not respond within ${seconds}s.`);
    await sleep(5000);
  }
}
