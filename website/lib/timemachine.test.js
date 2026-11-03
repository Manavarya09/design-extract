// Design Time Machine: CDX parsing and sampling, the Wayback toolbar strip,
// politeness (limiter, backoff), rebrand detection and the timeline. All on
// fixtures; nothing here touches the network.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildCdxUrl, normalizeTarget, parseCdx, parseTimestamp, sampleCaptures, cleanOriginal,
} from './timemachine/cdx.js';
import {
  replayUrl, stripWaybackHtml, servedTimestamp, archiveErrorReason, backoffMs, createLimiter, politeFetch, WAYBACK_IGNORE,
} from './timemachine/wayback.js';
import { detectRebrand, captureQuality, hamming } from './timemachine/rebrand.js';
import { compactView, paletteStrip, finalizeTimeline, summarize, captureEntry, failedEntry, publicJob } from './timemachine/timeline.js';
import { parsePlanBody, planHistory, mapStartError } from './timemachine/api.js';
import { timeRail, yearMarkers, paletteFlow, typeLanes, pickCapture, prettyFont, changeBars, eta } from './timemachine/view.js';

const fixture = (name) => readFileSync(new URL(`./timemachine/fixtures/${name}`, import.meta.url), 'utf8');
const STRIPE = fixture('cdx-stripe.json');

// ---- CDX ------------------------------------------------------------------

test('normalizeTarget accepts hosts and urls, refuses the rest', () => {
  assert.deepEqual(normalizeTarget('Stripe.com'), { host: 'stripe.com', path: '/', url: 'https://stripe.com/' });
  assert.equal(normalizeTarget('http://www.airbnb.com:80/rooms?x=1#top').url, 'https://www.airbnb.com/rooms?x=1');
  assert.equal(normalizeTarget('ftp://stripe.com'), null);
  assert.equal(normalizeTarget('localhost'), null);
  assert.equal(normalizeTarget(''), null);
  assert.equal(normalizeTarget('not a url at all'), null);
});

test('buildCdxUrl asks for status 200 HTML, one per month, JSON', () => {
  const u = new URL(buildCdxUrl('https://www.stripe.com/', { from: 2012, to: 2020 }));
  assert.equal(u.origin + u.pathname, 'https://web.archive.org/cdx/search/cdx');
  assert.equal(u.searchParams.get('url'), 'stripe.com/');
  assert.equal(u.searchParams.get('output'), 'json');
  assert.equal(u.searchParams.get('collapse'), 'timestamp:6');
  assert.deepEqual(u.searchParams.getAll('filter'), ['statuscode:200', 'mimetype:text/html']);
  assert.equal(u.searchParams.get('from'), '2012');
  assert.equal(u.searchParams.get('to'), '2020');
  assert.throws(() => buildCdxUrl('nonsense'), /web address/);
});

test('parseTimestamp reads 14 digits and rejects impossible dates', () => {
  assert.equal(parseTimestamp('20190601013118').toISOString(), '2019-06-01T01:31:18.000Z');
  assert.equal(parseTimestamp('20191341000000'), null);
  assert.equal(parseTimestamp('2019'), null);
});

test('cleanOriginal drops the default port the CDX records', () => {
  assert.equal(cleanOriginal('http://www.stripe.com:80/'), 'http://www.stripe.com/');
  assert.equal(cleanOriginal('https://stripe.com:443/x'), 'https://stripe.com/x');
  assert.equal(cleanOriginal('http://x.com:8080/'), 'http://x.com:8080/');
});

