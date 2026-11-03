// The Time Machine job flow against fakes: no archive, no browser, no database.

import test from 'node:test';
import assert from 'node:assert/strict';
import { runTimemachineJob } from './timemachine.mjs';
import { tickTimemachine } from './timemachine-loop.mjs';
import { politeGuard } from './timemachine-deps.mjs';

const pick = (ts) => ({ ts, date: `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`, original: 'https://s.com/' });
const PICKS = ['20150101000000', '20160101000000', '20170101000000', '20180101000000'].map(pick);

function snapshotFor(font) {
  return {
    v: 1, url: 'https://s.com/', engine: 'designlang@test',
    roles: { primary: '#6772e5', background: '#ffffff', text: '#32325d', fontHeading: font, fontBody: font },
    colors: [{ hex: '#ffffff', share: 0.5 }, { hex: '#6772e5', share: 0.1 }, { hex: '#32325d', share: 0.1 }],
    fonts: [{ family: font, share: 1 }], sizes: [16], spacing: { base: 8, scale: [8, 16] }, radii: [4], shadows: [],
    motion: { durations: [], easings: [] }, components: {}, componentStyles: {}, scores: {}, tokens: {},
  };
}

function fakes(over = {}) {
  const calls = { refund: [], pinned: [], saved: [], completed: null, progress: 0, replaced: 0 };
  const deps = {
    log: () => {},
    sleep: async () => {},
    assertPublicUrl: async () => ({ ok: true }),
    preflight: async (url) => ({ status: 200, finalUrl: url, head: '<html></html>' }),
    extract: async (url) => ({ design: { font: url.includes('2017') || url.includes('2018') ? 'Sohne' : 'Camphor' }, shot: Buffer.from('x') }),
    toSnapshot: (design) => snapshotFor(design.font),
    logoFingerprint: async () => '0123456789abcdef',
    saveSnapshot: async ({ pick: p, label }) => { calls.saved.push({ ts: p.ts, label }); return `snap-${p.ts}`; },
    writeImages: async () => true,
    loadSnapshot: async () => snapshotFor('Camphor'),
    progress: async () => { calls.progress++; },
    refund: async (run, n) => { calls.refund.push([run, n]); },
    pinSnapshots: async (ids) => { calls.pinned.push(...ids); },
    replaceOlder: async () => { calls.replaced++; },
    complete: async (job, patch) => { calls.completed = patch; },
    ...over,
  };
  return { deps, calls };
}

const job = (over = {}) => ({ id: 'job', user_id: 'u', project_id: 'p', run_id: 7, credits: 4, picks: PICKS, timeline: [], ...over });

test('a job reads every capture, saves snapshots, finds the rebrand and refunds nothing', async () => {
  const { deps, calls } = fakes();
  assert.equal(await runTimemachineJob(job(), deps), 'done');
  assert.equal(calls.saved.length, 4);
  assert.match(calls.saved[0].label, /^Wayback, Jan 2015$/);
  assert.equal(calls.progress, 4);
  assert.equal(calls.completed.status, 'done');
  assert.equal(calls.completed.done_count, 4);
  assert.equal(calls.completed.rebrands.length, 1);
  assert.equal(calls.completed.rebrands[0].ts, '20170101000000');
  assert.deepEqual(calls.refund, []);
  assert.equal(calls.pinned.length, 4);
  assert.equal(calls.replaced, 1);
});

test('captures the archive cannot give are refunded one credit each', async () => {
  const { deps, calls } = fakes({
    preflight: async (url) => (url.includes('2016') ? { status: 404, finalUrl: url, head: '' } : { status: 200, finalUrl: url, head: '' }),
  });
  assert.equal(await runTimemachineJob(job(), deps), 'done');
  assert.equal(calls.completed.done_count, 3);
  assert.equal(calls.completed.failed_count, 1);
  assert.deepEqual(calls.refund, [[7, 1]]);
  assert.equal(calls.completed.timeline[1].status, 'failed');
});

test('a dropped connection is retried once; other errors are not', async () => {
  const seen = {};
  const { deps, calls } = fakes({
    extract: async (url) => {
      seen[url] = (seen[url] || 0) + 1;
      if (url.includes('2016') && seen[url] === 1) throw new Error('page.goto: net::ERR_CONNECTION_REFUSED at ' + url);
      if (url.includes('2015')) throw new Error('boom');
      return { design: { font: 'Camphor' }, shot: Buffer.from('x') };
    },
  });
  assert.equal(await runTimemachineJob(job(), deps), 'done');
  const urls = Object.keys(seen);
  assert.equal(seen[urls.find((u) => u.includes('2016'))], 2);
  assert.equal(seen[urls.find((u) => u.includes('2015'))], 1);
  assert.equal(calls.completed.done_count, 3);
});

