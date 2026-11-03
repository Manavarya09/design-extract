// Re-theme hosted flow: the run route over fakes (GitHub, the store, the
// browser, the model), the monthly allowance and every path that must not
// count, the archive reader against hostile tarballs, and the model-output
// checks.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { handleRun, handleInfo, allowanceText, allowanceOf } from './retheme/service.js';
import { readTarGz, textFiles, ArchiveError } from './retheme/tar.js';
import { validateMapping, cleanSummary, mapTokens, writeSummary } from './retheme/assist.js';
import { rethemeChat } from './retheme/ai.js';
import { prBody, branchFor } from './retheme/pr.js';
import { installProblems } from './retheme/verify.js';
import { sandboxProfile, sandboxBackend } from './retheme/sandbox.js';
import { hostedFontResolver } from './retheme/fonts.js';
import { readJsonEvents } from './assistant/sse.js';
import { GitHubError } from './debt/github.js';
import { AIError } from './ai/provider.js';
import { reasonFor } from './paywall.js';
import { readRepoDir, planRetheme } from '../../src/retheme/index.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const FX = join(HERE, '..', '..', 'tests', 'fixtures', 'retheme');
const SNAP = JSON.parse(readFileSync(join(FX, 'linear-snapshot.json'), 'utf8'));
const TOKEN = 'github_pat_11ABCDEFG0123456789_abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRS';
const USER = { id: '11111111-1111-4111-8111-111111111111' };
const PROJECT = '22222222-2222-4222-8222-222222222222';
const CONN = '33333333-3333-4333-8333-333333333333';
const WS = '44444444-4444-4444-8444-444444444444';
const SHA = 'a'.repeat(40);

// ---- a tar.gz builder for fixtures and hostile archives ------------------------

function header(name, { size = 0, type = '0', link = '' } = {}) {
  const h = Buffer.alloc(512);
  h.write(name.slice(0, 100), 0, 'utf8');
  h.write('0000644\0', 100);
  h.write('0000000\0', 108);
  h.write('0000000\0', 116);
  h.write(`${size.toString(8).padStart(11, '0')}\0`, 124);
  h.write('00000000000\0', 136);
  h.write('        ', 148);
  h.write(type, 156);
  h.write(link.slice(0, 100), 157);
  h.write('ustar\0', 257);
  h.write('00', 263);
  let sum = 0;
  for (const b of h) sum += b;
  h.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148);
  return h;
}

