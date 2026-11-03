import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { encryptToken, decryptToken, redact, tokenHint, debtSecretConfigured, SecretError } from './debt/secret.js';
import { createGitHub, parseRepo, GitHubError, FINE_GRAINED } from './debt/github.js';
import { planCleanup, openCleanupPr, prBody, prTitle, branchName, scannablePath } from './debt/repo.js';
import { createGuardedFetchText, createUrlGuard } from './debt/guarded-fetch.js';
import { proFeatures, summaryOf, hostKey, saveReport, storedReport, CREDITS } from './debt/service.js';
import { dial, trend, seriesOf, deltaText, byHost, gradeTone, looksLikeRepo, barPct } from './debt/view.js';
import { analyzeSheets } from '../../src/debt/analyze.js';

const SECRET = 'x'.repeat(40);
const ENV = { DEBT_SECRET: SECRET };
const TOKEN = `github_pat_${'A'.repeat(40)}`;

// ---- secret -------------------------------------------------------------------

test('a token round-trips and is bound to its user and repo', () => {
  const ctx = { userId: 'u1', repo: 'Acme/Site' };
  const enc = encryptToken(TOKEN, ctx, ENV);
  assert.match(enc, /^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
  assert.ok(!enc.includes(TOKEN));
  assert.equal(decryptToken(enc, ctx, ENV), TOKEN);
  assert.equal(decryptToken(enc, { userId: 'u1', repo: 'acme/site' }, ENV), TOKEN); // repo case is folded
  assert.throws(() => decryptToken(enc, { userId: 'u2', repo: 'Acme/Site' }, ENV), (e) => e instanceof SecretError && e.code === 'decrypt_failed');
  assert.throws(() => decryptToken(enc, { userId: 'u1', repo: 'acme/other' }, ENV), SecretError);
});

test('every encryption uses a fresh iv, and tampering is detected', () => {
  const ctx = { userId: 'u', repo: 'a/b' };
  const a = encryptToken(TOKEN, ctx, ENV);
  assert.notEqual(a, encryptToken(TOKEN, ctx, ENV));
  const parts = a.split('.');
  parts[3] = Buffer.from('tampered-ciphertext').toString('base64url');
  assert.throws(() => decryptToken(parts.join('.'), ctx, ENV), SecretError);
  assert.throws(() => decryptToken('nonsense', ctx, ENV), (e) => e.code === 'bad_format');
});

test('a short or missing secret is refused, and a previous secret still decrypts', () => {
  assert.equal(debtSecretConfigured({ DEBT_SECRET: 'short' }), false);
  assert.equal(debtSecretConfigured(ENV), true);
  assert.throws(() => encryptToken(TOKEN, { userId: 'u', repo: 'a/b' }, { DEBT_SECRET: 'short' }), (e) => e.code === 'no_secret');
  const ctx = { userId: 'u', repo: 'a/b' };
  const old = encryptToken(TOKEN, ctx, ENV);
  assert.equal(decryptToken(old, ctx, { DEBT_SECRET: 'y'.repeat(40), DEBT_SECRET_PREVIOUS: SECRET }), TOKEN);
});

test('redact removes tokens from text', () => {
  assert.equal(redact(`bad ${TOKEN} here`, TOKEN), 'bad [token] here');
  assert.ok(!redact('ghp_abcdefghijklmnopqrstuvwxyz0123456789 x').includes('ghp_'));
  assert.equal(tokenHint(TOKEN), 'AAAA');
});

// ---- github client ------------------------------------------------------------------

test('parseRepo accepts owner/name and github urls only', () => {
  assert.equal(parseRepo('acme/site').full, 'acme/site');
  assert.equal(parseRepo('https://github.com/acme/site.git').full, 'acme/site');
  for (const bad of ['', 'acme', 'a/b/c', '../x', 'acme/..', 'https://evil.com/acme/site', 'acme/site?x=1', '-a/b']) assert.equal(parseRepo(bad), null, bad);
});

test('only fine-grained tokens are accepted', () => {
  assert.ok(FINE_GRAINED.test(TOKEN));
  assert.throws(() => createGitHub({ token: 'ghp_' + 'a'.repeat(36) }), (e) => e instanceof GitHubError && e.code === 'bad_token');
});

function fakeFetch(handler) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null, auth: init.headers.authorization });
    const r = handler(url, init, calls.length);
    return { ok: r.status < 400, status: r.status, headers: new Map(Object.entries(r.headers || {})), json: async () => r.body };
  };
  return { impl, calls };
}

