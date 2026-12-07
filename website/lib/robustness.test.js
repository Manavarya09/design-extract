import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, readdir, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ROBUSTNESS_COST, ROBUSTNESS_MAX_RUNS, parseRobustnessBody, robustnessAllowed, summarizeRun, isRunId, robustnessLabel,
} from './robustness.js';
import {
  isSafeRobustnessFile, newRunId, storeRobustness, listRobustnessRuns, readRobustnessRun, readRobustnessFile,
  pruneProject, sweepRobustness, resultFiles,
} from './vault/robustness-files.js';
import { executeMatrix, historyView, delivered } from './robustness/service.js';

const PROJECT = '123e4567-e89b-42d3-a456-426614174000';

const result = (score = 80, over = {}) => ({
  version: 1, url: 'https://example.com/', capturedAt: '2026-11-03T10:00:00.000Z', ms: 40000,
  baseline: { shot: 'shots/baseline.jpg', issues: [] },
  conditions: [
    { id: 'reflow320', label: '320px reflow', status: score < 90 ? 'fail' : 'pass', score, counts: { errors: score < 90 ? 2 : 0, warns: 0 }, issues: [], shot: 'shots/reflow320.jpg' },
    { id: 'dark', label: 'Dark mode', status: 'pass', score: 100, counts: { errors: 0, warns: 0 }, issues: [], shot: 'shots/dark.jpg' },
  ],
  wcag22: { targetSize: { pass: true }, focus: { pass: false }, contrast: { pass: true } },
  cvd: { files: { protanopia: 'cvd/protanopia.png', deuteranopia: 'cvd/deuteranopia.png' }, findings: [{}, {}] },
  score: { score, grade: score >= 90 ? 'A' : 'B', ran: 2, skipped: 0, grid: [] },
  errors: [], ...over,
});

test('three credits, Pro only', () => {
  assert.equal(ROBUSTNESS_COST, 3);
  assert.equal(robustnessLabel(), 'Run the matrix (3 credits)');
  assert.equal(robustnessAllowed({ plan: 'pro' }), true);
  assert.equal(robustnessAllowed({ plan: 'team' }), true);
  assert.equal(robustnessAllowed({ plan: 'free' }), false);
  assert.equal(robustnessAllowed(null), false);
});

test('the request body keeps only known conditions and a url string', () => {
  assert.deepEqual(parseRobustnessBody({ url: ' https://a.test/x ', conditions: ['dark', 'dark', 'nope', 7, 'rtl'] }), { url: 'https://a.test/x', conditions: ['dark', 'rtl'] });
  assert.deepEqual(parseRobustnessBody(null), { url: null, conditions: [] });
  assert.deepEqual(parseRobustnessBody({ url: 5, conditions: 'dark' }), { url: null, conditions: [] });
});

test('a run summary is small and complete', () => {
  const s = summarizeRun(result(80), '20261103T100000Z-abc123');
  assert.equal(s.score, 80);
  assert.equal(s.grade, 'B');
  assert.deepEqual(s.conditions[0], { id: 'reflow320', status: 'fail', score: 80, errors: 2, warns: 0 });
  assert.deepEqual(s.wcag22, { targetSize: true, focus: false, contrast: true });
  assert.equal(s.colourOnly, 2);
  assert.equal(summarizeRun(null, 'x').score, null);
});

test('run ids sort by time and only plain files can be read back', () => {
  const a = newRunId(Date.parse('2026-11-03T10:00:00Z'), 'aaaaaa');
  const b = newRunId(Date.parse('2026-11-03T10:00:01Z'), '000000');
  assert.equal(a, '20261103T100000Z-aaaaaa');
  assert.ok(isRunId(a) && a < b);
  assert.equal(isRunId('../x'), false);
  assert.equal(isSafeRobustnessFile('shots/rtl.jpg'), true);
  assert.equal(isSafeRobustnessFile('cvd/protanopia.png'), true);
  // Every condition the engine runs must be storable (ids are camelCase).
  for (const id of ['forcedColors', 'reducedMotion', 'contrastMore', 'longText']) assert.equal(isSafeRobustnessFile(`shots/${id}.jpg`), true, id);
  for (const bad of ['../x.jpg', 'shots/../../x.jpg', '/etc/passwd', 'shots/a/b.jpg', 'shots/x.gif', 'result.json.gz', 'shots/.jpg', '', null]) {
    assert.equal(isSafeRobustnessFile(bad), false, String(bad));
  }
  assert.deepEqual(resultFiles(result()).sort(), ['cvd/deuteranopia.png', 'cvd/protanopia.png', 'shots/baseline.jpg', 'shots/dark.jpg', 'shots/reflow320.jpg']);
});

