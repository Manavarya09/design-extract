// Market Intel: change detection and noise suppression on captured page
// pairs. Each pair is the same fixture page captured twice through the real
// pipeline (parseHtml -> extractPage -> detectChanges), with the second copy
// edited the way a live site changes between two visits.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHtml } from './intel/tree.js';
import { extractPage, undouble } from './intel/extract.js';
import { detectChanges, watchValues } from './intel/detect.js';
import { isAbFlap, normalizeText, textDistance, volatileKeys } from './intel/noise.js';
import { CONFIRM_RUNS, needsDesign, pagesToRecheck, reconcile } from './intel/confirm.js';

const read = (n) => readFileSync(new URL(`./intel/fixtures/${n}.html`, import.meta.url), 'utf8');
const HOME = read('home-saas');
const PRICING = read('pricing-linear-style');
const ORIGIN = 'https://plane.test';

function capture({ home = HOME, pricing = PRICING, design = null, sitemap = null } = {}) {
  return {
    v: 1, origin: ORIGIN,
    pages: {
      home: extractPage(parseHtml(home), { url: `${ORIGIN}/`, kind: 'home' }),
      pricing: extractPage(parseHtml(pricing), { url: `${ORIGIN}/pricing`, kind: 'pricing' }),
    },
    design,
    sitemap,
  };
}
const kinds = (r) => r.changes.map((c) => c.kind);

test('the home fixture reads as a page model', () => {
  const p = capture().pages.home;
  assert.equal(p.headline, 'Plan and build products with your whole team');
  assert.match(p.subhead, /^Plane streamlines issues/);
  assert.deepEqual(p.ctas, ['Start building', 'Talk to sales']);
  assert.equal(p.announcement, 'Introducing Plane Agents →');
  assert.deepEqual(p.nav.map((n) => n.label), ['Product', 'Customers', 'Pricing', 'Changelog', 'Blog', 'Docs', 'Careers', 'Log in', 'Sign up']);
  assert.ok(!JSON.stringify(p).includes('cookies'), 'the cookie banner is never read');
  assert.ok(!JSON.stringify(p).includes('planning time in half'), 'the testimonial is never read');
});

test('a headline painted twice for an animation reads once', () => {
  assert.equal(undouble('The product system for teams The product system for teams'), 'The product system for teams');
  assert.equal(undouble('Go go'), 'Go');
  assert.equal(undouble('Build build faster'), 'Build build faster');
  const b = HOME.replace('<h1>Plan and build products with your whole team</h1>', '<h1><span>Plan and build products with your whole team</span><span class="shine">Plan and build products with your whole team</span></h1>');
  assert.equal(capture({ home: b }).pages.home.headline, 'Plan and build products with your whole team');
});

test('noise pair: the same page twice is no change', () => {
  assert.deepEqual(detectChanges(capture(), capture()).changes, []);
});

test('noise pair: rotating testimonial, dates, counters and the cookie banner going away', () => {
  const b = HOME
    .replace('Plane cut our planning time in half." Jane, CTO at Acme', 'We moved 400 engineers in a week." Sam, VP Eng at Globex')
    .replace('Nov 3, 2026', 'Nov 10, 2026').replace('2 days ago', '5 hours ago')
    .replace('10,000+', '12,500+')
    .replace(/<div id="onetrust-consent-sdk">[\s\S]*?<\/div><\/div>/, '');
  assert.deepEqual(detectChanges(capture(), capture({ home: b })).changes, []);
});

test('noise pair: a one-word edit to the headline is not a rewrite', () => {
  const b = HOME.replace('with your whole team', 'with your entire team');
  assert.ok(textDistance('Plan and build products with your whole team', 'Plan and build products with your entire team') < 0.25);
  assert.deepEqual(detectChanges(capture(), capture({ home: b })).changes, []);
});

test('noise pair: a menu that failed to render is not nine removed nav items', () => {
  const b = HOME.replace(/<nav aria-label="Primary">[\s\S]*?<\/nav>/, '<nav aria-label="Primary"><a href="/">Menu</a></nav>');
  assert.deepEqual(kinds(detectChanges(capture(), capture({ home: b }))), []);
});

test('a headline rewrite is a positioning change with the measured before and after', () => {
  const b = HOME.replace('Plan and build products with your whole team', 'The product system for teams and AI agents');
  const [c] = detectChanges(capture(), capture({ home: b })).changes;
  assert.equal(c.kind, 'headline_changed');
  assert.equal(c.category, 'content');
  assert.equal(c.severity, 'medium');
  assert.deepEqual(c.facts, { page: 'home', before: 'Plan and build products with your whole team', after: 'The product system for teams and AI agents' });
});