test('the client talks to api.github.com only, opens drafts, and refuses other branches', async () => {
  const f = fakeFetch(() => ({ status: 201, body: { number: 7, html_url: 'https://github.com/a/b/pull/7', draft: true } }));
  const gh = createGitHub({ token: TOKEN, fetchImpl: f.impl });
  const repo = { owner: 'a', name: 'b' };
  const pr = await gh.openDraftPr(repo, { head: 'designlang/x', base: 'main', title: 't', body: 'b' });
  assert.equal(pr.number, 7);
  assert.ok(f.calls[0].url.startsWith('https://api.github.com/repos/a/b/pulls'));
  assert.equal(f.calls[0].body.draft, true);
  await assert.rejects(gh.openDraftPr(repo, { head: 'main', base: 'main', title: 't', body: 'b' }), (e) => e.code === 'bad_branch');
  await assert.rejects(gh.createBranch(repo, 'feature/x', 'sha'), (e) => e.code === 'bad_branch');
  await assert.rejects(gh.commitFiles(repo, 'main', { baseCommit: 's', baseTree: 't', files: [], message: 'm' }), (e) => e.code === 'bad_branch');
});

test('errors map to plain codes and never carry the token', async () => {
  for (const [status, code] of [[401, 'token_rejected'], [403, 'token_forbidden'], [404, 'not_found'], [422, 'github_conflict'], [500, 'github_error']]) {
    const f = fakeFetch(() => ({ status, body: { message: `nope ${TOKEN}` } }));
    const gh = createGitHub({ token: TOKEN, fetchImpl: f.impl });
    await assert.rejects(gh.repo({ owner: 'a', name: 'b' }), (e) => e.code === code && !e.message.includes(TOKEN));
  }
  const net = createGitHub({ token: TOKEN, fetchImpl: async () => { throw new Error(`boom ${TOKEN}`); } });
  await assert.rejects(net.repo({ owner: 'a', name: 'b' }), (e) => e.code === 'github_unreachable' && !e.message.includes(TOKEN));
  const limited = fakeFetch(() => ({ status: 403, headers: { 'x-ratelimit-remaining': '0' }, body: {} }));
  await assert.rejects(createGitHub({ token: TOKEN, fetchImpl: limited.impl }).repo({ owner: 'a', name: 'b' }), (e) => e.code === 'github_rate_limit');
});

// ---- repo cleanup -------------------------------------------------------------------

const FILES = {
  'styles/tokens.css': ':root { --brand: #7c3aed; --space-4: 16px; --radius-md: 8px; --font-size-sm: 14px; }\n',
  'styles/app.css': '.a { color: #7c3aed; padding: 16px; border-radius: 8px; }\n.b { background: #7c3aee; margin: 24px; }\n',
  'src/Card.vue': '<template><div/></template>\n<style>\n.c { color: #7c3aed; }\n</style>\n',
  'node_modules/x/a.css': '.z { color: #7c3aed; }',
  'dist/app.min.css': '.z{color:#7c3aed}',
  'README.md': '# hi',
};

