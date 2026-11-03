import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  flattenTokens, diffTokens, deltaE, contrastRatio, contrastRegressions, groupOf,
} from '../github-action/lib/diff.mjs';
import { renderComment, renderFailureComment, evaluateGate, code, MARKER } from '../github-action/lib/comment.mjs';
import { upsertComment, changedFiles } from '../github-action/lib/github.mjs';
import { normalizeApiBase, fetchProjectBaseline, hostedExtract, waitForUrl, requireKey } from '../github-action/lib/sources.mjs';

const KEY = `dlk_${'a'.repeat(43)}`;
const tok = (value, type = 'color') => ({ $value: value, $type: type });
const tree = (over = {}) => ({
  $metadata: { generator: 'designlang' },
  primitive: {
    color: { brand: { primary: tok('#635bff') }, background: { bg0: tok('#ffffff') }, text: { text0: tok('#1a1f36') } },
    spacing: { s0: tok('4px', 'dimension'), s1: tok('8px', 'dimension') },
    fontFamily: { f0: tok('Inter', 'fontFamily') },
  },
  semantic: {
    color: {
      action: { primary: tok('{primitive.color.brand.primary}'), onPrimary: tok('#ffffff') },
      surface: { default: tok('{primitive.color.background.bg0}') },
      text: { body: tok('{primitive.color.text.text0}') },
    },
  },
  ...over,
});

// ---- diff ----

test('identical trees have no changes', () => {
  const d = diffTokens(tree(), tree());
  assert.equal(d.counts.total, 0);
  assert.equal(d.severity, 'none');
});

test('aliases are resolved: rewiring to the same colour is no change, a new colour is', () => {
  const rewired = tree();
  rewired.semantic.color.action.primary = tok('{primitive.color.text.text0}');
  const d = diffTokens(tree(), rewired);
  assert.deepEqual(d.changes.map((c) => c.path), ['semantic.color.action.primary']);
  assert.equal(d.changes[0].from, '#635bff');
  assert.equal(d.changes[0].to, '#1a1f36');
  const same = tree();
  same.semantic.color.action.primary = tok('#635bff');
  assert.equal(diffTokens(tree(), same).counts.total, 0);
});

test('severity follows how far a colour or length moved and what kind of token it is', () => {
  const t = tree();
  t.primitive.color.text.text0 = tok('#1a1f37');                // imperceptible
  t.primitive.spacing.s1 = tok('9px', 'dimension');             // 1px
  assert.equal(diffTokens(tree(), t).severity, 'patch');

  const bigSpacing = tree();
  bigSpacing.primitive.spacing.s1 = tok('16px', 'dimension');
  assert.equal(diffTokens(tree(), bigSpacing).severity, 'major');

  const brand = tree();
  brand.primitive.color.brand.primary = tok('#ff0000');
  const d = diffTokens(tree(), brand);
  assert.equal(d.severity, 'major');
  assert.ok(d.changes.find((c) => c.path === 'semantic.color.action.primary' && c.deltaE > 20), 'the alias that points at it moves too');

  const font = tree();
  font.primitive.fontFamily.f0 = tok('Georgia', 'fontFamily');
  assert.equal(diffTokens(tree(), font).severity, 'major');
});

test('added and removed tokens are counted and grouped', () => {
  const next = tree();
  delete next.semantic.color.text;
  next.primitive.spacing.s2 = tok('16px', 'dimension');
  const d = diffTokens(tree(), next);
  assert.equal(d.counts.removed, 1);
  assert.equal(d.counts.added, 1);
  assert.equal(d.changes[0].severity, 'major', 'a removed semantic token is major, listed first');
  assert.deepEqual(d.groups.Spacing, { changed: 0, added: 1, removed: 0 });
  assert.equal(groupOf('semantic.color.x', 'color'), 'Color');
  assert.equal(groupOf('primitive.radius.r0', 'dimension'), 'Shape');
});

test('legacy flat token files still diff', () => {
  const d = diffTokens({ colors: { primary: '#111111' } }, { colors: { primary: '#222222' } });
  assert.equal(d.counts.changed, 1);
  assert.equal(flattenTokens({ a: { b: 1 } }).get('a.b').value, 1);
});

test('colour and contrast maths', () => {
  assert.equal(deltaE('#000000', '#000000'), 0);
  assert.ok(deltaE('#000000', '#ffffff') > 99);
  assert.equal(deltaE('nope', '#fff'), null);
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
  assert.equal(contrastRatio('#777777', '#ffffff') < 4.5, true);
});