function tarGz(entries, top = 'acme-app-aaaaaaa') {
  const parts = [];
  for (const e of entries) {
    const name = e.raw ? e.path : `${top}/${e.path}`;
    const data = Buffer.from(e.data ?? '');
    if (e.pax) {
      const rec = ` path=${top}/${e.pax}\n`;
      let len = rec.length + 1;
      while (String(len).length + rec.length !== len) len = String(len).length + rec.length;
      const body = Buffer.from(`${len}${rec}`);
      parts.push(header('PaxHeader', { size: body.length, type: 'x' }), body, Buffer.alloc((512 - (body.length % 512)) % 512));
    }
    parts.push(header(name, { size: e.type === '2' || e.type === '1' ? 0 : data.length, type: e.type || '0', link: e.link || '' }));
    if (!e.type || e.type === '0') parts.push(data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  parts.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(parts));
}

async function fixtureTar(name) {
  const { files } = await readRepoDir(join(FX, name));
  return tarGz([...files].map(([path, data]) => ({ path, data })));
}

// ---- fakes ---------------------------------------------------------------------

function fakeGitHub({ archive, fail = {} } = {}) {
  const calls = [];
  const gh = {
    calls,
    async repo() { calls.push(['repo']); if (fail.repo) throw fail.repo; return { full: 'acme/app', defaultBranch: 'main', archived: false, disabled: false, canPush: true }; },
    async branchHead(_r, b) { calls.push(['branchHead', b]); return { commitSha: SHA, treeSha: 'b'.repeat(40) }; },
    async tarball(_r, sha) { calls.push(['tarball', sha]); if (fail.tarball) throw fail.tarball; return archive; },
    async createBranch(_r, branch, sha) { calls.push(['createBranch', branch, sha]); if (!branch.startsWith('designlang/')) throw new Error('bad branch'); },
    async commitTree(_r, branch, o) {
      const n = calls.filter((c) => c[0] === 'commit').length;
      calls.push(['commit', branch, o.message.split('\n')[0], o.files.map((f) => f.path), o.files, o.baseCommit]);
      return { sha: `c${n}`.padEnd(40, '0'), tree: `t${n}`.padEnd(40, '0') };
    },
    async openDraftPr(_r, o) { calls.push(['pr', o]); if (fail.pr) throw fail.pr; return { number: 42, url: 'https://github.com/acme/app/pull/42', draft: true }; },
  };
  return gh;
}

function fakeStore({ plan = 'pro', used = 0, busy = false } = {}) {
  const jobs = [];
  return {
    jobs,
    async loadSource() { return { workspaceId: WS, url: 'https://linear.app/', host: 'linear.app', snapshot: SNAP }; },
    async connection() { return { id: CONN, repo: 'acme/app', token_enc: 'enc' }; },
    async connections() { return [{ id: CONN, repo: 'acme/app', token_hint: 'PQRS' }]; },
    async projects() { return []; },
    async listJobs() { return jobs; },
    async touchConnection() {},
    async planOf() { return plan; },
    async used() { return used + jobs.filter((j) => j.pr_url).length; },
    async start({ limit, repo }) {
      const u = used + jobs.filter((j) => j.pr_url && j.status !== 'failed').length;
      if (u >= limit) return { status: 'limit', used: u, limit };
      if (busy || jobs.some((j) => j.status === 'running')) return { status: 'busy', used: u, limit };
      const job = { id: `55555555-5555-4555-8555-55555555555${jobs.length}`, status: 'running', repo, pr_url: null };
      jobs.push(job);
      return { status: 'ok', id: job.id, used: u, limit };
    },
    async finish(id, out) { Object.assign(jobs.find((j) => j.id === id), { status: 'draft', pr_url: out.pr.url, brand_score: out.brandAfter, result: out.result }); },
    async fail(id, code) { Object.assign(jobs.find((j) => j.id === id), { status: 'failed', error: code }); },
  };
}

let PNG;
async function png(color) {
  return sharp({ create: { width: 320, height: 200, channels: 3, background: color } }).png().toBuffer();
}

// A browser that "renders" the sample sheet as a flat colour taken from its CSS.
function fakeBrowser() {
  return async () => ({
    async newPage() {
      let bg = '#ffffff';
      let font = 'system-ui';
      return {
        async setContent(html) {
          bg = /--background:(#[0-9a-f]{6})/.exec(html)?.[1] || '#ffffff';
          font = /font-family:"([^"]+)"/.exec(html)?.[1] || 'system-ui';
        },
        async emulateMedia() {}, async goto() {}, async waitForTimeout() {},
        async screenshot() { return png(bg); },
        async evaluate(fn) {
          if (typeof fn === 'function' && fn.name === 'measureInPage') return { texts: [{ family: font, chars: 400 }], shapes: [{ kind: 'button', radius: 3, h: 36 }, { kind: 'card', radius: 9, h: 120 }] };
          return undefined;
        },
      };
    },
    async close() {},
  });
}

function deps({ gh, store = fakeStore(), ai = null, decrypt = () => TOKEN } = {}) {
  return {
    store, ai, getUser: async () => USER, limiter: { take: () => ({ allowed: true }) }, reposConfigured: () => true,
    decryptToken: decrypt, redact: (t, tok) => String(t).split(tok).join('[token]'), github: () => gh,
    verify: { backend: null, openBrowser: fakeBrowser(), cache: null, hide: [] },
    now: () => new Date('2026-11-13T10:00:00Z'),
  };
}

const post = (body) => new Request('http://x/api/retheme', { method: 'POST', body: JSON.stringify(body) });
const runBody = { project: PROJECT, connection_id: CONN, options: { cleanup: true } };

async function events(res) {
  const out = [];
  for await (const ev of readJsonEvents(res.body)) out.push(ev);
  return out;
}

// ---- the run ------------------------------------------------------------------------