function fakeGh({ canPush = true, archived = false, files = FILES } = {}) {
  const calls = [];
  return {
    calls,
    async repo(r) { calls.push('repo'); return { full: `${r.owner}/${r.name}`, defaultBranch: 'main', archived, disabled: false, canPush }; },
    async branchHead() { return { commitSha: 'c0', treeSha: 't0' }; },
    async tree() { return { truncated: false, entries: Object.entries(files).map(([path, text], i) => ({ path, type: 'blob', sha: `s${i}`, mode: '100644', size: text.length })) }; },
    async blob(_r, sha) { return Object.values(files)[Number(sha.slice(1))]; },
    async createBranch(_r, b, sha) { calls.push(['branch', b, sha]); },
    async commitFiles(_r, b, args) { calls.push(['commit', b, args]); return 'c1'; },
    async openDraftPr(_r, args) { calls.push(['pr', args]); return { number: 3, url: 'https://github.com/a/b/pull/3', draft: true }; },
  };
}
const REPO = { owner: 'a', name: 'b', full: 'a/b' };

test('scannablePath skips vendored, built and minified files', () => {
  assert.equal(scannablePath('src/a.css'), true);
  assert.equal(scannablePath('src/App.tsx'), true);
  for (const p of ['node_modules/x/a.css', 'dist/a.css', 'a.min.css', 'a.d.ts', 'README.md', 'vendor/a.js']) assert.equal(scannablePath(p), false, p);
});

test('planCleanup reads tokens from the repo and replaces exact matches only', async () => {
  const gh = fakeGh();
  const plan = await planCleanup({ gh, repo: REPO });
  assert.ok(!plan.empty);
  const paths = plan.files.map((f) => f.path).sort();
  assert.deepEqual(paths, ['src/Card.vue', 'styles/app.css']);
  const app = plan.files.find((f) => f.path === 'styles/app.css');
  assert.match(app.after, /color: var\(--brand\)/);
  assert.match(app.after, /padding: var\(--space-4\)/);
  assert.match(app.after, /border-radius: var\(--radius-md\)/);
  assert.match(app.after, /margin: 24px/); // no token for 24px
  assert.ok(plan.fixes >= 5);
  assert.ok(plan.after.score > plan.before.score);
  assert.equal(plan.files.find((f) => f.path === 'styles/tokens.css'), undefined, 'token definitions are not rewritten');
  // gh was only read
  assert.deepEqual(gh.calls.filter((c) => Array.isArray(c)), []);
});

test('planCleanup refuses a repo the token cannot write to, and archived repos', async () => {
  await assert.rejects(planCleanup({ gh: fakeGh({ canPush: false }), repo: REPO }), (e) => e.code === 'no_write');
  await assert.rejects(planCleanup({ gh: fakeGh({ archived: true }), repo: REPO }), (e) => e.code === 'repo_archived');
});

test('planCleanup says so when there are no tokens or nothing to replace', async () => {
  const none = await planCleanup({ gh: fakeGh({ files: { 'a.css': '.a{color:#123456}' } }), repo: REPO });
  assert.equal(none.empty, 'no_tokens');
  const nothing = await planCleanup({ gh: fakeGh({ files: { 'a.css': ':root{--c:#111111} .a{color:var(--c)}' } }), repo: REPO });
  assert.equal(nothing.empty, 'nothing_to_fix');
});

test('openCleanupPr writes a designlang/ branch and a draft PR, nothing else', async () => {
  const gh = fakeGh();
  const plan = await planCleanup({ gh, repo: REPO });
  const out = await openCleanupPr({ gh, repo: REPO, plan, now: new Date('2026-11-12T00:00:00Z'), rand: () => 0.5 });
  assert.match(out.branch, /^designlang\/debt-cleanup-20261112-[0-9a-f]{5}$/);
  assert.equal(out.draft, true);
  const kinds = gh.calls.filter(Array.isArray).map((c) => c[0]);
  assert.deepEqual(kinds, ['branch', 'commit', 'pr']);
  const pr = gh.calls.find((c) => c[0] === 'pr')[1];
  assert.equal(pr.base, 'main');
  assert.equal(pr.head, out.branch);
  assert.match(pr.body, /draft/i);
  const commit = gh.calls.find((c) => c[0] === 'commit')[2];
  assert.equal(commit.baseCommit, 'c0');
  assert.deepEqual(commit.files.map((f) => f.path).sort(), ['src/Card.vue', 'styles/app.css']);
});

