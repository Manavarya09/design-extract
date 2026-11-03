// A minimal GitHub REST client for the cleanup PR bot.
//
// - Only api.github.com, over https. The path is built from an owner and repo
//   that passed parseRepo(), so no user input chooses the host.
// - Fine-grained tokens only (github_pat_...). Classic tokens are refused: they
//   cannot be limited to one repository.
// - It can read, create a new branch under designlang/, commit to that branch
//   and open a DRAFT pull request. There is no merge, no force push and no
//   write to an existing branch, by construction.
// - Errors never carry the token.

import { redact } from './secret.js';

const API = 'https://api.github.com';
const TIMEOUT_MS = 20_000;

export class GitHubError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

export const FINE_GRAINED = /^github_pat_[A-Za-z0-9_]{20,255}$/;

export function parseRepo(input) {
  const s = String(input || '').trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');
  const m = /^([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9_.-]{1,100})$/.exec(s);
  if (!m || m[2] === '.' || m[2] === '..') return null;
  return { owner: m[1], name: m[2], full: `${m[1]}/${m[2]}` };
}

export const BRANCH_PREFIX = 'designlang/';
const safeBranch = (b) => b.startsWith(BRANCH_PREFIX) && /^[A-Za-z0-9/_.-]{1,120}$/.test(b) && !b.includes('..');
const refPath = (b) => b.split('/').map(encodeURIComponent).join('/');

