// GitHub REST calls for the gate: one sticky PR comment and the changed files.
// fetch is injected so the tests never touch the network. The token only ever
// goes in the Authorization header and is never part of a message.

import { MARKER } from './comment.mjs';

function headers(token) {
  return { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'designlang-preview-gate' };
}

async function ok(res, what) {
  if (res.ok) return res;
  throw Object.assign(new Error(`GitHub refused to ${what} (${res.status})`), { status: res.status });
}

/**
 * Create the gate's comment on a PR, or edit it if one is already there.
 * Returns { action: 'created' | 'updated', id }.
 */
export async function upsertComment({ fetchImpl = fetch, apiUrl = 'https://api.github.com', repo, number, token, body }) {
  const base = `${apiUrl.replace(/\/$/, '')}/repos/${repo}`;
  let existing = null;
  for (let page = 1; page <= 10 && !existing; page++) {
    const res = await ok(await fetchImpl(`${base}/issues/${number}/comments?per_page=100&page=${page}`, { headers: headers(token) }), 'list comments');
    const list = await res.json();
    existing = list.find((c) => typeof c.body === 'string' && c.body.startsWith(MARKER)) || null;
    if (list.length < 100) break;
  }
  const init = (method, payload) => ({ method, headers: { ...headers(token), 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  if (existing) {
    await ok(await fetchImpl(`${base}/issues/comments/${existing.id}`, init('PATCH', { body })), 'update the comment');
    return { action: 'updated', id: existing.id };
  }
  const res = await ok(await fetchImpl(`${base}/issues/${number}/comments`, init('POST', { body })), 'create the comment');
  return { action: 'created', id: (await res.json()).id };
}

/** Paths of the files a PR adds or changes (deleted files are left out). */
export async function changedFiles({ fetchImpl = fetch, apiUrl = 'https://api.github.com', repo, number, token }) {
  const out = [];
  for (let page = 1; page <= 30; page++) {
    const res = await ok(await fetchImpl(`${apiUrl.replace(/\/$/, '')}/repos/${repo}/pulls/${number}/files?per_page=100&page=${page}`, { headers: headers(token) }), 'list changed files');
    const list = await res.json();
    for (const f of list) if (f.status !== 'removed') out.push(f.filename);
    if (list.length < 100) break;
  }
  return out;
}