test('parseCdx reads the real stripe.com answer', () => {
  const caps = parseCdx(STRIPE);
  assert.equal(caps.length, JSON.parse(STRIPE).length - 1);
  assert.equal(caps[0].ts, '19961218234205');
  assert.equal(caps[0].original, 'http://www.stripe.com/');
  assert.equal(caps[0].date, '1996-12-18');
  assert.deepEqual(caps.map((c) => c.at), [...caps.map((c) => c.at)].sort((a, b) => a - b));
  assert.ok(caps.every((c) => !/:80\//.test(c.original)));
});

test('parseCdx copes with empty and broken answers', () => {
  assert.deepEqual(parseCdx(''), []);
  assert.deepEqual(parseCdx('[]'), []);
  assert.deepEqual(parseCdx('not json'), []);
  assert.deepEqual(parseCdx([['timestamp']]), []);
  assert.deepEqual(parseCdx([['foo', 'bar'], ['1', '2']]), []);
});

test('parseCdx keeps only status 200 HTML and drops duplicates', () => {
  const rows = [
    ['timestamp', 'original', 'statuscode', 'mimetype', 'digest'],
    ['20150101000000', 'http://a.com/', '200', 'text/html', 'A'],
    ['20150101000000', 'http://a.com/', '200', 'text/html', 'A'],
    ['20150201000000', 'http://a.com/', '301', 'text/html', 'B'],
    ['20150301000000', 'http://a.com/', '200', 'image/png', 'C'],
    ['20150401000000', 'http://a.com/', '200', 'text/html', 'D'],
    ['garbage', 'http://a.com/', '200', 'text/html', 'E'],
  ];
  assert.deepEqual(parseCdx(rows).map((c) => c.ts), ['20150101000000', '20150401000000']);
});

// A site with `perQuarter` captures in each quarter of [y0, y1].
function dense(y0, y1, perQuarter = 3) {
  const rows = [['timestamp', 'original', 'statuscode', 'mimetype', 'digest']];
  let n = 0;
  for (let y = y0; y <= y1; y++) {
    for (let q = 0; q < 4; q++) {
      for (let i = 0; i < perQuarter; i++) {
        const month = String(q * 3 + 1 + i).padStart(2, '0');
        rows.push([`${y}${month}1512${String(n % 60).padStart(2, '0')}00`, 'https://s.com/', '200', 'text/html', `D${n++}`]);
      }
    }
  }
  return parseCdx(rows);
}

test('sampleCaptures takes one per quarter when they fit', () => {
  const caps = dense(2018, 2020);                       // 12 quarters
  const { picks, cadence } = sampleCaptures(caps, { max: 12 });
  assert.equal(cadence, 'quarter');
  assert.equal(picks.length, 12);
  assert.equal(new Set(picks.map((p) => p.year * 4 + p.quarter)).size, 12);
});

test('sampleCaptures falls back to half-years, then years, when quarters are too many', () => {
  assert.equal(sampleCaptures(dense(2015, 2020), { max: 12 }).cadence, 'half');   // 24 quarters, 12 halves
  const years = sampleCaptures(dense(2010, 2020), { max: 12 });                   // 44 quarters, 22 halves, 11 years
  assert.equal(years.cadence, 'year');
  assert.equal(years.picks.length, 11);
});

test('sampleCaptures thins evenly to max and keeps the first and last', () => {
  const caps = dense(1998, 2026, 1);                                              // 29 years
  const { picks } = sampleCaptures(caps, { max: 8 });
  assert.equal(picks.length, 8);
  assert.equal(picks[0].year, 1998);
  assert.equal(picks[picks.length - 1].year, 2026);
  const gaps = picks.slice(1).map((p, i) => p.year - picks[i].year);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) <= 2, `even spacing, got ${gaps}`);
});

test('sampleCaptures honours a forced cadence, a year range and the limits', () => {
  const caps = dense(2012, 2020);
  assert.equal(sampleCaptures(caps, { max: 20, cadence: 'year' }).picks.length, 9);
  const ranged = sampleCaptures(caps, { max: 20, cadence: 'year', from: 2015, to: 2017 });
  assert.deepEqual(ranged.picks.map((p) => p.year), [2015, 2016, 2017]);
  assert.equal(sampleCaptures(caps, { max: 500 }).picks.length <= 20, true);
  assert.deepEqual(sampleCaptures(caps.slice(0, 1)).picks, []);
  assert.deepEqual(sampleCaptures([]).picks, []);
});