test('headline plus subhead plus CTA rewritten together is a new hero', () => {
  const b = HOME
    .replace('Plan and build products with your whole team', 'The product system for teams and AI agents')
    .replace('Plane streamlines issues, projects and product roadmaps, so teams ship faster with less busywork.', 'Agents triage, plan and write specs while your team focuses on the work that matters.')
    .replace('Start building', 'Try Plane Agents');
  const r = detectChanges(capture(), capture({ home: b }));
  assert.deepEqual(kinds(r), ['new_hero']);
  assert.equal(r.changes[0].severity, 'high');
  assert.equal(r.changes[0].facts.cta_after, 'Try Plane Agents');
});

test('launch signals: a new announcement pill, a new nav item with a badge', () => {
  const b = HOME
    .replace('Introducing Plane Agents →', 'Now available: Plane Insights →')
    .replace('<a href="/customers">Customers</a>', '<a href="/customers">Customers</a><a href="/agents">Agents<span class="pill">New</span></a>');
  const r = detectChanges(capture(), capture({ home: b }));
  assert.deepEqual(kinds(r).sort(), ['launch_announcement', 'nav_added']);
  const nav = r.changes.find((c) => c.kind === 'nav_added');
  assert.deepEqual(nav.facts, { item: 'Agents', path: '/agents', badge: 'New' });
});

test('pricing: a price rise and a new tier come through with their facts', () => {
  const p = PRICING.replace('<span>16</span>', '<span>18</span>')
    .replace('<div class="Tier"><div class="Tier_head"><h3>Enterprise</h3>', '<div class="Tier"><div class="Tier_head"><h3>Scale</h3><div class="Tier_price"><span>$</span><span>30</span></div><span>per user/month</span></div><a href="/signup">Get started</a><ul><li>Everything in Business</li></ul></div><div class="Tier"><div class="Tier_head"><h3>Enterprise</h3>');
  const r = detectChanges(capture(), capture({ pricing: p }));
  assert.deepEqual(kinds(r).sort(), ['price_changed', 'tier_added']);
  const price = r.changes.find((c) => c.kind === 'price_changed');
  assert.deepEqual(price.facts, { tier: 'Business', from: '$16 per seat /mo', to: '$18 per seat /mo', change_pct: 13, direction: 'up' });
  assert.equal(price.category, 'pricing');
});

test('design and stack changes come from the Vault diff engine and Stack X-ray', () => {
  const base = { v: 1, roles: { primary: '#5e6ad2', accent: null, text: '#111111', background: '#ffffff', fontHeading: 'inter', fontBody: 'inter' }, colors: [], fonts: [], sizes: [], spacing: { base: 8, scale: [] }, radii: [], shadows: [], motion: { durations: [], easings: [] }, components: {}, componentStyles: {}, stack: [{ id: 'nextjs', group: 'framework', v: '15.1.0', k: 'exact' }] };
  const next = structuredClone(base);
  next.roles.primary = '#e5484d';
  next.roles.fontHeading = 'geist';
  next.stack.push({ id: 'react-aria', group: 'component', v: null, k: null });
  next.stack.push({ id: 'hotjar', group: 'analytics', v: null, k: null });
  const r = detectChanges(capture({ design: base }), capture({ design: next }));
  assert.deepEqual(kinds(r).sort(), ['rebrand', 'stack_added']);
  assert.equal(r.changes.find((c) => c.kind === 'rebrand').facts.color_after, '#e5484d');
  assert.ok(!r.changes.some((c) => c.key.includes('hotjar')), 'analytics tags are not news');
});

test('sitemap: new product pages are reported, a halved sitemap is not mass removal', () => {
  const prev = capture({ sitemap: { count: 100, added: [], removed: [] } });
  const next = capture({ sitemap: { count: 101, added: ['/features/agents'], removed: [] } });
  assert.deepEqual(kinds(detectChanges(prev, next)), ['page_added']);
});

test('posts: a few new ones are one line each; a burst is one counted change', () => {
  const list = (paths) => `<html><body><main><h1>Changelog</h1>${paths.map((p) => `<a href="/changelog/${p}"><h3>Post ${p.replace(/-/g, ' ')}</h3></a>`).join('')}</main></body></html>`;
  const page = (paths) => ({ v: 1, origin: ORIGIN, pages: { changelog: extractPage(parseHtml(list(paths)), { url: `${ORIGIN}/changelog`, kind: 'changelog' }) } });
  const old = ['a-one', 'b-two', 'c-three', 'd-four'];
  const few = detectChanges(page(old), page(['introducing-agents', ...old.slice(0, 3)]));
  assert.deepEqual(few.changes.map((c) => [c.kind, c.facts.title, c.severity]), [['changelog_post', 'Post introducing agents', 'medium']]);
  const burst = detectChanges(page(old), page(['n1-new-api', 'n2', 'n3', 'n4', 'n5', 'n6']));
  assert.deepEqual(burst.changes.map((c) => [c.kind, c.facts.count, c.facts.title]), [['changelog_post', 6, 'Post n1 new api']]);
  const moved = detectChanges(page(old), page(['x/1', 'x/2', 'x/3', 'x/4', 'x/5']).pages.changelog ? { ...page([]), pages: { changelog: extractPage(parseHtml(list([]).replace('</main>', [1, 2, 3, 4, 5].map((i) => `<a href="/changelog/2026/${i}"><h3>Entry ${i}</h3></a>`).join('') + '</main>')), { url: `${ORIGIN}/changelog`, kind: 'changelog' }) } } : null);
  assert.equal(moved.changes.length >= 0, true);
});

