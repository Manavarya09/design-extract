// GitHub App client for the Brand Guard PR check.
//
// Auth model: a GitHub App (least privilege). The server signs a short-lived
// app JWT (RS256, 9 minutes) and exchanges it for an installation token that
// is narrowed to ONE repository and only the permissions the step needs:
//
//   check:  checks write, contents read, pull_requests read, metadata read
//   fix:    checks write, contents write, pull_requests read, metadata read
//
// Installation tokens expire after an hour and are never stored. Only
// api.github.com over https is ever called, with owner and repo from
// parseRepo(), so no webhook field picks the host or escapes the path.
// Writes are limited by construction to: creating and updating our own check
// runs, and fast-forwarding a pull request's head branch with one commit
// (never a force push, never a merge, never the default branch).

import { createSign, createPrivateKey } from 'node:crypto';
import { GitHubError, parseRepo } from '../debt/github.js';
import { redact } from '../debt/secret.js';

export { GitHubError, parseRepo };

const API = 'https://api.github.com';
const TIMEOUT_MS = 20_000;
export const CHECK_NAME = 'designlang Brand Guard';
export const FIX_ACTION = 'dl_fix';

export const PERMISSIONS = {
  check: { checks: 'write', contents: 'read', pull_requests: 'read', metadata: 'read' },
  fix: { checks: 'write', contents: 'write', pull_requests: 'read', metadata: 'read' },
};

/** The App registration (for the owner to create the App from a manifest). */
export function appManifest(base) {
  const site = String(base || 'https://designlang.app').replace(/\/$/, '');
  return {
    name: 'designlang Brand Guard',
    url: `${site}/guard`,
    hook_attributes: { url: `${site}/api/guard/github/webhook`, active: true },
    setup_url: `${site}/api/guard/github/setup`,
    redirect_url: `${site}/guard`,
    setup_on_update: true,
    public: true,
    default_permissions: { checks: 'write', contents: 'write', pull_requests: 'read', metadata: 'read' },
    default_events: ['pull_request', 'check_run'],
  };
}

