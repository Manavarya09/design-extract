import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runIntelJob } from './intel.mjs';
import { runIntelBriefs } from './intel-brief.mjs';
import { tickIntel } from './intel-loop.mjs';
import { parseHtml } from '../lib/intel/tree.js';
import { extractPage } from '../lib/intel/extract.js';
import { weekFixture } from '../lib/intel/fixtures/week.js';

const HOME = readFileSync(new URL('../lib/intel/fixtures/home-saas.html', import.meta.url), 'utf8');
const PRICING = readFileSync(new URL('../lib/intel/fixtures/pricing-linear-style.html', import.meta.url), 'utf8');
const ORIGIN = 'https://plane.test';
const T0 = Date.parse('2026-11-05T09:00:00Z');
const MIN = 60_000;

const captureOf = (home, pricing) => ({
  v: 1, origin: ORIGIN, design: null, sitemap: null,
  pages: {
    home: extractPage(parseHtml(home), { url: `${ORIGIN}/`, kind: 'home' }),
    pricing: extractPage(parseHtml(pricing), { url: `${ORIGIN}/pricing`, kind: 'pricing' }),
  },
});

function world({ pages = [[HOME, PRICING]] } = {}) {
  const w = { clock: T0, captures: new Map(), changes: [], alerts: [], updates: [], crops: [], logs: [], calls: [], n: 0, pages };
  w.comp = { id: 'comp-1', watchlist_id: 'wl-1', workspace_id: 'ws-1', url: ORIGIN, host: 'plane.test', name: 'Plane', role: 'competitor', status: 'active', consecutive_failures: 0, pages: [], history: [] };
  w.deps = {
    now: () => w.clock,
    log: (...a) => w.logs.push(a.join(' ')),
    assertPublicUrl: async () => ({ ok: true }),
    fetchRobots: async () => null,
    async capture(opts) {
      w.calls.push(opts);
      const [home, pricing] = w.pages[Math.min(w.n++, w.pages.length - 1)];
      return { capture: captureOf(home, pricing), shots: { home: Buffer.from('jpg'), pricing: Buffer.from('jpg') }, pages: [{ kind: 'home', url: `${ORIGIN}/` }, { kind: 'pricing', url: `${ORIGIN}/pricing` }], sitemapPaths: ['/', '/pricing'], errors: [] };
    },
    async saveCapture({ data }) { const id = `cap-${w.captures.size + 1}`; w.captures.set(id, { id, data }); return id; },
    writeShots: async () => {},
    loadCapture: async (id) => w.captures.get(id) || null,
    loadShot: async () => null,
    planFor: async () => 'pro',
    async insertChange(row) { w.changes.push(row); return `chg-${w.changes.length}`; },
    writeCrops: async (id, c) => { w.crops.push(id); },
    instantEnabled: async () => true,
    instantSentToday: async () => w.alerts.length,
    async sendInstant(a) { w.alerts.push(a); },
    markAlerted: async () => {},
    async updateCompetitor(id, patch) { w.updates.push(patch); Object.assign(w.comp, patch); },
  };
  w.run = () => runIntelJob({ ...w.comp }, w.deps);
  w.after = (ms) => { w.clock += ms; };
  return w;
}

const pricier = PRICING.replace('<span>16</span>', '<span>18</span>');

test('first check stores a baseline and schedules tomorrow', async () => {
  const w = world();
  assert.equal(await w.run(), 'baseline');
  assert.equal(w.comp.baseline_capture, 'cap-1');
  assert.equal(w.comp.pages_at, new Date(T0).toISOString());
  const next = Date.parse(w.comp.next_run_at) - T0;
  assert.ok(next >= 24 * 60 * MIN && next < 26 * 60 * MIN);
  const { allowPages, ...call } = w.calls[0];
  assert.equal(typeof allowPages, 'function');
  assert.deepEqual(call, { origin: ORIGIN, pages: null, only: null, design: true, sitemap: true, prevSitemap: null });
});