export function createGitHub({ token, fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  if (!FINE_GRAINED.test(String(token || ''))) {
    throw new GitHubError(400, 'bad_token', 'Paste a fine-grained personal access token (it starts with github_pat_), limited to the one repository.');
  }

  async function call(method, path, body) {
    let res;
    try {
      res = await fetchImpl(`${API}${path}`, {
        method,
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          authorization: `Bearer ${token}`,
          accept: 'application/vnd.github+json',
          'x-github-api-version': '2022-11-28',
          'user-agent': 'designlang-debt',
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      throw new GitHubError(502, 'github_unreachable', redact(`Could not reach GitHub: ${e?.message || 'network error'}`, token));
    }
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }
    if (!res.ok) {
      const remaining = res.headers?.get?.('x-ratelimit-remaining');
      if ((res.status === 403 || res.status === 429) && remaining === '0') throw new GitHubError(429, 'github_rate_limit', 'GitHub rate limit reached. Try again later.');
      if (res.status === 401) throw new GitHubError(401, 'token_rejected', 'GitHub rejected the token. It may be expired or revoked.');
      if (res.status === 403) throw new GitHubError(403, 'token_forbidden', 'The token is not allowed to do that. It needs Contents: read and write and Pull requests: write on this repository.');
      if (res.status === 404) throw new GitHubError(404, 'not_found', 'GitHub could not find that repository or path. Check the name and that the token can see it.');
      if (res.status === 409 || res.status === 422) throw new GitHubError(res.status, 'github_conflict', redact(`GitHub refused the change: ${data?.message || res.status}`, token));
      throw new GitHubError(502, 'github_error', `GitHub returned ${res.status}.`);
    }
    return data;
  }

  const api = {
    /** Repo facts, or throws. */
    async repo({ owner, name }) {
      const r = await call('GET', `/repos/${owner}/${name}`);
      return {
        full: r.full_name, defaultBranch: r.default_branch, archived: !!r.archived, disabled: !!r.disabled,
        isPrivate: !!r.private, fork: !!r.fork, canPush: !!r.permissions?.push,
      };
    },
    async branchHead({ owner, name }, branch) {
      const ref = await call('GET', `/repos/${owner}/${name}/git/ref/heads/${refPath(branch)}`);
      const commit = await call('GET', `/repos/${owner}/${name}/git/commits/${ref.object.sha}`);
      return { commitSha: ref.object.sha, treeSha: commit.tree.sha };
    },
    async tree({ owner, name }, treeSha) {
      const t = await call('GET', `/repos/${owner}/${name}/git/trees/${treeSha}?recursive=1`);
      return { entries: t.tree || [], truncated: !!t.truncated };
    },
    async blob({ owner, name }, sha) {
      const b = await call('GET', `/repos/${owner}/${name}/git/blobs/${sha}`);
      if (b.encoding !== 'base64') throw new GitHubError(502, 'github_error', 'Unexpected blob encoding.');
      return Buffer.from(b.content, 'base64').toString('utf8');
    },
    /** Create a new branch from a commit. Refuses names outside designlang/. */
    async createBranch({ owner, name }, branch, commitSha) {
      if (!safeBranch(branch)) throw new GitHubError(400, 'bad_branch', 'Branch must start with designlang/.');
      await call('POST', `/repos/${owner}/${name}/git/refs`, { ref: `refs/heads/${branch}`, sha: commitSha });
    },
    /** Commit full-file changes [{ path, content, mode }] on top of the branch head. */
    async commitFiles(repo, branch, opts) {
      return (await api.commitTree(repo, branch, opts)).sha;
    },
    /**
     * The same, returning { sha, tree } so the next commit can build on it.
     * A file with encoding 'base64' is sent as bytes (screenshots).
     */
    async commitTree({ owner, name }, branch, { baseCommit, baseTree, files, message }) {
      if (!safeBranch(branch)) throw new GitHubError(400, 'bad_branch', 'Branch must start with designlang/.');
      const tree = [];
      for (const f of files) {
        const blob = await call('POST', `/repos/${owner}/${name}/git/blobs`, { content: f.content, encoding: f.encoding === 'base64' ? 'base64' : 'utf-8' });
        tree.push({ path: f.path, mode: f.mode === '100755' ? '100755' : '100644', type: 'blob', sha: blob.sha });
      }
      const t = await call('POST', `/repos/${owner}/${name}/git/trees`, { base_tree: baseTree, tree });
      const c = await call('POST', `/repos/${owner}/${name}/git/commits`, { message, tree: t.sha, parents: [baseCommit] });
      await call('PATCH', `/repos/${owner}/${name}/git/refs/heads/${refPath(branch)}`, { sha: c.sha, force: false });
      return { sha: c.sha, tree: t.sha };
    },
    /**
     * The .tar.gz of one commit, size-capped. GitHub answers with a redirect to
     * codeload.github.com (a short-lived signed URL); only that host is followed,
     * and the token is not sent there.
     */
    async tarball({ owner, name }, sha, { maxBytes = 40 * 1024 * 1024 } = {}) {
      if (!/^[0-9a-f]{40}$/.test(String(sha))) throw new GitHubError(400, 'bad_ref', 'A commit sha is required.');
      let res;
      try {
        res = await fetchImpl(`${API}/repos/${owner}/${name}/tarball/${sha}`, {
          method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(timeoutMs),
          headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'designlang-retheme' },
        });
      } catch (e) {
        throw new GitHubError(502, 'github_unreachable', redact(`Could not reach GitHub: ${e?.message || 'network error'}`, token));
      }
      let body = res;
      if (res.status >= 300 && res.status < 400) {
        let loc;
        try { loc = new URL(res.headers.get('location')); } catch { throw new GitHubError(502, 'github_error', 'GitHub sent an unexpected archive address.'); }
        if (loc.protocol !== 'https:' || loc.hostname !== 'codeload.github.com') throw new GitHubError(502, 'github_error', 'GitHub sent an unexpected archive address.');
        try { body = await fetchImpl(loc.href, { method: 'GET', redirect: 'error', signal: AbortSignal.timeout(timeoutMs * 3), headers: { 'user-agent': 'designlang-retheme' } }); } catch (e) {
          throw new GitHubError(502, 'github_unreachable', redact(`Could not download the repository: ${e?.message || 'network error'}`, token));
        }
      }
      if (body.status === 404) throw new GitHubError(404, 'not_found', 'GitHub could not find that commit.');
      if (!body.ok) throw new GitHubError(502, 'github_error', `GitHub returned ${body.status} for the archive.`);
      const declared = Number(body.headers?.get?.('content-length') || 0);
      if (declared > maxBytes) throw new GitHubError(413, 'repo_too_large', 'The repository is larger than the re-theme limit.');
      const chunks = [];
      let size = 0;
      const reader = body.body?.getReader?.();
      if (!reader) {
        const buf = Buffer.from(await body.arrayBuffer());
        if (buf.length > maxBytes) throw new GitHubError(413, 'repo_too_large', 'The repository is larger than the re-theme limit.');
        return buf;
      }
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > maxBytes) { await reader.cancel().catch(() => {}); throw new GitHubError(413, 'repo_too_large', 'The repository is larger than the re-theme limit.'); }
        chunks.push(Buffer.from(value));
      }
      return Buffer.concat(chunks);
    },
    /** Always a draft. */
    async openDraftPr({ owner, name }, { head, base, title, body }) {
      if (!safeBranch(head)) throw new GitHubError(400, 'bad_branch', 'Branch must start with designlang/.');
      const pr = await call('POST', `/repos/${owner}/${name}/pulls`, { title, head, base, body, draft: true, maintainer_can_modify: true });
      return { number: pr.number, url: pr.html_url, draft: !!pr.draft };
    },
  };
  return api;
}