test('contrast regressions: a pair that passed and now fails, new failing pairs, and fixes', () => {
  const worse = tree();
  worse.semantic.color.action.onPrimary = tok('#8a7cff');        // on #635bff: poor
  const r = contrastRegressions(tree(), worse);
  assert.equal(r.regressions.length, 1);
  assert.match(r.regressions[0].name, /action\.primary \/ semantic\.color\.action\.onPrimary/);
  assert.ok(r.regressions[0].before >= 4.5);

  const fixed = contrastRegressions(worse, tree());
  assert.equal(fixed.regressions.length, 0);
  assert.equal(fixed.fixed.length, 1);

  const newPair = tree();
  newPair.semantic.color.surface.onDefault = tok('#cccccc');
  const n = contrastRegressions(tree(), newPair);
  assert.equal(n.regressions.length, 1);
  assert.equal(n.regressions[0].before, null);

  assert.equal(contrastRegressions({}, {}).pairs, 0);
});

// ---- comment ----

const clean = { counts: { total: 0, changed: 0, added: 0, removed: 0 }, groups: {}, changes: [], severity: 'none' };
const base = { url: 'https://pr-1.vercel.app', mode: 'local', baseline: '`tokens.json` in this repo', tokens: clean, a11y: { regressions: [], fixed: [], pairs: 3 }, brand: null, runUrl: 'https://github.com/o/r/actions/runs/1' };

test('a clean run says so and starts with the marker the action uses to find its comment', () => {
  const md = renderComment({ ...base, verdict: { failed: false, reasons: [] } });
  assert.ok(md.startsWith(MARKER));
  assert.match(md, /\*\*Passed\*\*/);
  assert.match(md, /No token changes/);
  assert.match(md, /No new contrast failures\*\* across 3 pairs/);
  assert.match(md, /read locally in this runner/);
});

