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

/**
 * Is `path` (already built, possibly with a query) safe to send? It must
 * start with `prefix`, have no `#`, no dot segments (plain or %-encoded), no
 * encoded slashes or backslashes, and survive URL normalisation unchanged.
 */
export function checkApiPath(path, prefix) {
  const p = String(path);
  if (!p.startsWith('/') || p.includes('#') || /[\s\\]/.test(p)) return false;
  const [pathname, query, extra] = p.split('?');
  if (extra !== undefined) return false;
  if (query !== undefined && !/^[A-Za-z0-9_=&.-]*$/.test(query)) return false;
  for (const seg of pathname.split('/').slice(1)) {
    if (seg === '' || seg === '.' || seg === '..') return false;
    // Only well-formed escapes, and never one that decodes to a separator or a dot segment.
    if (/%(?![0-9A-Fa-f]{2})/.test(seg) || /%(2e|2f|5c|00)/i.test(seg)) return false;
  }
  let url;
  try { url = new URL(`${API}${p}`); } catch { return false; }
  if (url.origin !== API || url.pathname !== pathname) return false;
  return !prefix || url.pathname === prefix.replace(/\/$/, '') || url.pathname.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`);
}

/** A repository-relative file path we may read or write. */
export function safeRepoPath(p) {
  const s = String(p ?? '');
  if (!s || s.length > 400 || s.startsWith('/') || /[\u0000-\u001f\u007f%?#\\]/.test(s)) return false;
  return s.split('/').every((seg) => seg !== '' && seg !== '.' && seg !== '..');
}

/** Paths a fix commit must never touch: git internals and CI configuration. */
export function protectedPath(p) {
  const segs = String(p).toLowerCase().split('/');
  return segs.includes('.git') || segs[0] === '.github' || segs.includes('.gitmodules') || segs[0] === '.gitattributes';
}

async function request(fetchImpl, method, path, { auth, body, timeoutMs = TIMEOUT_MS, secret, prefix }) {
  if (!checkApiPath(path, prefix)) throw new GitHubError(400, 'bad_path', 'Refusing an unexpected GitHub path.');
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
        auth: `Bearer ${jwt}`, body: { repository_ids: ids, permissions }, secret: jwt, prefix: '/app/installations/',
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
  const call = (method, path, body) => request(fetchImpl, method, `${base}${path}`, { auth: `token ${token}`, body, secret: token, prefix: `${base}/` });

  const client = {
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
      if (!safeRepoPath(path)) throw new GitHubError(400, 'bad_path', 'Unsafe file path.');
      const f = await call('GET', `/contents/${enc(path)}?ref=${ref}`);
      if (!f || Array.isArray(f) || f.type !== 'file' || f.encoding !== 'base64' || (f.size ?? 0) > maxBytes) return null;
      return { text: Buffer.from(f.content || '', 'base64').toString('utf8'), sha: f.sha };
    },
    /** path -> git mode for the whole tree at a commit, so symlinks and submodules are never read as files. */
    async treeModes(ref) {
      if (!SHA.test(String(ref))) throw new GitHubError(400, 'bad_ref', 'Bad ref.');
      const t = await call('GET', `/git/trees/${ref}?recursive=1`);
      return new Map((t?.tree || []).filter((e) => e.type === 'blob' || e.type === 'commit').map((e) => [e.path, e.mode]));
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
     * One commit on top of a pull request's head, fast-forward only. Enforces
     * its own invariants against GitHub's current view of the PR, whatever the
     * caller checked: same-repo PR (never a fork), still open, head unchanged
     * since `pr` was read, head branch is neither the default branch nor the
     * base, and every file is a regular file the PR already changes, outside
     * .git and .github. The ref update uses force:false.
     */
    async commitToBranch({ pr, files, message }) {
      const refuse = (code, msg) => { throw new GitHubError(422, code, msg); };
      if (!pr || !Number.isSafeInteger(pr.number)) refuse('bad_pr', 'A pull request is required.');
      const live = await client.pull(pr.number);
      const full = `${repo.owner}/${repo.name}`.toLowerCase();
      if (!live.head.repo || live.head.repo.toLowerCase() !== full || (live.base.repo || '').toLowerCase() !== full) refuse('fork', 'Refusing to push to a pull request from a fork.');
      if (live.state !== 'open') refuse('closed', 'The pull request is closed.');
      if (!SHA.test(String(live.head.sha)) || live.head.sha !== pr.head?.sha) refuse('stale', 'The pull request head moved.');
      const branch = String(live.head.ref || '');
      if (!/^[A-Za-z0-9/_.-]{1,200}$/.test(branch) || branch.includes('..') || branch.startsWith('/') || branch.endsWith('.lock')) refuse('bad_branch', 'Unsafe branch name.');
      if (branch === live.base.ref || (live.base.defaultBranch && branch === live.base.defaultBranch)) refuse('protected_branch', 'Refusing to commit to the base or default branch.');
      if (!Array.isArray(files) || !files.length || files.length > 100) refuse('bad_files', 'Nothing to commit.');

      const changed = new Set((await client.pullFiles(pr.number)).filter((f) => f.status !== 'removed').map((f) => f.filename));
      const modes = await client.treeModes(live.head.sha);
      for (const f of files) {
        if (!safeRepoPath(f.path) || protectedPath(f.path)) refuse('bad_path', 'A fix may not touch that path.');
        if (!changed.has(f.path)) refuse('not_in_diff', 'A fix may only change files the pull request changes.');
        const current = modes.get(f.path);
        const mode = f.mode || current;
        if (current !== '100644' && current !== '100755') refuse('bad_mode', 'Only regular files can be fixed.');
        if (mode !== '100644' && !(mode === '100755' && current === '100755')) refuse('bad_mode', 'Only regular files can be fixed.');
        if (typeof f.content !== 'string') refuse('bad_files', 'File content must be text.');
      }

      const parent = await call('GET', `/git/commits/${live.head.sha}`);
      const tree = [];
      for (const f of files) {
        const blob = await call('POST', '/git/blobs', { content: f.content, encoding: 'utf-8' });
        tree.push({ path: f.path, mode: modes.get(f.path), type: 'blob', sha: blob.sha });
      }
      const t = await call('POST', '/git/trees', { base_tree: parent.tree.sha, tree });
      const c = await call('POST', '/git/commits', { message: String(message).slice(0, 2000), tree: t.sha, parents: [live.head.sha] });
      await call('PATCH', `/git/refs/heads/${enc(branch)}`, { sha: c.sha, force: false });
      return c.sha;
    },
  };
  return client;
}
