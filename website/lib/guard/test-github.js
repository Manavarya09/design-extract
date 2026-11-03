// A fake api.github.com for the Brand Guard tests: a fetch implementation over
// an in-memory repository with one pull request. It answers only the calls the
// real clients make, records every request, and applies commits for real so a
// test can read the result. Not used outside tests.

import { createHash } from 'node:crypto';

const sha = (s) => createHash('sha1').update(String(s)).digest('hex');

export function createFakeGitHub({
  repo = 'acme/site', repoId = 42, files = {}, patches = {}, base = {}, head = {}, defaultBranch = 'main', prNumber = 7, state = 'open',
} = {}) {
  const calls = [];
  const blobs = new Map();
  const checkRuns = new Map();
  const commits = new Map();
  let nextId = 1000;
  const headSha = head.sha || sha('head');
  const pr = {
    number: prNumber, state, draft: false,
    head: { sha: headSha, ref: head.ref || 'feature/landing', repo: { full_name: head.repo || repo } },
    base: { ref: base.ref || defaultBranch, repo: { full_name: base.repo || repo, default_branch: defaultBranch } },
  };
  const refs = new Map([[pr.head.ref, headSha]]);
  const trees = new Map([[headSha, { ...files }]]);
  commits.set(headSha, { tree: headSha });

  const json = (status, body) => new Response(body == null ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  async function fetchImpl(url, init = {}) {
    const u = new URL(url);
    const method = init.method || 'GET';
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ method, host: u.host, path: u.pathname + u.search, body, auth: init.headers?.authorization });
    if (u.origin !== 'https://api.github.com') return json(599, { message: 'not github' });
    const p = u.pathname;
    let m;
    if ((m = /^\/app\/installations\/(\d+)\/access_tokens$/.exec(p)) && method === 'POST') return json(201, { token: 'ghs_fakeinstallationtoken000000000000', permissions: body.permissions, repository_ids: body.repository_ids });
    const prefix = `/repos/${repo}`;
    if (!p.startsWith(`${prefix}/`)) return json(404, { message: 'Not Found' });
    const rest = p.slice(prefix.length);
    if (rest === `/pulls/${prNumber}` && method === 'GET') {
      return json(200, { number: pr.number, state: pr.state, draft: pr.draft, head: { ...pr.head, sha: refs.get(pr.head.ref) }, base: pr.base });
    }
    if (rest === `/pulls/${prNumber}/files`) {
      const page = Number(u.searchParams.get('page') || 1);
      if (page > 1) return json(200, []);
      return json(200, Object.entries(patches).map(([filename, patch]) => ({ filename, status: patch === null ? 'removed' : 'modified', patch: patch || undefined, changes: 1 })));
    }
    if ((m = /^\/contents\/(.+)$/.exec(rest))) {
      const path = decodeURIComponent(m[1]);
      const tree = trees.get(u.searchParams.get('ref'));
      const f = tree?.[path];
      if (!f) return json(404, { message: 'Not Found' });
      if (f.mode === '120000') return json(200, { type: 'symlink', target: f.content });
      return json(200, { type: 'file', encoding: 'base64', size: Buffer.byteLength(f.content), content: Buffer.from(f.content).toString('base64'), sha: sha(f.content) });
    }
    if ((m = /^\/git\/trees\/([0-9a-f]{40})$/.exec(rest)) && method === 'GET') {
      const tree = trees.get(m[1]) || {};
      return json(200, { tree: Object.entries(tree).map(([path, f]) => ({ path, mode: f.mode || '100644', type: f.mode === '160000' ? 'commit' : 'blob' })) });
    }
    if ((m = /^\/git\/commits\/([0-9a-f]{40})$/.exec(rest)) && method === 'GET') {
      const c = commits.get(m[1]);
      return c ? json(200, { sha: m[1], tree: { sha: c.tree } }) : json(404, {});
    }
    if (rest === '/git/blobs' && method === 'POST') { const s = sha(body.content); blobs.set(s, body.content); return json(201, { sha: s }); }
    if (rest === '/git/trees' && method === 'POST') {
      const parent = trees.get(body.base_tree) || {};
      const next = { ...parent };
      for (const e of body.tree) next[e.path] = { content: blobs.get(e.sha), mode: e.mode };
      const s = sha(JSON.stringify(next) + nextId++);
      trees.set(s, next);
      return json(201, { sha: s });
    }
    if (rest === '/git/commits' && method === 'POST') { const s = sha(`c${nextId++}`); commits.set(s, { tree: body.tree, parents: body.parents, message: body.message }); trees.set(s, trees.get(body.tree)); return json(201, { sha: s }); }
    if ((m = /^\/git\/refs\/heads\/(.+)$/.exec(rest)) && method === 'PATCH') {
      const ref = decodeURIComponent(m[1]);
      const cur = refs.get(ref);
      if (!cur) return json(422, { message: 'Reference does not exist' });
      if (!body.force && !commits.get(body.sha)?.parents?.includes(cur)) return json(422, { message: 'Update is not a fast forward' });
      refs.set(ref, body.sha);
      return json(200, { object: { sha: body.sha } });
    }
    if (rest === '/check-runs' && method === 'POST') { const id = nextId++; checkRuns.set(id, { ...body, updates: [] }); return json(201, { id }); }
    if ((m = /^\/check-runs\/(\d+)$/.exec(rest)) && method === 'PATCH') { checkRuns.get(Number(m[1]))?.updates.push(body); return json(200, {}); }
    return json(404, { message: `fake: no route ${method} ${rest}` });
  }

  return {
    fetchImpl, calls, checkRuns, refs, trees, commits, pr, headSha, repoId,
    /** Move the branch as if someone pushed. */
    pushExternal() {
      const s = sha(`ext${nextId++}`);
      commits.set(s, { tree: refs.get(pr.head.ref), parents: [refs.get(pr.head.ref)] });
      trees.set(s, trees.get(refs.get(pr.head.ref)));
      refs.set(pr.head.ref, s);
      return s;
    },
    fileAtHead(path) { return trees.get(refs.get(pr.head.ref))?.[path]?.content; },
  };
}

/** A patch that marks the given 1-based lines of `text` as added. */
export function patchFor(text, lines = null) {
  const rows = String(text).split('\n');
  const body = rows.map((r, i) => (!lines || lines.includes(i + 1) ? `+${r}` : ` ${r}`));
  return `@@ -0,0 +1,${rows.length} @@\n${body.join('\n')}`;
}