test('the comment lists token changes, a11y regressions and brand violations', () => {
  const d = diffTokens(tree(), (() => { const t = tree(); t.primitive.color.brand.primary = tok('#ff0000'); t.semantic.color.action.onPrimary = tok('#ffe0e0'); return t; })());
  const a11y = contrastRegressions(tree(), (() => { const t = tree(); t.primitive.color.brand.primary = tok('#ff0000'); t.semantic.color.action.onPrimary = tok('#ffe0e0'); return t; })());
  const brand = { files: 2, errors: 1, warnings: 1, violations: [
    { path: 'src/Button.css', line: 12, severity: 'error', found: '#ff0001', suggestion: 'var(--color-primary)' },
    { path: 'src/Card.tsx', line: 3, severity: 'warn', found: '13px', suggestion: null },
  ] };
  const verdict = evaluateGate({ failOn: 'major', failOnBrand: 'error', tokens: d, a11y, brand });
  const md = renderComment({ ...base, mode: 'hosted', tokens: d, a11y, brand, verdict });
  assert.match(md, /\*\*Failed\*\*: token drift is major \(fail-on: major\); 1 brand error/);
  assert.match(md, /\| Color \| \d+ \| 0 \| 0 \|/);
  assert.match(md, /`primitive\.color\.brand\.primary` `#635bff` -> `#ff0000` \(dE/);
  assert.match(md, /read by the designlang API/);
  assert.match(md, /1 new contrast failure/);
  assert.match(md, /`src\/Button\.css:12` \[error\] `#ff0001` -> `var\(--color-primary\)`/);
  assert.match(md, /1 error, 1 warning/);
});

test('text from the site cannot mention people, open links or break out of code spans', () => {
  assert.equal(code('a`b\n@everyone [x](http://evil)'), "`a'b @everyone [x](http://evil)`");
  assert.equal(code(''), '`(empty)`');
  assert.ok(code('x'.repeat(500)).length <= 72);
  const d = diffTokens({ primitive: { color: { a: tok('#000000') } } }, { primitive: { color: { a: tok('@org/team `![x](http://evil)') } } });
  const md = renderComment({ ...base, tokens: d, verdict: { failed: false, reasons: [] } });
  assert.ok(!/(^|[^`])@org\/team/.test(md.replace(/`[^`]*`/g, '')), 'only ever inside code spans');
  assert.ok(!md.includes('](http://evil)') || /`[^`]*\]\(http:\/\/evil\)[^`]*`/.test(md));
});

test('a huge diff is cut to fit under the comment size limit', () => {
  const many = { primitive: { color: Object.fromEntries(Array.from({ length: 4000 }, (_, i) => [`c${i}`, tok(`#${(i * 4099 % 0xffffff).toString(16).padStart(6, '0')}`)])) } };
  const d = diffTokens({}, many);
  const md = renderComment({ ...base, tokens: d, verdict: { failed: false, reasons: [] } });
  assert.ok(md.length < 65_000);
  assert.match(md, /and \d+ more/);
  assert.match(renderFailureComment({ url: 'https://x.example', message: 'boom `x`' }), /Could not check this preview/);
});

test('evaluateGate: severity thresholds, a11y and brand are each optional', () => {
  const t = (severity, total = 1) => ({ severity, counts: { total } });
  assert.equal(evaluateGate({ tokens: t('major') }).failed, false, 'default is report only');
  assert.equal(evaluateGate({ failOn: 'minor', tokens: t('patch') }).failed, false);
  assert.equal(evaluateGate({ failOn: 'minor', tokens: t('minor') }).failed, true);
  assert.equal(evaluateGate({ failOn: 'patch', tokens: t('none', 0) }).failed, false);
  assert.equal(evaluateGate({ failOnA11y: true, tokens: t('none', 0), a11y: { regressions: [{}] } }).failed, true);
  assert.equal(evaluateGate({ failOnA11y: false, tokens: t('none', 0), a11y: { regressions: [{}] } }).failed, false);
  const brand = { errors: 0, warnings: 2 };
  assert.equal(evaluateGate({ failOnBrand: 'error', tokens: t('none', 0), brand }).failed, false);
  assert.equal(evaluateGate({ failOnBrand: 'warn', tokens: t('none', 0), brand }).failed, true);
  assert.equal(evaluateGate({ failOnBrand: 'warn', tokens: t('none', 0), brand: { skipped: 'x', errors: 5, warnings: 0 } }).failed, false);
  assert.equal(evaluateGate({ failOn: 'patch', failOnA11y: true, tokens: t('patch'), a11y: { regressions: [{}, {}] } }).reasons.length, 2);
});

// ---- GitHub calls ----

function fakeGithub(existing = []) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method || 'GET', body: init.body && JSON.parse(init.body), auth: init.headers.authorization });
    if (/\/comments\?/.test(url)) return Response.json(existing);
    if (init.method === 'PATCH') return Response.json({ id: 77 });
    if (init.method === 'POST') return Response.json({ id: 99 }, { status: 201 });
    if (/pulls\/\d+\/files/.test(url)) return Response.json([{ filename: 'a.css', status: 'modified' }, { filename: 'b.css', status: 'removed' }]);
    return new Response('nope', { status: 404 });
  };
  return { calls, fetchImpl };
}

test('the first run creates the comment, the next run edits that same one', async () => {
  let g = fakeGithub([{ id: 5, body: 'someone else' }]);
  const first = await upsertComment({ fetchImpl: g.fetchImpl, repo: 'o/r', number: 3, token: 't0k', body: `${MARKER}\nhi` });
  assert.deepEqual(first, { action: 'created', id: 99 });
  assert.equal(g.calls.at(-1).method, 'POST');
  assert.equal(g.calls.at(-1).auth, 'Bearer t0k');

  g = fakeGithub([{ id: 5, body: 'someone else' }, { id: 8, body: `${MARKER}\nold` }]);
  const second = await upsertComment({ fetchImpl: g.fetchImpl, repo: 'o/r', number: 3, token: 't0k', body: `${MARKER}\nnew` });
  assert.deepEqual(second, { action: 'updated', id: 8 });
  assert.match(g.calls.at(-1).url, /issues\/comments\/8$/);
  assert.equal(g.calls.filter((c) => c.method === 'POST').length, 0);
});

test('a refused comment (a fork PR) is an error that does not contain the token', async () => {
  const fetchImpl = async () => new Response('forbidden', { status: 403 });
  await assert.rejects(upsertComment({ fetchImpl, repo: 'o/r', number: 1, token: 'SECRET-TOKEN', body: MARKER }), (e) => /403/.test(e.message) && !e.message.includes('SECRET-TOKEN'));
});

test('changed files leave out deleted ones', async () => {
  const g = fakeGithub();
  assert.deepEqual(await changedFiles({ fetchImpl: g.fetchImpl, repo: 'o/r', number: 3, token: 'x' }), ['a.css']);
});

// ---- API sources ----