test('fewer than two good captures fails the job and returns every credit', async () => {
  const { deps, calls } = fakes({ extract: async () => { throw new Error('boom'); } });
  assert.equal(await runTimemachineJob(job(), deps), 'failed');
  assert.equal(calls.completed.status, 'failed');
  assert.deepEqual(calls.refund, [[7, 4]]);
  assert.equal(calls.replaced, 0);                       // the old history is kept
});

test('three throttled captures in a row stop the job early', async () => {
  const picks = ['20140101000000', ...PICKS.map((p) => p.ts), '20190101000000'].map(pick);
  let calls429 = 0;
  const { deps, calls } = fakes({
    preflight: async (url) => {
      if (url.includes('2016') || url.includes('2017') || url.includes('2018')) { calls429++; return { status: 429, finalUrl: url, head: '' }; }
      return { status: 200, finalUrl: url, head: '' };
    },
  });
  await runTimemachineJob(job({ credits: 6, picks }), deps);
  assert.equal(calls429, 3);
  assert.equal(calls.completed.timeline.length, 6);       // the rest are marked skipped, not read
  assert.match(calls.completed.timeline[5].error, /rate limiting/);
  assert.equal(calls.completed.status, 'done');           // two read before the throttle
  assert.deepEqual(calls.refund, [[7, 4]]);
});

test('a job resumes from the captures it already has', async () => {
  const { deps, calls } = fakes();
  await runTimemachineJob(job(), deps);
  const first = calls.completed;
  const { deps: d2, calls: c2 } = fakes();
  const partial = first.timeline.slice(0, 2);
  assert.equal(await runTimemachineJob(job({ timeline: partial }), d2), 'done');
  assert.deepEqual(c2.saved.map((s) => s.ts), ['20170101000000', '20180101000000']);
  assert.equal(c2.completed.done_count, 4);
});

test('a non-public replay address is refused before anything is fetched', async () => {
  let fetched = 0;
  const { deps, calls } = fakes({ assertPublicUrl: async () => ({ ok: false }), preflight: async () => { fetched++; } });
  await runTimemachineJob(job(), deps);
  assert.equal(fetched, 0);
  assert.equal(calls.completed.status, 'failed');
});

test('the loop starts one job when a slot is free and none when it is full', async () => {
  const state = { running: new Set() };
  const { deps } = fakes();
  const claimed = [];
  const d = { ...deps, claim: async () => { const j = job(); claimed.push(j); return j; } };
  assert.equal(await tickTimemachine({ state, concurrency: 1, deps: { ...d, claim: async () => null } }), null);
  const started = await tickTimemachine({ state, concurrency: 1, deps: d });
  assert.ok(started);
  assert.equal(state.running.size, 1);
  assert.equal(await tickTimemachine({ state, concurrency: 1, deps: d }), null);   // slot taken
  await Promise.all(state.running);
  assert.equal(state.running.size, 0);
  assert.equal(claimed.length, 1);
});

test('the request guard blocks media and paces archive.org requests only', async () => {
  let taken = 0;
  const limiter = { take: async () => { taken++; } };
  const guard = politeGuard(async () => true, limiter);
  assert.equal(await guard('https://web.archive.org/web/2019if_/https://s.com/a.css'), true);
  assert.equal(await guard('https://s.com/a.js'), true);
  assert.equal(await guard('https://web.archive.org/web/2019im_/https://s.com/hero.mp4'), false);
  assert.equal(taken, 1);
  assert.equal(await politeGuard(async () => false, limiter)('https://web.archive.org/x'), false);
});

test('images past the first few are dropped; stylesheets and scripts never are', async () => {
  const limiter = { take: async () => {} };
  const guard = politeGuard(async () => true, limiter, { maxImages: 3 });
  const img = (i) => guard(`https://web.archive.org/web/2020im_/https://stripe.com/img/${i}.png`, { resourceType: 'image' });
  assert.deepEqual(await Promise.all([1, 2, 3, 4, 5].map(img)), [true, true, true, false, false]);
  for (const resourceType of ['stylesheet', 'script', 'font', 'document']) {
    assert.equal(await guard('https://web.archive.org/web/2020if_/https://stripe.com/x', { resourceType }), true, resourceType);
  }
  assert.equal(await guard('https://web.archive.org/web/2020im_/https://stripe.com/v', { resourceType: 'media' }), false);
});