test('sampleCaptures picks the capture nearest the middle of its bucket, and avoids repeating a page', () => {
  const rows = [['timestamp', 'original', 'statuscode', 'mimetype', 'digest'],
    ['20190102000000', 'https://a.com/', '200', 'text/html', 'SAME'],
    ['20190215000000', 'https://a.com/', '200', 'text/html', 'SAME'],
    ['20190328000000', 'https://a.com/', '200', 'text/html', 'NEW'],
    ['20190402000000', 'https://a.com/', '200', 'text/html', 'SAME'],
    ['20190515000000', 'https://a.com/', '200', 'text/html', 'SAME'],
    ['20190628000000', 'https://a.com/', '200', 'text/html', 'OTHER']];
  const { picks } = sampleCaptures(parseCdx(rows), { max: 12, cadence: 'quarter' });
  assert.equal(picks[0].ts, '20190215000000');          // middle of Q1
  assert.equal(picks[1].digest, 'OTHER');               // Q2 skips the page Q1 already used
});

test('sampleCaptures on the real stripe.com history stays within the cap and is ordered', () => {
  const { picks, cadence } = sampleCaptures(parseCdx(STRIPE), { max: 12, from: 2011 });
  assert.ok(picks.length >= 2 && picks.length <= 12);
  assert.ok(['quarter', 'half', 'year'].includes(cadence));
  assert.deepEqual(picks.map((p) => p.at), [...picks.map((p) => p.at)].sort((a, b) => a - b));
  assert.ok(picks.every((p) => p.year >= 2011));
});

// ---- the plan ---------------------------------------------------------------

test('parsePlanBody validates what the user asks for', () => {
  assert.equal(parsePlanBody(null).ok, false);
  assert.equal(parsePlanBody({ url: 'nope' }).code, 'bad_url');
  assert.equal(parsePlanBody({ url: 'stripe.com', max: 1 }).ok, false);
  assert.equal(parsePlanBody({ url: 'stripe.com', max: 21 }).ok, false);
  assert.equal(parsePlanBody({ url: 'stripe.com', cadence: 'weekly' }).ok, false);
  assert.equal(parsePlanBody({ url: 'stripe.com', from: 2020, to: 2010 }).ok, false);
  assert.equal(parsePlanBody({ url: 'stripe.com', timestamps: ['x'] }).ok, false);
  const ok = parsePlanBody({ url: 'stripe.com', max: 6, from: 2012 });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.max, 6);
  assert.equal(ok.value.target.host, 'stripe.com');
});

test('planHistory costs one credit per capture and honours a trimmed list', async () => {
  const listCaptures = async () => dense(2018, 2020);
  const value = parsePlanBody({ url: 'https://s.com/', max: 12 }).value;
  const plan = await planHistory(value, { listCaptures });
  assert.equal(plan.credits, 12);
  assert.equal(plan.picks.length, 12);
  assert.equal(plan.host, 's.com');
  const trimmed = await planHistory({ ...value, timestamps: [plan.picks[3].ts, plan.picks[1].ts, '20000101000000'] }, { listCaptures });
  assert.equal(trimmed.credits, 2);                                // the unknown one is not allowed in
  assert.deepEqual(trimmed.picks.map((p) => p.ts), [plan.picks[1].ts, plan.picks[3].ts]);
});

test('mapStartError turns the SQL refusals into answers', () => {
  assert.equal(mapStartError('pro_only').status, 402);
  assert.equal(mapStartError('job_running').status, 409);
  assert.equal(mapStartError('project_limit').code, 'project_limit');
  assert.equal(mapStartError('something else'), null);
});

// ---- Wayback --------------------------------------------------------------

test('replayUrl uses if_ by default', () => {
  assert.equal(replayUrl('20190601013118', 'https://stripe.com/'), 'https://web.archive.org/web/20190601013118if_/https://stripe.com/');
  assert.equal(replayUrl('20190601013118', 'https://stripe.com/', 'id_'), 'https://web.archive.org/web/20190601013118id_/https://stripe.com/');
});

test('stripWaybackHtml removes the toolbar, playback scripts and banner styles', () => {
  const out = stripWaybackHtml(fixture('wayback-toolbar.html'));
  for (const gone of ['wm-ipp', 'donato', 'BEGIN WAYBACK TOOLBAR', 'wombat', 'bundle-playback', 'ruffle', '__wm', 'banner-styles', 'iconochive', 'RufflePlayer']) {
    assert.ok(!out.includes(gone), `still contains ${gone}`);
  }
});