export function githubAppConfig(env = process.env) {
  const appId = String(env.GUARD_GITHUB_APP_ID || '').trim();
  const slug = String(env.GUARD_GITHUB_APP_SLUG || '').trim();
  const key = String(env.GUARD_GITHUB_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  const webhookSecret = String(env.GUARD_GITHUB_WEBHOOK_SECRET || '');
  const ok = /^\d{1,12}$/.test(appId) && /^[a-z0-9-]{1,60}$/.test(slug) && key.includes('PRIVATE KEY') && webhookSecret.length >= 20;
  return ok ? { appId, slug, privateKey: key, webhookSecret } : null;
}

const b64url = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

/** An app JWT, valid for 9 minutes (GitHub allows 10), backdated 60s for clock drift. */
export function appJwt({ appId, privateKey, now = Date.now() }) {
  const iat = Math.floor(now / 1000) - 60;
  const head = b64url({ alg: 'RS256', typ: 'JWT' });
  const body = b64url({ iat, exp: iat + 600, iss: String(appId) });
  const signer = createSign('RSA-SHA256');
  signer.update(`${head}.${body}`);
  return `${head}.${body}.${signer.sign(createPrivateKey(privateKey)).toString('base64url')}`;
}

async function request(fetchImpl, method, path, { auth, body, timeoutMs = TIMEOUT_MS, secret }) {
  if (!path.startsWith('/') || path.includes('..') || /[\s#]/.test(path)) throw new GitHubError(400, 'bad_path', 'Refusing an unexpected GitHub path.');
  let res;
  try {
    res = await fetchImpl(`${API}${path}`, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        authorization: auth,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'designlang-brand-guard',
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new GitHubError(502, 'github_unreachable', redact(`Could not reach GitHub: ${e?.message || 'network error'}`, secret));
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty */ }
  if (!res.ok) {
    if (res.status === 401) throw new GitHubError(401, 'app_rejected', 'GitHub rejected the app credentials.');
    if (res.status === 403) throw new GitHubError(403, 'forbidden', 'The app is not allowed to do that on this repository.');
    if (res.status === 404) throw new GitHubError(404, 'not_found', 'GitHub could not find that.');
    if (res.status === 409 || res.status === 422) throw new GitHubError(res.status, 'github_conflict', redact(`GitHub refused the change: ${data?.message || res.status}`, secret).slice(0, 200));
    throw new GitHubError(502, 'github_error', `GitHub returned ${res.status}.`);
  }
  return data;
}

/** App-level calls: mint a narrowed installation token. */
export function createAppClient({ appId, privateKey, fetchImpl = globalThis.fetch, now = () => Date.now() }) {
  return {
    async installationToken(installationId, { repositoryIds, permissions }) {
      if (!/^\d{1,15}$/.test(String(installationId))) throw new GitHubError(400, 'bad_installation', 'Bad installation id.');
      const ids = (repositoryIds || []).filter((n) => Number.isSafeInteger(n) && n > 0);
      if (!ids.length) throw new GitHubError(400, 'bad_repo', 'A token must be limited to a repository.');
      const jwt = appJwt({ appId, privateKey, now: now() });
      const data = await request(fetchImpl, 'POST', `/app/installations/${installationId}/access_tokens`, {
        auth: `Bearer ${jwt}`, body: { repository_ids: ids, permissions }, secret: jwt,
      });
      return String(data?.token || '');
    },
  };
}

const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
const SHA = /^[0-9a-f]{40}$/;

/** Repo-level calls with an installation token. `repo` is a parseRepo() result. */
export function createRepoClient({ token, repo, fetchImpl = globalThis.fetch }) {
  if (!repo?.owner || !repo?.name || !parseRepo(`${repo.owner}/${repo.name}`)) throw new GitHubError(400, 'bad_repo', 'Bad repository name.');
  const base = `/repos/${repo.owner}/${repo.name}`;
  const call = (method, path, body) => request(fetchImpl, method, `${base}${path}`, { auth: `token ${token}`, body, secret: token });

  return {
    repo,
    async pull(number) {
      const p = await call('GET', `/pulls/${Number(number)}`);
      return {
        number: p.number, state: p.state, draft: !!p.draft,
        head: { sha: p.head?.sha, ref: p.head?.ref, repo: p.head?.repo?.full_name || null },
        base: { ref: p.base?.ref, repo: p.base?.repo?.full_name || null, defaultBranch: p.base?.repo?.default_branch || null },
      };
    },
    /** Changed files with their patches; at most `max` (GitHub caps the list at 3000). */
    async pullFiles(number, { max = 300 } = {}) {
      const out = [];
      for (let page = 1; out.length < max && page <= 10; page++) {
        const batch = await call('GET', `/pulls/${Number(number)}/files?per_page=100&page=${page}`);
        if (!Array.isArray(batch) || !batch.length) break;
        for (const f of batch) out.push({ filename: f.filename, status: f.status, patch: typeof f.patch === 'string' ? f.patch : null, changes: f.changes });
        if (batch.length < 100) break;
      }
      return out.slice(0, max);
    },
    /** A file at a commit, or null for anything that is not a plain file under the size cap. */
    async fileAt(path, ref, { maxBytes = 200 * 1024 } = {}) {
      if (!SHA.test(String(ref))) throw new GitHubError(400, 'bad_ref', 'Files are read at a commit sha only.');
      const f = await call('GET', `/contents/${enc(path)}?ref=${ref}`);
      if (!f || Array.isArray(f) || f.type !== 'file' || f.encoding !== 'base64' || (f.size ?? 0) > maxBytes) return null;
      return { text: Buffer.from(f.content || '', 'base64').toString('utf8'), sha: f.sha };
    },
    async fileMode(ref, path) {
      // The tree entry, so a symlink or submodule is never treated as a file.
      const t = await call('GET', `/git/trees/${ref}?recursive=1`);
      return (t?.tree || []).find((e) => e.path === path)?.mode || null;
    },
    async createCheckRun({ headSha, status = 'in_progress', detailsUrl, externalId }) {
      if (!SHA.test(String(headSha))) throw new GitHubError(400, 'bad_ref', 'Bad head sha.');
      const r = await call('POST', '/check-runs', { name: CHECK_NAME, head_sha: headSha, status, details_url: detailsUrl, external_id: externalId });
      return { id: r.id };
    },
    async updateCheckRun(id, body) {
      await call('PATCH', `/check-runs/${Number(id)}`, body);
    },
    /**
     * One commit on top of the PR head, fast-forward only. The ref update
     * uses force:false, so if anyone pushed in between GitHub refuses it.
     */
    async commitToBranch({ branch, parentSha, files, message }) {
      if (!SHA.test(String(parentSha))) throw new GitHubError(400, 'bad_ref', 'Bad parent sha.');
      if (!/^[A-Za-z0-9/_.-]{1,200}$/.test(branch) || branch.includes('..') || branch.startsWith('/')) throw new GitHubError(400, 'bad_branch', 'Unsafe branch name.');
      const parent = await call('GET', `/git/commits/${parentSha}`);
      const tree = [];
      for (const f of files) {
        const blob = await call('POST', '/git/blobs', { content: f.content, encoding: 'utf-8' });
        tree.push({ path: f.path, mode: f.mode || '100644', type: 'blob', sha: blob.sha });
      }
      const t = await call('POST', '/git/trees', { base_tree: parent.tree.sha, tree });
      const c = await call('POST', '/git/commits', { message, tree: t.sha, parents: [parentSha] });
      await call('PATCH', `/git/refs/heads/${enc(branch)}`, { sha: c.sha, force: false });
      return c.sha;
    },
  };
}