test('a price change is held, re-checked twice on the pricing page only, then confirmed and alerted', async () => {
  const w = world({ pages: [[HOME, PRICING], [HOME, pricier]] });
  await w.run();
  w.after(24 * 60 * MIN);
  assert.equal(await w.run(), 'pending:1');
  assert.equal(Date.parse(w.comp.next_run_at) - w.clock, 30 * MIN);
  assert.equal(w.changes.length, 0);
  w.after(30 * MIN);
  assert.equal(await w.run(), 'pending:1');
  assert.deepEqual(w.calls[2].only, ['home', 'pricing']);
  assert.equal(w.calls[2].design, false, 'a confirm run skips the design extraction');
  assert.equal(w.calls[2].sitemap, false);
  assert.equal(Date.parse(w.comp.next_run_at) - w.clock, 120 * MIN);
  w.after(120 * MIN);
  assert.equal(await w.run(), 'confirmed:1:alerted:1');
  assert.equal(w.changes[0].kind, 'price_changed');
  assert.equal(w.changes[0].confirmations, 2);
  assert.equal(w.changes[0].before_capture, 'cap-1');
  assert.equal(w.alerts[0].what, 'Plane raised Business from $16 per seat /mo to $18 per seat /mo.');
  assert.equal(w.comp.pending, null);
  assert.equal(w.comp.baseline_capture, 'cap-4', 'the baseline moves once nothing is pending');
});

test('an A/B variant seen once is dropped and never stored', async () => {
  const ab = HOME.replace('Plan and build products with your whole team', 'Issue tracking your engineers will actually love');
  const w = world({ pages: [[HOME, PRICING], [ab, PRICING], [HOME, PRICING]] });
  await w.run();
  w.after(24 * 60 * MIN);
  assert.equal(await w.run(), 'pending:1');
  w.after(30 * MIN);
  assert.equal(await w.run(), 'quiet');
  assert.equal(w.changes.length, 0);
  assert.ok(w.logs.some((l) => /home.headline:not_seen_again/.test(l)));
});

test('your own site is tracked but never sends an instant alert', async () => {
  const w = world({ pages: [[HOME, PRICING], [HOME, pricier]] });
  w.comp.role = 'own';
  await w.run();
  for (const ms of [24 * 60 * MIN, 30 * MIN, 120 * MIN]) { w.after(ms); await w.run(); }
  assert.equal(w.changes.length, 1);
  assert.equal(w.alerts.length, 0);
  assert.ok(w.changes[0].importance < 92);
});

test('failures back off and mark the competitor failing after three; a blocked address stops', async () => {
  const w = world();
  w.deps.capture = async () => { throw new Error('home page: HTTP 503'); };
  for (let i = 0; i < 3; i++) assert.equal(await w.run(), 'failed');
  assert.equal(w.comp.status, 'failing');
  assert.equal(Date.parse(w.comp.next_run_at) - w.clock, 24 * 60 * MIN);
  const b = world();
  b.deps.assertPublicUrl = async () => ({ ok: false, reason: 'private address' });
  await b.run();
  assert.equal(b.comp.status, 'blocked');
});

test('SSRF: stored and discovered pages off the site or on a private address are never captured or saved', async () => {
  const w = world();
  w.deps.assertPublicUrl = async (u) => (/127\.0\.0\.1|10\.0\.0\./.test(u) ? { ok: false, reason: 'private' } : { ok: true, url: u });
  w.comp.pages = [{ kind: 'home', url: `${ORIGIN}/` }, { kind: 'pricing', url: 'http://127.0.0.1/pricing' }, { kind: 'blog', url: 'https://evil.test/blog' }];
  w.comp.pages_at = new Date(T0).toISOString();
  const capture = w.deps.capture;
  w.deps.capture = async (opts) => {
    const r = await capture(opts);
    r.pages = [...r.pages, { kind: 'docs', url: 'http://10.0.0.7/docs' }, { kind: 'careers', url: 'https://jobs.evil.test/careers' }];
    return r;
  };
  await w.run();
  assert.deepEqual(w.calls[0].pages, [{ kind: 'home', url: `${ORIGIN}/` }], 'only the safe stored page is passed to the browser');
  const kept = await w.calls[0].allowPages([{ kind: 'pricing', url: 'https://www.plane.test/pricing' }, { kind: 'x', url: 'http://127.0.0.1/' }]);
  assert.deepEqual(kept, [{ kind: 'pricing', url: 'https://www.plane.test/pricing' }]);
  assert.ok(!JSON.stringify(w.comp.pages || []).match(/127\.0\.0\.1|10\.0\.0\.7|evil\.test/), 'nothing unsafe is saved');
  assert.ok(w.logs.some((l) => l.includes('intel pages blocked')));
});

// ---- the weekly scheduling job ------------------------------------------------

