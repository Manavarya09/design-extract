// The hosted API, from the extension's side. `fetchImpl` and `storage` are
// injected so this runs under node:test; the popup passes the real ones.

import { API_BASE, KEY_PATTERN } from './config.js';
import { cleanUrl, isSavableUrl } from './format.js';

const STORAGE_KEY = 'designlangKey';

export function looksLikeKey(value) {
  return KEY_PATTERN.test(String(value || '').trim());
}

// ---- the key, kept in chrome.storage.local ------------------------------

export async function loadKey(storage) {
  try {
    const got = await storage.get(STORAGE_KEY);
    const key = got?.[STORAGE_KEY];
    return looksLikeKey(key) ? key : null;
  } catch {
    return null;
  }
}

export async function saveKey(storage, key) {
  const clean = String(key || '').trim();
  if (!looksLikeKey(clean)) throw new Error('That does not look like a designlang key. It starts with dlx_.');
  await storage.set({ [STORAGE_KEY]: clean });
  return clean;
}

export async function clearKey(storage) {
  await storage.remove(STORAGE_KEY);
}

// ---- requests -----------------------------------------------------------

// What the popup says for each answer the API can give. `code` is the API's
// own field; the status is the fallback.
const MESSAGES = {
  invalid_key: 'This key is not valid any more. Make a new one on designlang.app/extension.',
  sign_in: 'This key is not valid any more. Make a new one on designlang.app/extension.',
  subscribe: 'You have used your free runs. Pro keeps saving, with 200 credits a month.',
  quota: 'You have used this month\'s credits. They come back on the 1st (UTC).',
  project_limit: 'Your plan has all the projects it allows. Open an existing one or upgrade.',
  project_full: 'That project is full and every snapshot in it is pinned.',
  project_readonly: 'That project is read-only on your current plan.',
  bad_url: 'designlang cannot read that page.',
  read_failed: 'Could not read that site. Your credit was not used.',
  rate_limited: 'Slow down a little. Try again in a minute.',
  accounts_unavailable: 'designlang is unavailable right now. Try again soon.',
};

export function describeFailure(status, body) {
  if (body?.code && MESSAGES[body.code]) return MESSAGES[body.code];
  if (status === 401) return MESSAGES.invalid_key;
  if (status === 402) return body?.error || MESSAGES.subscribe;
  if (status === 429) return MESSAGES.rate_limited;
  if (status === 0) return 'Could not reach designlang. Check your connection.';
  if (status >= 500) return MESSAGES.accounts_unavailable;
  return body?.error || 'Something went wrong. Try again.';
}

async function call(path, { key, method = 'GET', body, fetchImpl = fetch, base = API_BASE, timeoutMs = 130_000 }) {
  try {
    const res = await fetchImpl(`${base}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${key}`,
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const parsed = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, body: parsed };
  } catch (err) {
    const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return { ok: false, status: 0, body: { error: timedOut ? 'The read took too long. Try again.' : null, code: timedOut ? 'timeout' : null } };
  }
}

/** Check a key and learn the plan behind it. -> { ok, plan?, error? } */
export async function checkKey(key, opts = {}) {
  if (!looksLikeKey(key)) return { ok: false, error: 'That does not look like a designlang key. It starts with dlx_.' };
  const res = await call('/api/extension/me', { key: key.trim(), ...opts });
  if (!res.ok) return { ok: false, error: describeFailure(res.status, res.body) };
  return { ok: true, plan: res.body?.plan || 'free', projects: res.body?.projects ?? null, maxProjects: res.body?.max_projects ?? null };
}

/**
 * Ask the server to read the page for real, spend a credit and save a Vault
 * project. -> { ok: true, projectId, projectName, duplicate, used, limit } or { ok: false, error }
 */
export async function saveToProjects(key, pageUrl, opts = {}) {
  if (!isSavableUrl(pageUrl)) return { ok: false, error: 'Open a regular https:// page to save it.' };
  const res = await call('/api/extension/save', { key, method: 'POST', body: { url: cleanUrl(pageUrl) }, ...opts });
  if (!res.ok) return { ok: false, status: res.status, code: res.body?.code || null, error: describeFailure(res.status, res.body) };
  const b = res.body || {};
  if (!b.project?.id) return { ok: false, error: 'designlang answered, but the project is missing. Try again.' };
  return {
    ok: true,
    projectId: b.project.id,
    projectName: b.project.name,
    created: !!b.created,
    duplicate: !!b.duplicate,
    used: b.used ?? null,
    limit: b.limit ?? null,
  };
}