test('stripWaybackHtml keeps the page itself and puts rewritten URLs back', () => {
  const out = stripWaybackHtml(fixture('wayback-toolbar.html'));
  assert.match(out, /<h1>The new standard in online payments<\/h1>/);
  assert.match(out, /<title>Online payment processing for internet businesses - Stripe<\/title>/);
  assert.match(out, /href="https:\/\/stripe\.com\/assets\/compiled\/css\/default\.min\.css"/);
  assert.match(out, /href="https:\/\/stripe\.com\/pricing"/);
  assert.match(out, /src="\/\/web\.archive\.org\/web\/20190601013118im_\/https:\/\/stripe\.com\/img\/logo\.png"|src="https:\/\/stripe\.com\/img\/logo\.png"/);
  assert.equal(stripWaybackHtml('<p>plain</p>'), '<p>plain</p>');
  assert.equal(stripWaybackHtml(null), '');
});

test('WAYBACK_IGNORE names the toolbar elements the engine must drop', () => {
  assert.ok(WAYBACK_IGNORE.includes('#wm-ipp-base'));
  assert.ok(WAYBACK_IGNORE.includes('#donato'));
});

test('servedTimestamp reads the capture the archive really served', () => {
  assert.equal(servedTimestamp('https://web.archive.org/web/20190601013118if_/https://stripe.com/'), '20190601013118');
  assert.equal(servedTimestamp('https://stripe.com/'), null);
});

test('archiveErrorReason recognises throttling, opt-outs and missing captures', () => {
  assert.match(archiveErrorReason(429, ''), /slow down/);
  assert.match(archiveErrorReason(403, ''), /opted out/);
  assert.match(archiveErrorReason(200, '<h1>This URL has been excluded from the Wayback Machine.</h1>'), /opted out/);
  assert.match(archiveErrorReason(404, ''), /no such capture/);
  assert.match(archiveErrorReason(503, ''), /error/);
  assert.equal(archiveErrorReason(200, fixture('wayback-toolbar.html')), null);
});

test('backoffMs doubles, honours Retry-After and caps', () => {
  assert.equal(backoffMs(0), 2000);
  assert.equal(backoffMs(2), 8000);
  assert.equal(backoffMs(10), 60_000);
  assert.equal(backoffMs(0, '7'), 7000);
  assert.equal(backoffMs(0, '999'), 60_000);
  assert.equal(backoffMs(1, 'soon'), 4000);
});

test('the limiter lets a burst through, then spaces requests', async () => {
  let t = 0;
  const waits = [];
  const limiter = createLimiter({ perSecond: 2, burst: 2, now: () => t, wait: async (ms) => { waits.push(ms); t += ms; } });
  for (let i = 0; i < 5; i++) await limiter.take();
  assert.equal(waits.length, 3);                       // 2 free, then 3 waits
  assert.ok(waits.every((w) => w >= 500 && w <= 501), `waits ${waits}`);
});