function briefWorld() {
  const fx = weekFixture();
  const w = { saved: [], emails: [], slack: [], weeks: {}, sent: [], logs: [], aiCalls: 0 };
  const wl = { id: 'wl-1', name: 'Dev tools', user_id: 'u1', brief_email: true, brief_slack: true };
  w.deps = {
    siteUrl: 'https://designlang.app',
    log: (...a) => w.logs.push(a.join(' ')),
    emailsSentToday: async () => 0,
    countEmail: async () => {},
    intelDueBriefs: async (week) => (w.weeks[wl.id] === week ? [] : [wl]),
    briefData: async () => ({ competitors: fx.competitors, branding: null }),
    async saveBrief(b) { w.saved.push(b); return true; },
    userEmail: async () => 'founder@plane.test',
    async sendEmail(m) { w.emails.push(m); return { logged: true }; },
    async notifySlack(u, kind, msg) { w.slack.push([u, kind, msg]); return { ok: true }; },
    async markBriefSent(id, s) { w.sent.push([id, s]); },
    async markBriefWeek(id, week) { w.weeks[id] = week; },
    ai: { async structured() { w.aiCalls++; return { data: { items: [{ id: 'c1', what: 'Linear raised Business from $14 to $16 per seat.', why: 'Seat prices anchor every comparison.' }] }, usage: { input_tokens: 1400, output_tokens: 260 }, costUsd: 0.00027, model: 'gpt-6-luna' }; } },
  };
  return w;
}

test('weekly job: nothing before Monday 07:00 UTC', async () => {
  const w = briefWorld();
  assert.equal(await runIntelBriefs(w.deps, { now: new Date('2026-11-09T06:30:00Z') }), null);
  assert.equal(w.saved.length, 0);
});

test('weekly job: Monday builds, stores, emails and posts each due brief, once per week, and records the AI cost', async () => {
  const w = briefWorld();
  const mon = new Date('2026-11-09T07:05:00Z');
  const r = await runIntelBriefs(w.deps, { now: mon });
  assert.deepEqual(r, { briefs: 1, emails: 1, slack: 1, failed: 0, costUsd: 0.00027 });
  assert.equal(w.aiCalls, 1);
  const b = w.saved[0];
  assert.equal(b.week, '2026-W46');
  assert.equal(b.brief.cost.model, 'gpt-6-luna');
  assert.equal(b.brief.lead[0].source.what, 'ai');
  assert.match(b.url, /^https:\/\/designlang\.app\/brief\/[A-Za-z0-9_-]{22}$/);
  assert.equal(w.emails[0].to, 'founder@plane.test');
  assert.match(w.emails[0].subject, /^Linear: raised Business/);
  assert.equal(w.slack[0][1], 'weekly');
  assert.deepEqual(w.sent[0][1], { emailed: true, slacked: true, at: mon });
  // Later the same week: already done.
  assert.deepEqual(await runIntelBriefs(w.deps, { now: new Date('2026-11-10T09:00:00Z') }), { briefs: 0, emails: 0, slack: 0, failed: 0, costUsd: 0 });
  // Next Monday: due again.
  assert.equal((await runIntelBriefs(w.deps, { now: new Date('2026-11-16T07:00:00Z') })).briefs, 1);
});

test('weekly job: out of email budget still stores the brief and posts to Slack', async () => {
  const w = briefWorld();
  w.deps.emailsSentToday = async () => 1000;
  const r = await runIntelBriefs(w.deps, { now: new Date('2026-11-09T08:00:00Z') });
  assert.equal(r.briefs, 1);
  assert.equal(r.emails, 0);
  assert.equal(r.slack, 1);
});

test('weekly job: without an AI provider the template lead goes out at zero cost', async () => {
  const w = briefWorld();
  delete w.deps.ai;
  const r = await runIntelBriefs(w.deps, { now: new Date('2026-11-09T08:00:00Z') });
  assert.equal(r.costUsd, 0);
  assert.ok(w.saved[0].brief.lead.every((l) => l.source.what === 'template'));
});

test('tickIntel shares the browser slots and runs one intel check at a time', async () => {
  let release;
  const state = { running: new Set() };
  const deps = { ...world().deps, claimIntel: async () => [{ ...world().comp }], capture: () => new Promise((r) => { release = r; }) };
  assert.ok(await tickIntel({ state, concurrency: 2, deps, exit: () => {} }));
  assert.equal(await tickIntel({ state, concurrency: 2, deps, exit: () => {} }), null, 'one intel check at a time');
  const full = { running: new Set([Promise.resolve(), Promise.resolve()]) };
  assert.equal(await tickIntel({ state: full, concurrency: 2, deps, exit: () => {} }), null, 'no free slot');
  while (!release) await new Promise((r) => setImmediate(r));
  release({ capture: captureOf(HOME, PRICING), shots: {}, pages: [], sitemapPaths: null, errors: [] });
  await Promise.all([...state.running]);
  assert.equal(state.running.size, 0);
});