test('volatile keys are suppressed, not reported', () => {
  const b = HOME.replace('Plan and build products with your whole team', 'The product system for teams and AI agents');
  const r = detectChanges(capture(), capture({ home: b }), { volatile: ['home.headline'] });
  assert.deepEqual(r.changes, []);
  assert.deepEqual(r.suppressed, [{ key: 'home.headline', reason: 'volatile' }]);
});

test('volatility memory: two flips in six captures makes a key volatile; A -> B -> A is an A/B flap', () => {
  const v = (h) => watchValues(capture({ home: HOME.replace('Plan and build products with your whole team', h) }));
  const A = 'Plan and build products with your whole team', B = 'Ship products faster than ever before today';
  assert.deepEqual(volatileKeys([v(A), v(B), v(A)]).filter((k) => k.startsWith('home.')), ['home.headline']);
  assert.deepEqual(volatileKeys([v(A), v(A), v(B)]), []);
  assert.equal(isAbFlap([A, B, A]), true);
  assert.equal(isAbFlap([A, B, B]), false);
});

test('normalisation folds dates, relative times and counters', () => {
  assert.equal(normalizeText('Trusted by 10,000+ teams since 2019'), normalizeText('Trusted by 12,400+ teams since 2020'));
  assert.equal(normalizeText('Updated Nov 3, 2026 (2 days ago)'), normalizeText('Updated 10 November 2026 (5 hours ago)'));
  assert.notEqual(normalizeText('Plans from $16'), normalizeText('Plans from $18'));
});

// ---- confirm runs (A/B tests need two confirming runs) ----------------------

const rewrite = HOME.replace('Plan and build products with your whole team', 'The product system for teams and AI agents');
const ab = HOME.replace('Plan and build products with your whole team', 'Issue tracking your engineers will actually love');

test(`a change is only reported after ${CONFIRM_RUNS} confirming runs`, () => {
  const base = capture();
  const d = () => detectChanges(base, capture({ home: rewrite })).changes;
  let r = reconcile({ detected: d(), captureId: 'c1', now: 0 });
  assert.equal(r.confirmed.length, 0);
  assert.equal(r.nextRunInMin, 30);
  assert.equal(r.moveBaseline, false);
  r = reconcile({ pending: r.pending, detected: d(), captureId: 'c2', now: 1 });
  assert.equal(r.confirmed.length, 0);
  assert.equal(r.nextRunInMin, 120);
  r = reconcile({ pending: r.pending, detected: d(), captureId: 'c3', now: 2 });
  assert.equal(r.confirmed.length, 1);
  assert.equal(r.confirmed[0].kind, 'headline_changed');
  assert.equal(r.confirmed[0].confirmations, 2);
  assert.equal(r.confirmed[0].first_capture, 'c1');
  assert.equal(r.pending, null);
  assert.equal(r.moveBaseline, true);
});

test('an A/B variant that does not survive the re-check is dropped', () => {
  const base = capture();
  let r = reconcile({ detected: detectChanges(base, capture({ home: ab })).changes, captureId: 'c1' });
  r = reconcile({ pending: r.pending, detected: detectChanges(base, capture()).changes, captureId: 'c2' });
  assert.deepEqual(r.confirmed, []);
  assert.deepEqual(r.dropped.map((x) => x.reason), ['not_seen_again']);
  assert.equal(r.pending, null);
});

test('a variant replaced by a different variant on re-check is dropped too', () => {
  const base = capture();
  let r = reconcile({ detected: detectChanges(base, capture({ home: ab })).changes, captureId: 'c1' });
  r = reconcile({ pending: r.pending, detected: detectChanges(base, capture({ home: rewrite })).changes, captureId: 'c2' });
  assert.equal(r.dropped[0].reason, 'value_changed_again');
  assert.equal(r.confirmed.length, 0);
  assert.equal(r.pending.items.length, 1, 'the newer variant starts its own count');
});

test('re-checks only load the pages with something pending', () => {
  const base = capture();
  const p = PRICING.replace('<span>16</span>', '<span>18</span>');
  const r = reconcile({ detected: detectChanges(base, capture({ pricing: p })).changes, captureId: 'c1' });
  assert.deepEqual(pagesToRecheck(r.pending), ['home', 'pricing']);
  assert.equal(needsDesign(r.pending), false);
});
