// Market Intel API helpers: input checks, error mapping and the profile read models.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { designDna, mapIntelError, parseCreateWatchlist, parseFeedQuery, parseUpdateWatchlist, pricingHistory, siteOrigin, timeMachineSample } from './intel/api.js';

test('sites are stored as origins, deduplicated by host, www folded', () => {
  assert.deepEqual(siteOrigin('linear.app/pricing'), { origin: 'https://linear.app', host: 'linear.app' });
  assert.deepEqual(siteOrigin('https://www.Notion.com/'), { origin: 'https://www.notion.com', host: 'notion.com' });
  assert.equal(siteOrigin('javascript:alert(1)'), null);
  const p = parseCreateWatchlist({ name: ' Dev tools ', own: 'plane.test', competitors: ['linear.app', 'https://linear.app/pricing', 'vercel.com'] });
  assert.deepEqual(p.value.sites.map((s) => s.host), ['linear.app', 'vercel.com']);
  assert.equal(p.value.name, 'Dev tools');
  assert.equal(parseCreateWatchlist({ own: 'linear.app', competitors: ['linear.app'] }).code, 'bad_sites');
  assert.equal(parseCreateWatchlist({ competitors: ['not a url'] }).code, 'bad_url');
});

test('updates and feed filters accept only known values', () => {
  assert.deepEqual(parseUpdateWatchlist({ brief_slack: false, instant_alerts: 'yes' }).value, { brief_slack: false, instant_alerts: false });
  assert.equal(parseUpdateWatchlist({}).ok, false);
  const f = parseFeedQuery(new URLSearchParams('category=pricing&severity=urgent&competitor=x&limit=500'));
  assert.deepEqual(f, { category: 'pricing', severity: null, competitor: null, before: null, limit: 100 });
});

test('database errors map to plain answers', () => {
  assert.deepEqual(mapIntelError(new Error('competitor_limit')), { status: 409, code: 'competitor_limit', error: 'Your plan watches no more competitors. Remove one, or upgrade for more.' });
  assert.equal(mapIntelError(new Error('pro_only')).status, 402);
  assert.equal(mapIntelError(new Error('boom')).status, 500);
});

test('pricing history keeps one row per distinct table, oldest first', () => {
  const t = (at, business) => ({ captured_at: at, pricing: { plans: [{ name: 'Free', price: { kind: 'free', amount: 0 } }, { name: 'Business', price: { kind: 'flat', text: `$${business}`, amount: business, period: 'month', unit: 'seat' } }] } });
  const rows = pricingHistory([t('2026-11-03', 16), t('2026-10-01', 14), t('2026-10-15', 14), { captured_at: '2026-10-20', pricing: null }]);
  assert.deepEqual(rows.map((r) => [r.at, r.plans[1].price]), [['2026-10-01', '$14 per seat /mo'], ['2026-11-03', '$16 per seat /mo']]);
});

test('design DNA: palette, type, shape, voice and stack from one capture', () => {
  const dna = designDna({
    design: { roles: { primary: '#5e6ad2', text: '#f7f8f8', background: '#08090a', fontHeading: 'inter variable', fontBody: 'inter variable' }, colors: [{ hex: '#08090a' }, { hex: '#5e6ad2' }, { hex: '#e2e4e7' }], radii: [4, 8, 9999], sizes: [14, 16, 56, 72], componentStyles: { buttons: { radius: 8 } }, stack: [{ id: 'nextjs', group: 'framework', v: '15.1.0' }] },
    pages: { home: { headline: 'The product development system for teams and agents', ctas: ['Start building', 'Talk to sales'], hero: { dark: true } } },
  });
  assert.deepEqual(dna.palette, ['#5e6ad2', '#f7f8f8', '#08090a', '#e2e4e7']);
  assert.equal(dna.dark, true);
  assert.equal(dna.type.heading, 'inter variable');
  assert.equal(dna.shape.button, 8);
  assert.equal(dna.voice.case, 'Sentence case');
  assert.equal(dna.voice.motion, 'self-serve and sales');
  assert.deepEqual(dna.stack, [{ id: 'nextjs', group: 'framework', version: '15.1.0' }]);
  assert.equal(designDna(null), null);
});

test('Time Machine sample: finished jobs only, since 2019, a few points', () => {
  const timeline = Array.from({ length: 14 }, (_, i) => ({ status: 'ok', date: `${2016 + i}-06-01`, strip: [{ hex: '#000000' }, { hex: '#ffffff' }], roles: { fontHeading: i < 8 ? 'helvetica' : 'inter' } }));
  const s = timeMachineSample({ id: 'j', status: 'done', timeline, rebrands: [{ date: '2024-06-01' }] }, { max: 4 });
  assert.equal(s.points[0].date, '2019-06-01');
  assert.equal(s.points[s.points.length - 1].date, '2029-06-01');
  assert.ok(s.points.length <= 5);
  assert.equal(timeMachineSample({ status: 'running', timeline }), null);
});