async function withData(fn) {
  const data = await mkdtemp(join(tmpdir(), 'dl-rob-data-'));
  const src = await mkdtemp(join(tmpdir(), 'dl-rob-src-'));
  const prev = process.env.DATA_DIR;
  process.env.DATA_DIR = data;
  try {
    for (const f of resultFiles(result())) {
      await mkdir(join(src, f, '..'), { recursive: true });
      await writeFile(join(src, f), 'x');
    }
    await fn({ data, src });
  } finally {
    if (prev === undefined) delete process.env.DATA_DIR; else process.env.DATA_DIR = prev;
    await rm(data, { recursive: true, force: true });
    await rm(src, { recursive: true, force: true });
  }
}

test('store, list, read back', async () => {
  await withData(async ({ src }) => {
    const now = Date.parse('2026-11-03T10:00:00Z');
    const r = await storeRobustness(PROJECT, { srcDir: src, result: result(80), now });
    assert.equal(r.stored, true);
    assert.equal(r.files, 5);
    await storeRobustness(PROJECT, { srcDir: src, result: result(95), now: now + 5000 });
    const runs = await listRobustnessRuns(PROJECT);
    assert.deepEqual(runs.map((x) => x.score), [95, 80]);
    const full = await readRobustnessRun(PROJECT, r.runId);
    assert.equal(full.result.score.score, 80);
    assert.equal(full.available['shots/dark.jpg'], true);
    assert.equal((await readRobustnessFile(PROJECT, r.runId, 'cvd/protanopia.png')).type, 'image/png');
    assert.equal((await readRobustnessFile(PROJECT, r.runId, 'shots/baseline.jpg')).type, 'image/jpeg');
    assert.equal(await readRobustnessFile(PROJECT, r.runId, '../summary.json'), null);
    assert.equal(await readRobustnessFile(PROJECT, 'bogus', 'shots/dark.jpg'), null);
    assert.equal(await readRobustnessRun(PROJECT, '20200101T000000Z-ffffff'), null);
  });
});

test('a project keeps its last runs and drops the old ones', async () => {
  await withData(async ({ src, data }) => {
    const t0 = Date.parse('2026-11-03T10:00:00Z');
    for (let i = 0; i < ROBUSTNESS_MAX_RUNS + 3; i++) {
      await storeRobustness(PROJECT, { srcDir: src, result: result(70), now: t0 + i * 1000, runId: newRunId(t0 + i * 1000, 'abcdef') });
    }
    assert.equal((await listRobustnessRuns(PROJECT)).length, ROBUSTNESS_MAX_RUNS);

    // Past 90 days they go, by the result file's age.
    const far = Date.now() + 91 * 24 * 3600 * 1000;
    assert.equal(await pruneProject(PROJECT, { now: far }), ROBUSTNESS_MAX_RUNS);
    assert.deepEqual(await listRobustnessRuns(PROJECT), []);

    await storeRobustness(PROJECT, { srcDir: src, result: result(70), now: t0 });
    assert.deepEqual(await sweepRobustness(data, { now: far }), { runs: 1 });
    assert.deepEqual(await sweepRobustness(null), { runs: 0 });
    void utimes; void readdir;
  });
});

test('without DATA_DIR nothing is stored', async () => {
  const prev = process.env.DATA_DIR;
  delete process.env.DATA_DIR;
  try {
    assert.equal((await storeRobustness(PROJECT, { srcDir: '/nowhere', result: result() })).stored, false);
    assert.deepEqual(await listRobustnessRuns(PROJECT), []);
  } finally { if (prev !== undefined) process.env.DATA_DIR = prev; }
});

// ---- the run flow against fakes ----