test('the API base must be https (or localhost) with no credentials', () => {
  assert.equal(normalizeApiBase(undefined), 'https://api.designlang.app');
  assert.equal(normalizeApiBase('https://api.example.com/'), 'https://api.example.com');
  assert.equal(normalizeApiBase('http://localhost:3000'), 'http://localhost:3000');
  for (const bad of ['http://api.example.com', 'ftp://x', 'https://u:p@api.example.com', 'not a url']) assert.throws(() => normalizeApiBase(bad));
  assert.throws(() => requireKey('nope'));
});

test('the baseline comes from the project endpoint with the key as a Bearer header only', async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = { url, init }; return Response.json({ dtcg: tree(), site: 'stripe.com', capturedAt: '2026-11-01T00:00:00Z' }); };
  const b = await fetchProjectBaseline({ apiBase: 'https://api.example.com', key: KEY, fetchImpl });
  assert.equal(seen.url, 'https://api.example.com/api/context/figma');
  assert.equal(seen.init.headers.authorization, `Bearer ${KEY}`);
  assert.ok(!seen.url.includes(KEY));
  assert.match(b.label, /2026-11-01 \(stripe\.com\)/);
});

test('API failures become readable errors that never include the key', async () => {
  const run = (status, body) => fetchProjectBaseline({ apiBase: 'https://a.example', key: KEY, fetchImpl: async () => Response.json(body, { status }) });
  await assert.rejects(run(401, { error: { message: 'bad' } }), (e) => /rejected/.test(e.message) && !e.message.includes(KEY));
  await assert.rejects(run(402, { error: 'Pro only' }), /Pro only/);
  await assert.rejects(run(200, {}), /no tokens/);
  await assert.rejects(hostedExtract({ apiBase: 'https://a.example', key: KEY, url: 'https://x.example', fetchImpl: async () => { throw new Error(`boom ${KEY}`); } }), (e) => !e.message.includes(KEY));
});

test('waitForUrl retries until the preview answers and gives up at the deadline', async () => {
  let n = 0;
  const fetchImpl = async () => (++n < 3 ? new Response('', { status: 503 }) : new Response('ok'));
  assert.equal(await waitForUrl('https://p.example', { fetchImpl, sleep: async () => {} }), 200);
  assert.equal(n, 3);
  let t = 0;
  await assert.rejects(waitForUrl('https://p.example', { seconds: 10, fetchImpl: async () => { throw new Error('down'); }, sleep: async () => { t += 6000; }, now: () => t }), /did not respond within 10s/);
});

// ---- action.yml ----

test('action.yml keeps secrets and user input out of shell text', () => {
  const yml = readFileSync(new URL('../github-action/action.yml', import.meta.url), 'utf8');
  const runBlocks = [...yml.matchAll(/run: \|?\n?([\s\S]*?)(?=\n    - |\n*$)/g)].map((m) => m[1]).join('\n');
  assert.ok(!/\$\{\{/.test(runBlocks), 'every ${{ }} goes through env:');
  assert.match(yml, /DESIGNLANG_KEY: \$\{\{ inputs\.designlang-key \}\}/);
  assert.ok(!/echo[^\n]*DESIGNLANG_KEY/.test(yml));
});

// ---- the whole gate, against a local fake of the API ----

function fakeApi() {
  const next = tree();
  next.primitive.color.brand.primary = tok('#ff0000');
  const requests = [];
  const server = createServer((req, res) => {
    requests.push({ url: req.url, auth: req.headers.authorization });
    res.setHeader('content-type', 'application/json');
    if (req.url === '/preview') { res.end('{}'); return; }
    if (req.headers.authorization !== `Bearer ${KEY}`) { res.statusCode = 401; res.end('{"error":"no"}'); return; }
    if (req.url === '/api/context/figma') { res.end(JSON.stringify({ dtcg: tree(), site: 'example.com', capturedAt: '2026-11-01T00:00:00Z' })); return; }
    if (req.url === '/api/context/extract') { res.end(JSON.stringify({ dtcg: next })); return; }
    res.statusCode = 404; res.end('{}');
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, requests, port: server.address().port })));
}