describe('POST /api/retheme', () => {
  test('re-themes the Next fixture as linear.app and opens a draft PR with small commits', async () => {
    const gh = fakeGitHub({ archive: await fixtureTar('next-shadcn-v4') });
    const store = fakeStore({ used: 1 });
    const res = await handleRun(post(runBody), deps({ gh, store }));
    assert.equal(res.status, 200);
    const evs = await events(res);
    const done = evs.find((e) => e.type === 'done');
    assert.ok(done, JSON.stringify(evs.filter((e) => e.type === 'error')));
    assert.equal(done.pr.url, 'https://github.com/acme/app/pull/42');
    assert.equal(done.verifyMode, 'kit');
    assert.equal(done.allowance.text, '3 of 5 re-themes left this month');
    assert.equal(evs[0].allowance.text, '4 of 5 re-themes left this month');

    const branch = gh.calls.find((c) => c[0] === 'createBranch');
    assert.match(branch[1], /^designlang\/retheme-linear-app-20261113-[0-9a-f]{5}$/);
    assert.equal(branch[2], SHA);
    const commits = gh.calls.filter((c) => c[0] === 'commit');
    assert.deepEqual(commits.map((c) => c[2]), [
      'Re-theme colour, radius and shadow tokens from linear.app',
      'Switch fonts from linear.app',
      'Replace hardcoded colours with theme tokens from linear.app',
      'Add before and after screenshots of the re-theme',
    ]);
    assert.deepEqual(commits[0][3], ['app/globals.css']);
    assert.deepEqual(commits[1][3], ['app/layout.tsx']);
    assert.deepEqual(commits[2][3].sort(), ['app/pricing/page.tsx', 'components/site-header.tsx']);
    // each commit builds on the previous one
    assert.equal(commits[0][5], SHA);
    assert.equal(commits[1][5], 'c0'.padEnd(40, '0'));
    // fonts: Inter (same as linear, free) and a free mono for Berkeley Mono
    const layout = commits[1][4][0].content;
    assert.match(layout, /import \{ Inter, Roboto_Mono \} from "next\/font\/google";/);
    // screenshots are bytes under .designlang/
    for (const f of commits[3][4]) {
      assert.match(f.path, /^\.designlang\/retheme\/[a-z0-9-]+-(before|after)\.png$/);
      assert.equal(f.encoding, 'base64');
    }
    const pr = gh.calls.find((c) => c[0] === 'pr')[1];
    assert.equal(pr.base, 'main');
    assert.equal(pr.head, branch[1]);
    assert.match(pr.body, /### Brand match/);
    assert.match(pr.body, /### How to undo/);
    assert.match(pr.body, /Your app was not run/);
    assert.match(pr.body, /Roboto Mono instead of Berkeley Mono/);
    assert.match(pr.body, new RegExp(`https://github.com/acme/app/blob/${branch[1]}/\\.designlang/retheme/`));
    assert.ok(!pr.body.includes(TOKEN));
    assert.equal(store.jobs[0].status, 'draft');
    assert.ok(done.brand.after > done.brand.before, `${done.brand.before} -> ${done.brand.after}`);
  });

  test('free plan: 402 pro_only, nothing started', async () => {
    const store = fakeStore({ plan: 'free' });
    const res = await handleRun(post(runBody), deps({ gh: fakeGitHub(), store }));
    assert.equal(res.status, 402);
    assert.equal((await res.json()).code, 'pro_only');
    assert.equal(store.jobs.length, 0);
  });

  test('allowance used up: 402 retheme_limit, mapped by the paywall', async () => {
    const res = await handleRun(post(runBody), deps({ gh: fakeGitHub(), store: fakeStore({ used: 5 }) }));
    assert.equal(res.status, 402);
    const body = await res.json();
    assert.equal(body.code, 'retheme_limit');
    assert.equal(body.allowance.text, '0 of 5 re-themes left this month');
    assert.equal(reasonFor(402, 'retheme_limit'), 'limit');
  });

  test('a run already going: 409', async () => {
    const res = await handleRun(post(runBody), deps({ gh: fakeGitHub(), store: fakeStore({ busy: true }) }));
    assert.equal(res.status, 409);
    assert.equal((await res.json()).code, 'retheme_busy');
  });

  const notCounted = async (gh, store = fakeStore()) => {
    const evs = await events(await handleRun(post(runBody), deps({ gh, store })));
    const err = evs.find((e) => e.type === 'error');
    assert.ok(err, 'an error event');
    assert.equal(err.counted, false);
    assert.match(err.error, /does not count toward your 5 re-themes/);
    assert.equal(store.jobs[0].status, 'failed');
    assert.equal(await store.used(), 0);
    assert.ok(!JSON.stringify(evs).includes(TOKEN));
    return err;
  };

  test('GitHub failure while reading: failed, does not count, no token in the message', async () => {
    const err = await notCounted(fakeGitHub({ fail: { tarball: new GitHubError(429, 'github_rate_limit', `rate limited for ${TOKEN}`) } }));
    assert.equal(err.code, 'github_rate_limit');
  });

  test('nothing to change: failed, no PR, does not count', async () => {
    const archive = tarGz([{ path: 'package.json', data: '{"name":"x","dependencies":{"react":"19"}}' }, { path: 'src/App.jsx', data: 'export default () => <p style={{ color: "#333" }}>hi</p>' }]);
    const gh = fakeGitHub({ archive });
    const err = await notCounted(gh);
    assert.equal(err.code, 'nothing_to_change');
    assert.ok(!gh.calls.some((c) => c[0] === 'createBranch'));
  });

  test('PR refused by GitHub after the commits: failed, does not count', async () => {
    const err = await notCounted(fakeGitHub({ archive: await fixtureTar('vite-tailwind-v3'), fail: { pr: new GitHubError(422, 'github_conflict', 'GitHub refused the change: A pull request already exists') } }));
    assert.equal(err.code, 'github_conflict');
  });

  test('a repo larger than the cap: failed, does not count', async () => {
    const err = await notCounted(fakeGitHub({ fail: { tarball: new GitHubError(413, 'repo_too_large', 'The repository is larger than the re-theme limit.') } }));
    assert.equal(err.code, 'repo_too_large');
  });

  test('a failed run frees its slot for the next one', async () => {
    const store = fakeStore({ used: 4 });
    await events(await handleRun(post(runBody), deps({ gh: fakeGitHub({ fail: { tarball: new GitHubError(502, 'github_error', 'x') } }), store })));
    const evs = await events(await handleRun(post(runBody), deps({ gh: fakeGitHub({ archive: await fixtureTar('plain-css') }), store })));
    assert.ok(evs.find((e) => e.type === 'done'));
    assert.equal(evs.find((e) => e.type === 'done').verifyMode, 'static');
  });

  test('the model helps when it is there, and its output is checked', async () => {
    const archive = tarGz([
      { path: 'package.json', data: '{"name":"x","dependencies":{"vite":"6"}}' },
      { path: 'src/theme.css', data: ':root {\n  --sky-glow: #88ccff;\n  --zz-unused: #123456;\n  --bg: #ffffff;\n}\n' },
    ]);
    const asked = [];
    const ai = {
      async structured(o) {
        asked.push(o);
        return { data: { mappings: [{ name: '--sky-glow', role: 'primary' }, { name: '--not-in-repo', role: 'primary' }, { name: '--zz-unused', role: 'drop table' }] }, costUsd: 0.001, model: 'fast' };
      },
      async chat() { return { text: 'This re-themes the app. See https://evil.example and <img src=x> thanks @someone\n# Heading', costUsd: 0.001, model: 'fast' }; },
    };
    const gh = fakeGitHub({ archive });
    const evs = await events(await handleRun(post(runBody), deps({ gh, ai })));
    const done = evs.find((e) => e.type === 'done');
    assert.ok(done, JSON.stringify(evs));
    assert.equal(done.result.ai.mapped, 1);
    assert.equal(asked[0].tier, 'fast');
    assert.ok(asked[0].messages[0].content.includes('--sky-glow'));
    const css = gh.calls.find((c) => c[0] === 'commit')[4][0].content;
    assert.match(css, /--sky-glow: #[0-9a-f]{6};/);
    assert.match(css, /--zz-unused: #123456;/);
    const body = gh.calls.find((c) => c[0] === 'pr')[1].body;
    assert.ok(!/evil\.example|<img|@someone|^# Heading/m.test(body));
  });

  test('a model failure falls back to the deterministic path', async () => {
    const ai = { async structured() { throw new AIError('rate', 'slow down'); }, async chat() { throw new AIError('quota', 'no money'); } };
    const evs = await events(await handleRun(post(runBody), deps({ gh: fakeGitHub({ archive: await fixtureTar('vite-tailwind-v3') }), ai })));
    const done = evs.find((e) => e.type === 'done');
    assert.ok(done);
    assert.equal(done.result.ai.summary, false);
  });
});

describe('GET /api/retheme', () => {
  test('allowance and preview of the new theme', async () => {
    const res = await handleInfo(new Request(`http://x/api/retheme?project=${PROJECT}`), deps({ gh: fakeGitHub(), store: fakeStore({ plan: 'team', used: 3 }) }));
    const body = await res.json();
    assert.equal(body.allowance.text, '17 of 20 re-themes left this month');
    assert.equal(body.preview.host, 'linear.app');
    assert.equal(body.preview.mode, 'site');
    assert.match(body.preview.root.primary, /^#[0-9a-f]{6}$/);
    assert.equal(body.preview.fonts.sans.family, 'Inter');
    assert.equal(body.available.appVerify, false);
  });
  test('allowance text', () => {
    assert.equal(allowanceText(allowanceOf('agency', 59)), '1 of 60 re-themes left this month');
    assert.equal(allowanceText(allowanceOf('free', 0)), 'Re-themes are part of Pro');
  });
});

// ---- hostile archives ----------------------------------------------------------------

describe('readTarGz', () => {
  test('links, traversal, absolute names and oversize files never become files', () => {
    const gz = tarGz([
      { path: 'app/globals.css', data: ':root{--background:#fff}' },
      { path: 'app/link.css', type: '2', link: '/etc/passwd' },
      { path: 'app/hard.css', type: '1', link: 'app/globals.css' },
      { path: '../../escape.css', data: 'x' },
      { path: 'a/../../escape2.css', data: 'x' },
      { path: '/etc/evil', data: 'x', raw: true },
      { path: 'fifo', type: '6' },
      { path: 'big.css', data: 'a'.repeat(2048) },
      { pax: 'deep/long/name/from/pax.css', path: 'short.css', data: ':root{}' },
    ]);
    const { entries, skipped } = readTarGz(gz, { limits: { compressedBytes: 1e6, bytes: 1e6, entries: 100, fileBytes: 1024, textBytes: 1024 } });
    assert.deepEqual(entries.map((e) => e.path).sort(), ['app/globals.css', 'deep/long/name/from/pax.css']);
    const why = Object.fromEntries(skipped.map((s) => [s.path, s.reason]));
    assert.equal(why['app/link.css'], 'symlink');
    assert.equal(why['app/hard.css'], 'hardlink');
    assert.equal(why['../../escape.css'], 'unsafe_name');
    assert.equal(why['a/../../escape2.css'], 'unsafe_name');
    assert.equal(why['/etc/evil'], 'unsafe_name');
    assert.equal(why['big.css'], 'too_large');
    assert.equal(why.fifo, 'special_file');
    assert.ok(!entries.some((e) => e.path.includes('evil')));
  });
  test('a gzip bomb stops at the decompressed cap', () => {
    const bomb = gzipSync(Buffer.alloc(8 * 1024 * 1024));
    assert.throws(() => readTarGz(bomb, { limits: { compressedBytes: 1e8, bytes: 1024 * 1024, entries: 10, fileBytes: 1e6, textBytes: 1e6 } }), (e) => e instanceof ArchiveError && e.code === 'repo_too_large');
  });
  test('too many entries is refused', () => {
    const gz = tarGz(Array.from({ length: 30 }, (_, i) => ({ path: `f${i}.css`, data: 'x' })));
    assert.throws(() => readTarGz(gz, { limits: { compressedBytes: 1e6, bytes: 1e6, entries: 10, fileBytes: 1e6, textBytes: 1e6 } }), (e) => e.code === 'repo_too_large');
  });
  test('only text files under the cap are read for planning', () => {
    const files = textFiles([{ path: 'a.css', data: Buffer.from(':root{}') }, { path: 'logo.png', data: Buffer.from([0, 1, 2]) }, { path: 'node_modules/x.css', data: Buffer.from('x') }, { path: 'bin.js', data: Buffer.from([0x61, 0, 0x62]) }]);
    assert.deepEqual([...files.keys()], ['a.css']);
  });
});

// ---- sandbox and install guards -----------------------------------------------------------

describe('sandbox', () => {
  test('app runs are off unless switched on', () => {
    assert.equal(sandboxBackend({}, 'darwin'), null);
    assert.equal(sandboxBackend({ RETHEME_APP_VERIFY: '1' }, 'win32'), null);
  });
  test('the profile denies network except the proxy, and writes outside the work folder', () => {
    const p = sandboxProfile({ work: '/tmp/w', proxyPort: 4321, home: '/Users/me', hide: ['/srv/designlang'] });
    assert.match(p, /\(deny network-outbound\)/);
    assert.match(p, /\(allow network-outbound \(remote ip "localhost:4321"\)\)/);
    assert.ok(!/remote ip "localhost:\*"/.test(p));
    assert.match(p, /\(deny file-write\*\)\n\(allow file-write\* \(subpath "\/tmp\/w"\)/);
    assert.match(p, /\(deny file-read\* .*\(subpath "\/Users\/me\/\.ssh"\).*\(subpath "\/srv\/designlang"\)\)/);
  });
  test('dependencies that are not from the registry keep the app out of app mode', () => {
    assert.deepEqual(installProblems('{"dependencies":{"next":"16.4.3","react":"^19","x":"npm:react@19"}}'), []);
    const bad = installProblems(JSON.stringify({ dependencies: { a: 'git+ssh://git@github.com/x/y', b: 'file:../../etc', c: 'https://evil.example/t.tgz', d: 'owner/repo', e: 'link:..' }, workspaces: ['p/*'] }));
    assert.equal(bad.length, 6);
  });
});

// ---- model output checks and PR text -------------------------------------------------------

describe('assist', () => {
  test('validateMapping keeps only real names and real roles', () => {
    const m = validateMapping({ mappings: [{ name: '--a', role: 'primary' }, { name: '--b', role: 'nope' }, { name: '--c', role: 'border' }, null, { name: 5 }] }, new Set(['--a', '--b']));
    assert.deepEqual(m, { '--a': 'primary' });
  });
  test('cleanSummary strips links, HTML, mentions, headings and caps length', () => {
    const s = cleanSummary('# Title\n<script>x</script> See [docs](https://x.y) and https://evil.z, ping @octocat. ![i](https://t/p.png)\n- item');
    assert.ok(!/https?:|<|@octocat|^#|^-/m.test(s));
    assert.match(s, /See docs and/);
    assert.ok(cleanSummary('word '.repeat(500)).length <= 901);
  });
  test('no model: deterministic summary and no mapping', async () => {
    assert.deepEqual((await mapTokens(null, [{ name: '--a', value: '#fff' }])).mapping, {});
    const s = await writeSummary(null, { host: 'linear.app', tokens: 3, files: 1, brandBefore: 40, brandAfter: 80, verifyMode: 'kit' });
    assert.match(s.text, /went from 40 to 80/);
  });
  test('the AI seam caps spend per run', async () => {
    const chat = rethemeChat({ async chat() { return { text: 'ok', costUsd: 0.3 }; } });
    await chat({ messages: [] });
    await assert.rejects(chat({ messages: [] }), (e) => e.kind === 'cost_cap');
  });
});

describe('pr', () => {
  test('branch names stay under designlang/', () => {
    assert.match(branchFor('https://evil/../x', new Date('2026-11-13'), () => 0.5), /^designlang\/retheme-[a-z0-9-]+-20261113-[0-9a-f]{5}$/);
  });
  test('the body never carries markup from file names', () => {
    const plan = { theme: { host: 'linear.app' }, commits: [{ title: 'T', changes: [{ path: 'a`b|<c>.css', details: [1] }] }], fonts: {}, stack: { framework: 'next', styling: 'shadcn' }, skipped: [], notes: [] };
    const body = prBody({ plan, verify: null, summary: 'x', repo: 'a/b', branch: 'designlang/x' });
    assert.ok(body.includes('`a b c .css`'));
    assert.ok(!/[<>|]/.test(body.split('\n').find((l) => l.startsWith('- **T**'))));
  });
});

describe('fonts', () => {
  test('free families are kept, commercial ones get a free alternative, system fonts load nothing', () => {
    assert.equal(hostedFontResolver('Inter', 'sans').same, true);
    const mono = hostedFontResolver('Berkeley Mono', 'mono');
    assert.equal(mono.same, false);
    assert.match(mono.fallbackCss, /size-adjust: [\d.]+%;/);
    assert.equal(hostedFontResolver('Georgia', 'sans').google, null);
  });
  test('a Tailwind v3 fontFamily change also loads the font from the CSS entry', async () => {
    const { files } = await readRepoDir(join(FX, 'vite-tailwind-v3'));
    const plan = planRetheme({ files, snapshot: SNAP, resolveFont: hostedFontResolver });
    const fonts = plan.commits.find((c) => c.key === 'fonts');
    assert.deepEqual(fonts.changes.map((c) => c.path), ['tailwind.config.js', 'src/index.css']);
    const css = fonts.changes[1].after;
    assert.ok(css.startsWith('@import url("https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap");\n@tailwind base;'));
    assert.match(css, /font-family: "Inter Fallback";\n  src: local\("Arial"\);\n  size-adjust: [\d.]+%;/);
  });
});