function fakes(over = {}) {
  const calls = [];
  const deps = {
    claim: async (units, url) => { calls.push(['claim', units, url]); return { user: {}, billed: 'paid', runId: 7, used: 3, limit: 200 }; },
    release: async () => { calls.push(['release']); },
    laneFor: () => 1,
    acquire: async (key, opts) => { calls.push(['acquire', key, opts.lane]); return { release: () => calls.push(['slot-release']) }; },
    busy: () => Response.json({ error: 'busy' }, { status: 429 }),
    mkTmp: async () => '/tmp/x',
    rmTmp: async (d) => { calls.push(['rm', d]); },
    engineOptions: async () => ({ requestGuard: () => true }),
    run: async (url, opts) => { calls.push(['run', url, opts.tier, opts.limits.totalMs, typeof opts.requestGuard]); return result(80); },
    listRuns: async () => [],
    store: async () => ({ stored: true, runId: '20261103T100000Z-abc123' }),
    ...over,
  };
  return { deps, calls };
}
const project = { id: PROJECT };

test('a run claims 3 credits, runs guarded with a time cap, stores, and keeps the credits', async () => {
  const { deps, calls } = fakes();
  const out = await executeMatrix({ project, url: 'https://example.com/', userId: 'u1', conditions: ['dark'], deps });
  assert.equal(out.status, 201);
  assert.equal(out.body.run.score, 80);
  assert.equal(out.body.signal.first, true);
  assert.equal(out.body.used, 3);
  assert.deepEqual(calls[0], ['claim', 3, 'https://example.com/']);
  assert.deepEqual(calls[1], ['acquire', 'u1', 1]);
  assert.deepEqual(calls[2], ['run', 'https://example.com/', 'pro', 85000, 'function']);
  assert.ok(!calls.some((c) => c[0] === 'release'));
  assert.deepEqual(calls.slice(-2), [['slot-release'], ['rm', '/tmp/x']]);
});

test('the signal compares with the previous run', async () => {
  const before = summarizeRun(result(95), 'a');
  const { deps } = fakes({ listRuns: async () => [before] });
  const out = await executeMatrix({ project, url: 'https://example.com/', userId: 'u1', deps });
  assert.equal(out.body.signal.level, 'major');
  assert.equal(out.body.signal.scoreDelta, -15);
  assert.deepEqual(out.body.signal.regressed, ['reflow320']);
});

test('credits come back when the slot is refused, nothing was measured, the run throws or times out, or storing fails', async () => {
  const cases = {
    busy: { acquire: async () => ({ busy: 'full', queue: {} }) },
    empty: { run: async () => ({ baseline: null, conditions: [], score: null, errors: [{ part: 'baseline' }] }) },
    throws: { run: async () => { throw new Error('boom'); } },
    slow: { run: () => new Promise(() => {}), runMs: 20 },
    store: { store: async () => { throw new Error('disk'); } },
  };
  for (const [name, over] of Object.entries(cases)) {
    const { deps, calls } = fakes(over);
    const out = await executeMatrix({ project, url: 'https://example.com/', userId: 'u1', deps });
    assert.ok(out instanceof Response, name);
    assert.ok(out.status >= 429, `${name}: ${out.status}`);
    assert.equal(calls.filter((c) => c[0] === 'release').length, 1, `${name} released the claim once`);
    if (name !== 'busy') assert.deepEqual(calls.slice(-2), [['slot-release'], ['rm', '/tmp/x']], name);
  }
});

test('a refused claim (not signed in, out of credits) is passed straight back and nothing runs', async () => {
  const refusal = Response.json({ code: 'quota' }, { status: 402 });
  const { deps, calls } = fakes({ claim: async () => refusal });
  const out = await executeMatrix({ project, url: 'https://example.com/', userId: 'u1', deps });
  assert.equal(out, refusal);
  assert.deepEqual(calls, []);
});

test('history view: newest first, signal of the latest against the one before', () => {
  assert.deepEqual(historyView([]), { runs: [], signal: null });
  const runs = [summarizeRun(result(70), 'b'), summarizeRun(result(95), 'a')];
  const v = historyView(runs);
  assert.equal(v.runs.length, 2);
  assert.equal(v.signal.level, 'major');
  assert.equal(delivered(result()), true);
  assert.equal(delivered({ score: { score: null } }), false);
});