function runGate(env) {
  return new Promise((resolve) => {
    const dir = mkdtempSync(join(tmpdir(), 'gate-'));
    const out = join(dir, 'out');
    const sum = join(dir, 'sum');
    writeFileSync(out, ''); writeFileSync(sum, '');
    const child = spawn(process.execPath, [fileURLToPath(new URL('../github-action/gate.mjs', import.meta.url))], {
      env: { PATH: process.env.PATH, GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: sum, ...env },
    });
    let log = '';
    child.stdout.on('data', (d) => { log += d; });
    child.stderr.on('data', (d) => { log += d; });
    child.on('close', (status) => {
      const result = { status, log, outputs: readFileSync(out, 'utf8'), summary: readFileSync(sum, 'utf8') };
      rmSync(dir, { recursive: true, force: true });
      resolve(result);
    });
  });
}

test('gate end to end: hosted read, project baseline, a failing severity, no secret in the log', async () => {
  const api = await fakeApi();
  try {
    const env = {
      PREVIEW_URL: `http://127.0.0.1:${api.port}/preview`, DESIGNLANG_KEY: KEY, EXTRACT: 'hosted',
      API_URL: `http://127.0.0.1:${api.port}`, WAIT_SECONDS: '5', BRAND_CHECK: 'false',
    };
    const report = await runGate({ ...env, FAIL_ON: 'none' });
    assert.equal(report.status, 0, report.log);
    assert.match(report.outputs, /result=pass/);
    assert.match(report.outputs, /severity=major/);
    assert.match(report.summary, /Passed with changes/);
    assert.match(report.summary, /`primitive\.color\.brand\.primary` `#635bff` -> `#ff0000`/);

    const gated = await runGate({ ...env, FAIL_ON: 'major' });
    assert.equal(gated.status, 1);
    assert.match(gated.outputs, /result=fail/);
    assert.match(gated.log, /::error::Preview Gate failed: token drift is major/);

    for (const r of [report, gated]) assert.ok(!r.log.includes(KEY.slice(4)) || r.log.includes(`::add-mask::${KEY}`));
    assert.ok(!report.log.replace(`::add-mask::${KEY}`, '').includes(KEY), 'the key is only ever printed as a mask command');
    assert.ok(api.requests.every((r) => !r.url.includes(KEY)));
  } finally {
    api.server.close();
  }
});

test('gate: bad input and a rejected key exit with an error, not a pass', async () => {
  const noBaseline = await runGate({ PREVIEW_URL: 'https://p.example', WAIT_SECONDS: '0' });
  assert.equal(noBaseline.status, 2);
  assert.match(noBaseline.log, /::error::Give the gate a baseline/);
  const badUrl = await runGate({ PREVIEW_URL: 'ftp://x', DESIGNLANG_KEY: KEY });
  assert.equal(badUrl.status, 2);

  const api = await fakeApi();
  try {
    const wrongKey = await runGate({
      PREVIEW_URL: `http://127.0.0.1:${api.port}/preview`, DESIGNLANG_KEY: `dlk_${'b'.repeat(43)}`, EXTRACT: 'hosted',
      API_URL: `http://127.0.0.1:${api.port}`, WAIT_SECONDS: '0',
    });
    assert.equal(wrongKey.status, 2);
    assert.match(wrongKey.log, /key was rejected/);
    assert.match(wrongKey.summary, /Could not check this preview/);
  } finally {
    api.server.close();
  }
});

test('gate with a committed baseline file needs no key for the baseline', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'base-'));
  const file = join(dir, 'tokens.json');
  writeFileSync(file, JSON.stringify(tree()));
  const api = await fakeApi();
  try {
    const r = await runGate({
      PREVIEW_URL: `http://127.0.0.1:${api.port}/preview`, DESIGNLANG_KEY: KEY, EXTRACT: 'hosted', BASELINE: file,
      API_URL: `http://127.0.0.1:${api.port}`, WAIT_SECONDS: '0', BRAND_CHECK: 'false', FAIL_ON_A11Y: 'true',
    });
    assert.match(r.summary, /`.*tokens\.json` in this repo/);
    assert.ok(!api.requests.some((q) => q.url === '/api/context/figma'), 'the file is the baseline; the project is not fetched');
    assert.match(r.outputs, /a11y-regressions=/);
  } finally {
    api.server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the workflow shown on /integrations pins the current release", async () => {
  const { ACTION_REF, gateWorkflow } = await import("../website/lib/integrations/setup.js");
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(ACTION_REF, `v${pkg.version}`, "bump ACTION_REF in website/lib/integrations/setup.js");
  assert.match(gateWorkflow(), /github-action@v\d/);
  assert.match(gateWorkflow(), /secrets\.DESIGNLANG_KEY/);
});