test('the PR description is clear and escapes hostile paths', async () => {
  const plan = await planCleanup({ gh: fakeGh(), repo: REPO });
  const body = prBody(plan);
  assert.match(body, /Design Debt score/);
  assert.match(body, /styles\/app\.css/);
  assert.match(body, /close this PR/);
  assert.match(prTitle(plan), /^Replace \d+ hardcoded design values? with tokens$/);
  const evil = prBody({ ...plan, files: [{ path: 'a`|b.css', fixes: 1 }] });
  assert.ok(!evil.includes('a`|b'));
  assert.match(branchName(new Date('2026-11-12T00:00:00Z'), () => 0), /^designlang\//);
});

test('openCleanupPr with nothing to commit throws', async () => {
  await assert.rejects(openCleanupPr({ gh: fakeGh(), repo: REPO, plan: { files: [] } }), (e) => e.code === 'nothing_to_do');
});

// ---- guarded fetch ------------------------------------------------------------------------

function serve(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

test('guarded fetch connects to the validated address, follows redirects through the checker, and caps size', async () => {
  const { server, port } = await serve((req, res) => {
    if (req.url === '/redir') { res.writeHead(302, { location: 'http://other.test/css' }); res.end(); return; }
    if (req.url === '/big') { res.end('a'.repeat(5000)); return; }
    res.setHeader('content-type', 'text/css');
    res.end(`.ok{color:red} /* host=${req.headers.host} */`);
  });
  try {
    const seen = [];
    const checker = { async check(host) { seen.push(host); return host === 'blocked.test' ? { ok: false, reason: 'private' } : { ok: true, addresses: ['127.0.0.1'] }; } };
    const validate = (raw) => { const u = new URL(raw); return { ok: true, url: u.href }; };
    const f = createGuardedFetchText({ checker, validate });
    const a = await f(`http://site.test:${port}/a.css`);
    assert.equal(a.ok, true);
    assert.match(a.text, /host=site\.test/);
    const big = await f(`http://site.test:${port}/big`, { maxBytes: 100 });
    assert.equal(big.text.length, 100);
    // the redirect target is validated like any other host
    const blockedChecker = { async check(host) { seen.push(host); return host === 'other.test' ? { ok: false, reason: 'private' } : { ok: true, addresses: ['127.0.0.1'] }; } };
    const r = await createGuardedFetchText({ checker: blockedChecker, validate })(`http://site.test:${port}/redir`);
    assert.equal(r.ok, false);
    assert.equal(r.blocked, 'private');
    assert.ok(seen.includes('other.test'));
    const guard = createUrlGuard({ checker: { async check(h) { return { ok: h !== 'blocked.test' }; } }, validate });
    assert.equal(await guard('http://fine.test/x.css'), true);
    assert.equal(await guard('http://blocked.test/x.css'), false);
  } finally {
    server.close();
  }
});

test('guarded fetch refuses what url-safety refuses, without any network', async () => {
  const f = createGuardedFetchText({ checker: { async check() { throw new Error('should not resolve'); } } });
  for (const u of ['http://127.0.0.1/', 'http://169.254.169.254/latest', 'file:///etc/passwd', 'http://localhost/']) {
    const r = await f(u);
    assert.equal(r.ok, false, u);
  }
});

// ---- service ---------------------------------------------------------------------------------

test('the Pro gate treats every plan but free as Pro', async () => {
  const db = (plan) => ({ rpc: async () => ({ data: plan ? { plan } : null }) });
  assert.equal((await proFeatures(db('free'), { id: 'u' })).pro, false);
  assert.equal((await proFeatures(db(null), { id: 'u' })).pro, false);
  assert.equal((await proFeatures(db('pro'), { id: 'u' })).pro, true);
  assert.equal((await proFeatures(db('agency'), { id: 'u' })).pro, true);
  assert.equal(CREDITS.scan, 1);
});

test('hostKey groups by host or repo, and saveReport stores a bounded summary', async () => {
  assert.equal(hostKey('url', 'https://www.Example.com/a?b'), 'example.com');
  assert.equal(hostKey('repo', 'Acme/Site'), 'acme/site');
  const report = analyzeSheets([{ name: 't.css', text: '.a{color:#777;padding:9px} #x .y .z .w{color:#ddd !important}' }]);
  let args;
  const db = { rpc: async (name, a) => { args = { name, ...a }; return { data: 'rid' }; } };
  const id = await saveReport(db, { user: { id: 'u' }, kind: 'url', target: 'https://www.example.com/', report });
  assert.equal(id, 'rid');
  assert.equal(args.name, 'save_debt_report');
  assert.equal(args.p_host, 'example.com');
  assert.equal(args.p_score, report.score);
  assert.ok(JSON.stringify(args.p_summary).length < 16000);
  assert.equal('stats' in args.p_report, false);
  assert.equal('stats' in storedReport(report), false);
  assert.ok(summaryOf(report).parts);
  // The run lists show the headline, so it travels in the summary.
  assert.equal(summaryOf(report).headline, report.headline);
  assert.equal(typeof report.headline, 'string');
  await assert.rejects(saveReport({ rpc: async () => ({ error: { message: 'x' } }) }, { user: { id: 'u' }, kind: 'url', target: 'https://a.test', report }), /save_debt_report/);
});

// ---- view -------------------------------------------------------------------------------------

test('dial fills in proportion and handles no score', () => {
  const a = dial(50);
  const [filled] = a.fill.split(' ').map(Number);
  const [arc] = a.track.split(' ').map(Number);
  assert.ok(Math.abs(filled - arc / 2) < 0.01);
  assert.equal(Number(dial(null).fill.split(' ')[0]), 0);
  assert.equal(Number(dial(500).fill.split(' ')[0]), Number(dial(100).fill.split(' ')[0]));
});

test('trend is oldest first on a fixed 0-100 axis', () => {
  const rows = [
    { id: 'c', score: 80, grade: 'B', created_at: '2026-11-03T00:00:00Z' },
    { id: 'a', score: 40, grade: 'F', created_at: '2026-11-01T00:00:00Z' },
    { id: 'n', score: null, created_at: '2026-11-02T00:00:00Z' },
  ];
  assert.deepEqual(seriesOf(rows).map((r) => r.id), ['a', 'c']);
  const t = trend(rows, 100, 100, 0);
  assert.equal(t.delta, 40);
  assert.equal(t.points[0].y, 60);
  assert.equal(t.points[1].y, 20);
  assert.match(t.path, /^M0 60 L100 20$/);
  assert.equal(trend([rows[0]]).delta, null);
  assert.match(deltaText(40), /Up 40 points/);
  assert.match(deltaText(null), /Run it again/);
});

test('view helpers', () => {
  assert.equal(gradeTone('A'), 'good');
  assert.equal(gradeTone('F'), 'bad');
  assert.equal(looksLikeRepo('acme/site'), true);
  assert.equal(looksLikeRepo('https://example.com'), false);
  assert.equal(barPct(0), 0);
  assert.equal(barPct(0.3), 2);
  const g = byHost([{ host: 'a', created_at: '2026-01-02' }, { host: 'b', created_at: '2026-01-03' }, { host: 'a', created_at: '2026-01-01' }]);
  assert.deepEqual(g.map((x) => x.host), ['b', 'a']);
  assert.equal(g[1].reports.length, 2);
});