test('politeFetch backs off on 429 using Retry-After, then succeeds', async () => {
  const seen = [];
  const answers = [
    new Response('slow', { status: 429, headers: { 'retry-after': '3' } }),
    new Response('busy', { status: 503 }),
    new Response('ok', { status: 200 }),
  ];
  const res = await politeFetch('https://web.archive.org/x', {
    fetchImpl: async (u, init) => { seen.push(init.headers['user-agent']); return answers.shift(); },
    userAgent: 'designlang-timemachine/9 (+https://designlang.app/bot)',
    wait: async (ms) => { seen.push(ms); },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(seen.filter((x) => typeof x === 'number'), [3000, 4000]);
  assert.ok(seen.filter((x) => typeof x === 'string').every((ua) => ua.startsWith('designlang-timemachine/')));
});

test('politeFetch gives up after the retries and returns the last answer', async () => {
  let calls = 0;
  const res = await politeFetch('https://web.archive.org/x', {
    fetchImpl: async () => { calls++; return new Response('no', { status: 429 }); },
    retries: 2, wait: async () => {},
  });
  assert.equal(res.status, 429);
  assert.equal(calls, 3);
});

test('politeFetch retries a network error, and rethrows at the end', async () => {
  let calls = 0;
  const ok = await politeFetch('https://x/', { fetchImpl: async () => { if (calls++ === 0) throw new Error('reset'); return new Response('ok'); }, wait: async () => {} });
  assert.equal(ok.status, 200);
  await assert.rejects(politeFetch('https://x/', { fetchImpl: async () => { throw new Error('down'); }, retries: 1, wait: async () => {} }), /down/);
});

// ---- rebrand ------------------------------------------------------------------

const view = (over = {}) => ({
  roles: { primary: '#6772e5', background: '#ffffff', text: '#32325d', fontHeading: 'Camphor', fontBody: 'Camphor', ...over.roles },
  colors: over.colors || [
    { hex: '#ffffff', share: 0.5 }, { hex: '#6772e5', share: 0.12 }, { hex: '#32325d', share: 0.08 },
    { hex: '#f6f9fc', share: 0.1 }, { hex: '#8898aa', share: 0.04 },
  ],
  fonts: over.fonts || [{ family: 'Camphor', share: 0.9 }],
  logo: over.logo ?? '0123456789abcdef',
});

test('an unchanged site is no rebrand', () => {
  assert.equal(detectRebrand(view(), view()), null);
});

test('small drift in the brand colour is no rebrand', () => {
  assert.equal(detectRebrand(view(), view({ roles: { primary: '#6a75e6' } })), null);
});

test('a new brand colour and a new palette is a rebrand', () => {
  const after = view({
    roles: { primary: '#ff5a5f', text: '#222222' },
    colors: [{ hex: '#ffffff', share: 0.5 }, { hex: '#ff5a5f', share: 0.14 }, { hex: '#222222', share: 0.1 }, { hex: '#fff3f3', share: 0.08 }, { hex: '#767676', share: 0.05 }],
  });
  const r = detectRebrand(view(), after);
  assert.ok(r);
  assert.equal(r.confidence, 'medium');            // one signal at most scores 2; 'high' needs two
  assert.deepEqual(r.signals, ['palette']);
  assert.match(r.reasons[0], /#6772e5.*#ff5a5f|Palette largely replaced/);
});

test('a new heading typeface alone is a rebrand', () => {
  const r = detectRebrand(view(), view({ roles: { fontHeading: 'Sohne', fontBody: 'Camphor' } }));
  assert.ok(r);
  assert.deepEqual(r.signals, ['type']);
  assert.equal(r.headline, 'New typeface');
  assert.match(r.reasons[0], /Camphor to Sohne/);
});

test('a body font change alone, or a swap between system fonts, is not enough', () => {
  assert.equal(detectRebrand(view(), view({ roles: { fontBody: 'Inter' } })), null);
  assert.equal(detectRebrand(view({ roles: { fontHeading: 'Arial', fontBody: 'Arial' } }), view({ roles: { fontHeading: 'Helvetica', fontBody: 'Helvetica' } })), null);
});

test('the logo fingerprint counts, but never decides alone', () => {
  const flipped = 'fedcba9876543210';                       // all 64 bits differ
  assert.equal(hamming('0123456789abcdef', flipped), 64);
  assert.equal(detectRebrand(view(), view({ logo: flipped })), null);
  const withType = detectRebrand(view(), view({ logo: flipped, roles: { fontBody: 'Inter' } }));
  assert.ok(withType);
  assert.deepEqual(withType.signals, ['type', 'logo']);
  assert.equal(detectRebrand(view(), view({ logo: null })), null);
});

test('all three signals make a full rebrand', () => {
  const after = view({
    roles: { primary: '#00a699', fontHeading: 'Cereal', fontBody: 'Cereal' },
    colors: [{ hex: '#ffffff', share: 0.5 }, { hex: '#00a699', share: 0.14 }, { hex: '#484848', share: 0.1 }, { hex: '#f7f7f7', share: 0.08 }],
    logo: 'fedcba9876543210',
  });
  const r = detectRebrand(view(), after);
  assert.equal(r.headline, 'Full rebrand');
  assert.equal(r.confidence, 'high');
  assert.deepEqual(r.signals, ['palette', 'type', 'logo']);
});

test('a light to dark flip counts as a palette signal', () => {
  const dark = view({ roles: { background: '#0a0a0a', primary: '#6a75e6' } });
  const r = detectRebrand(view(), dark);
  assert.equal(r, null);                                    // one point only
  const darkAndFont = view({ roles: { background: '#0a0a0a', fontHeading: 'Sohne' } });
  assert.deepEqual(detectRebrand(view(), darkAndFont).signals, ['palette', 'type']);
});

test('a capture the archive replayed without styles is never compared', () => {
  const bare = { roles: {}, colors: [{ hex: '#000000', share: 0.2 }], fonts: [{ family: 'Times New Roman' }], logo: null };
  assert.equal(captureQuality(bare), 'partial');
  assert.equal(captureQuality(view()), 'ok');
  assert.equal(detectRebrand(view(), bare), null);
  assert.equal(detectRebrand(bare, view()), null);
});

// ---- timeline -------------------------------------------------------------------

function snap(over = {}) {
  const v = view(over);
  return {
    v: 1, url: 'https://s.com/', engine: 'designlang@test',
    roles: v.roles, colors: v.colors, fonts: v.fonts,
    sizes: [14, 16, 20, 32], spacing: { base: 8, scale: [8, 16, 24, 32] }, radii: [4, 8], shadows: [],
    motion: { durations: [200], easings: [] }, components: {}, componentStyles: {}, scores: { overall: 80, a11y: 90 }, tokens: {},
  };
}
const pick = (ts) => ({ ts, date: `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`, original: 'https://s.com/' });

test('compactView and paletteStrip keep roles first and drop near-duplicates', () => {
  const v = compactView(snap({ colors: [{ hex: '#ffffff', share: 0.5 }, { hex: '#fefefe', share: 0.4 }, { hex: '#6772e5', share: 0.1 }, { hex: 'bad', share: 1 }] }));
  assert.equal(v.colors.length, 3);
  const strip = paletteStrip(v);
  assert.equal(strip[0].role, 'primary');
  assert.equal(strip.filter((c) => c.hex === '#ffffff' || c.hex === '#fefefe').length, 1);
});

test('finalizeTimeline diffs consecutive reads, flags the rebrand and skips failures', () => {
  const a = snap(), b = snap({ roles: { fontHeading: 'Sohne' } }), c = snap({ roles: { fontHeading: 'Sohne' } });
  const entries = [
    captureEntry(pick('20150101000000'), a, { snapshotId: 's1' }),
    failedEntry(pick('20160101000000'), 'the archive has no such capture'),
    captureEntry(pick('20170101000000'), b, { snapshotId: 's2' }),
    captureEntry(pick('20180101000000'), c, { snapshotId: 's3' }),
  ];
  const { timeline, rebrands } = finalizeTimeline(entries, { 20150101000000: a, 20170101000000: b, 20180101000000: c });
  assert.equal(timeline[0].diff, null);
  assert.equal(timeline[2].diff.from, '20150101000000');
  assert.ok(timeline[2].diff.score > 0);
  assert.equal(timeline[3].diff.score, 0);
  assert.equal(rebrands.length, 1);
  assert.equal(rebrands[0].ts, '20170101000000');
  assert.equal(timeline[2].rebrand.headline, 'New typeface');
  const s = summarize(timeline, rebrands);
  assert.equal(s.captures, 3);
  assert.equal(s.failed, 1);
  assert.equal(s.rebrands, 1);
  assert.equal(s.first, '2015-01-01');
  assert.equal(s.biggest_change.ts, '20170101000000');
});

test('summarize copes with a history with nothing read', () => {
  assert.deepEqual(summarize([failedEntry(pick('20150101000000'), 'x')], []), { captures: 0, failed: 1 });
});

test('publicJob exposes the timeline but no ids', () => {
  const entry = captureEntry(pick('20150101000000'), snap(), { snapshotId: 'secret-snapshot' });
  const out = JSON.parse(JSON.stringify(publicJob({
    id: 'job-id', user_id: 'u', project_id: 'p', host: 's.com', url: 'https://s.com/', status: 'done',
    created_at: 'x', finished_at: 'y', summary: {}, rebrands: [], timeline: [entry],
  })));
  const text = JSON.stringify(out);
  assert.ok(!text.includes('secret-snapshot'));
  assert.ok(!text.includes('job-id'));
  assert.ok(!text.includes('"u"'));
  assert.equal(out.timeline[0].ts, '20150101000000');
});

// ---- the page's data ------------------------------------------------------------

function sample() {
  const mk = (ts, over) => captureEntry(pick(ts), snap(over), { snapshotId: `s${ts}` });
  const entries = [
    mk('20120301000000', {}),
    mk('20140601000000', {}),
    mk('20140901000000', {
      roles: { primary: '#00a699', fontHeading: 'Cereal', fontBody: 'Cereal' },
      fonts: [{ family: 'Cereal', share: 0.8 }, { family: 'Mono', share: 0.2 }],
      colors: [{ hex: '#ffffff', share: 0.6 }, { hex: '#00a699', share: 0.2 }, { hex: '#484848', share: 0.1 }],
    }),
  ];
  entries[1].rebrand = { headline: 'New palette' };
  return entries;
}

test('timeRail places captures on a true time axis with year ticks', () => {
  const { points, years } = timeRail(sample());
  assert.equal(points[0].x, 0);
  assert.equal(points[2].x, 1);
  assert.ok(points[1].x > 0.5 && points[1].x < 0.9);
  assert.equal(points[1].rebrand, true);
  assert.deepEqual(years.map((y) => y.year), [2012, 2013, 2014]);
  assert.ok(years.every((y) => y.x >= 0 && y.x <= 1));
  assert.deepEqual(timeRail([]), { points: [], years: [] });
  assert.equal(timeRail(sample().slice(0, 1)).points[0].x, 0.5);
});

test('yearMarkers marks the first capture of each year only', () => {
  const m = yearMarkers(sample());
  assert.deepEqual(Object.values(m), ['2012', '2014']);
  assert.equal(m['20140601000000'], '2014');
  assert.equal(m['20140901000000'], undefined);
});

test('paletteFlow makes one column per capture and ribbons for colours that carry on', () => {
  const flow = paletteFlow(sample(), { width: 600, height: 200 });
  assert.equal(flow.columns.length, 3);
  for (const col of flow.columns) {
    for (const b of col.blocks) assert.ok(b.y >= 0 && b.y + b.h <= 200.001, `block inside the area: ${b.y} ${b.h}`);
    for (let i = 1; i < col.blocks.length; i++) assert.ok(col.blocks[i].y >= col.blocks[i - 1].y + col.blocks[i - 1].h);
  }
  assert.equal(flow.columns[0].x, 0);
  assert.equal(flow.columns[2].x, 600 - 18);
  const first = flow.links.filter((l) => l.from === '20120301000000');
  assert.ok(first.length >= 3);                                                            // same palette twice: all carry over
  assert.ok(flow.links.some((l) => l.from === '20140601000000' && l.hex === '#ffffff'));   // white carries into the new palette
  assert.ok(!flow.links.some((l) => l.from === '20140601000000' && l.hex === '#00a699'));  // the new brand colour has nothing to join
  assert.ok(flow.links.every((l) => /^M[\d.]+,[\d.]+ C/.test(l.d)));
  assert.deepEqual(paletteFlow([]), { columns: [], links: [] });
});

test('typeLanes gives each typeface one lane with its role at each capture', () => {
  const { lanes, captures } = typeLanes(sample());
  assert.deepEqual(lanes.map((l) => l.label), ['Camphor', 'Cereal', 'Mono']);
  const cereal = lanes.find((l) => l.family === 'cereal');
  assert.equal(cereal.first, 2);
  assert.equal(cereal.cells[0].role, 'heading');
  assert.equal(lanes.find((l) => l.family === 'mono').cells[0].role, 'support');
  assert.deepEqual(captures.map((c) => c.x), [0, 0.5, 1]);
});

test('pickCapture: two clicks pick two points, a third starts over, a click on a pick removes it', () => {
  let sel = [];
  sel = pickCapture(sel, '20150000000000');
  sel = pickCapture(sel, '20120000000000');
  assert.deepEqual(sel, ['20120000000000', '20150000000000']);       // earlier first
  assert.deepEqual(pickCapture(sel, '20180000000000'), ['20180000000000']);
  assert.deepEqual(pickCapture(sel, '20120000000000'), ['20150000000000']);
});

test('small display helpers', () => {
  assert.equal(prettyFont('sohne-var'), 'Sohne Var');
  assert.equal(prettyFont(null), '');
  assert.equal(changeBars(sample()).length, 3);
  assert.equal(eta(2), 'under a minute');
  assert.equal(eta(10), 'about 5 minutes');
});
