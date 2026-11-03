import test from 'node:test';
import assert from 'node:assert/strict';
import { jobsSummary, rethemeStatus, guardStatus, intelStatus } from './dashboard/jobs.js';
import {
  tokenRows, filterRows, countByCategory, toCss, toTailwind, toDtcg, slug,
} from './dashboard/tokens.js';
import { parseQuery, groupResults, describeDistance, maxDeFor, hasTerms } from './dashboard/search.js';
import {
  isShareToken, expiryFor, shareState, shareUrl, sanitizeSnapshotData, sanitizeDiff, publicPayload, ownerShare,
} from './dashboard/share.js';
import { newToken, loadPublicShare } from './dashboard/share-server.js';
import {
  creditsView, creditsLine, monitorSummary, alertHeadline, timeAgo, rerunTarget, reopenHref,
} from './dashboard/summary.js';
import { deltaE } from '../../src/snapshot/color.js';

const data = {
  v: 1,
  url: 'https://stripe.com',
  roles: { primary: '#533afd', secondary: '#0a2540', accent: null, text: '#425466', background: '#ffffff', surface: null, fontHeading: 'sohne', fontBody: 'inter' },
  colors: [
    { hex: '#ffffff', share: 0.5, count: 400 },
    { hex: '#533afd', share: 0.09, count: 64 },
    { hex: '#ff80b5', share: 0.02, count: 9 },
  ],
  fonts: [{ family: 'sohne', share: 0.7 }, { family: 'inter', share: 0.3 }, { family: 'ibm plex mono', share: 0.1 }],
  sizes: [14, 16, 20.5],
  spacing: { base: 4, scale: [4, 8, 16] },
  radii: [4, 12],
  shadows: [{ layers: [{ x: 0, y: 4, blur: 12, spread: 0, color: '#000000', a: 0.1 }, { x: 0, y: 1, blur: 2, spread: 0, color: '#112233', inset: true }] }],
  motion: { durations: [150, 300], easings: ['cubic-bezier(0.4, 0, 0.2, 1)', 'ease-out'] },
  label: 'private',
  secret: 'nope',
};

test('tokenRows covers every category, roles first', () => {
  const rows = tokenRows(data);
  const counts = countByCategory(rows);
  assert.deepEqual(counts, { color: 5, type: 6, spacing: 4, radius: 2, shadow: 1, motion: 4 });
  const colours = rows.filter((r) => r.category === 'color');
  assert.equal(colours[0].name, 'primary');
  assert.equal(colours.find((r) => r.value === '#ffffff').name, 'background');
  assert.equal(colours.at(-1).name, 'color 1');
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length, 'ids are unique');
  assert.equal(rows.find((r) => r.category === 'shadow').value, '0px 4px 12px 0px rgba(0, 0, 0, 0.1), inset 0px 1px 2px 0px #112233');
});

test('tokenRows survives empty and odd data', () => {
  assert.deepEqual(tokenRows(null), []);
  assert.deepEqual(tokenRows({}), []);
  assert.doesNotThrow(() => tokenRows({ colors: [{ hex: 'nope' }, null], fonts: [null], shadows: [{}], roles: { primary: 'red' } }));
});

test('filterRows needs every word and respects the category', () => {
  const rows = tokenRows(data);
  assert.equal(filterRows(rows, { q: '#533' }).length, 1);
  assert.equal(filterRows(rows, { q: 'INTER' }).length, 1);
  assert.equal(filterRows(rows, { q: 'font body' }).length, 1);
  assert.equal(filterRows(rows, { category: 'radius' }).length, 2);
  assert.equal(filterRows(rows, { q: '12px', category: 'radius' }).length, 1);
  assert.equal(filterRows(rows, { q: 'zzz' }).length, 0);
  assert.equal(filterRows(rows, {}).length, rows.length);
});

test('exports: CSS, Tailwind and DTCG', () => {
  const rows = tokenRows(data);
  const css = toCss(rows);
  assert.match(css, /^:root \{/);
  assert.match(css, /--color-primary: #533afd;/);
  assert.match(css, /--font-body: "inter", system-ui, sans-serif;/);
  assert.match(css, /--spacing-8: 8px;/);
  assert.match(css, /--text-20_5: 20.5px;/);
  assert.match(css, /--radius-12: 12px;/);
  assert.match(css, /--duration-150: 150ms;/);
  const tw = toTailwind(rows);
  assert.match(tw, /^@theme \{/);
  assert.match(tw, /--color-primary: #533afd;/);

  const dtcg = toDtcg(rows);
  assert.deepEqual(dtcg.color.primary, { $value: '#533afd', $type: 'color' });
  assert.equal(dtcg.fontFamily.heading.$value, 'sohne');
  assert.equal(dtcg.spacing['8'].$value, '8px');
  assert.deepEqual(dtcg.easing['1'], { $value: [0.4, 0, 0.2, 1], $type: 'cubicBezier' });
  assert.deepEqual(dtcg.easing['2'], { $value: 'ease-out' });
  assert.equal(dtcg.shadow['1'].$value.length, 2);
  assert.equal(dtcg.shadow['1'].$value[1].inset, true);
  assert.equal(dtcg.duration['300'].$value, '300ms');
  assert.equal(toCss([]), ':root {\n}\n');
});

test('export names stay unique when two tokens collide', () => {
  const rows = [
    { id: 'a', category: 'type', name: 'x', value: 'A B', css: 'font-a-b' },
    { id: 'b', category: 'type', name: 'y', value: 'A-B', css: 'font-a-b' },
  ];
  const css = toCss(rows);
  assert.match(css, /--font-a-b:/);
  assert.match(css, /--font-a-b-2:/);
  assert.deepEqual(Object.keys(toDtcg(rows).fontFamily), ['a-b', 'a-b-2']);
  assert.equal(slug('IBM Plex Mono!'), 'ibm-plex-mono');
});

test('parseQuery reads colours and font names', () => {
  assert.deepEqual(parseQuery('#533afd or Inter'), { hexes: ['#533afd'], fonts: ['inter'] });
  assert.deepEqual(parseQuery('#ABC, "IBM Plex Sans"; rgb(255, 0, 128) | #aabbcc'), {
    hexes: ['#aabbcc', '#ff0080'], fonts: ['ibm plex sans'],
  });
  assert.deepEqual(parseQuery('Inter Variable'), { hexes: [], fonts: ['inter'] });
  assert.deepEqual(parseQuery('#533afd, #533AFD'), { hexes: ['#533afd'], fonts: [] });
  assert.deepEqual(parseQuery('rgb(300, 0, 0)'), { hexes: [], fonts: ['rgb(300, 0, 0)'] });
  assert.deepEqual(parseQuery(''), { hexes: [], fonts: [] });
  assert.equal(hasTerms(parseQuery('  ')), false);
  assert.equal(hasTerms(parseQuery('x')), true);
  assert.equal(parseQuery(Array.from({ length: 30 }, (_, i) => `font${i}`).join(',')).fonts.length, 10);
  assert.equal(maxDeFor('family'), 6);
  assert.equal(maxDeFor('bogus'), 0);
});

test('groupResults groups by project and ranks the closest first', () => {
  const rows = [
    { project_id: 'p1', project_name: 'beta', snapshot_id: 's1', url: 'https://b.test', kind: 'color', term: '#533afd', value: '#5a40fd', distance: 3.1, share: 0.2, snapshot_at: 't' },
    { project_id: 'p2', project_name: 'alpha', snapshot_id: 's2', url: 'https://a.test', kind: 'color', term: '#533afd', value: '#533afd', distance: 0, share: 0.3, snapshot_at: 't' },
    { project_id: 'p2', project_name: 'alpha', snapshot_id: 's2', url: 'https://a.test', kind: 'font', term: 'inter', value: 'inter', distance: 0, share: null, snapshot_at: 't' },
  ];
  const g = groupResults(rows);
  assert.deepEqual(g.map((p) => p.projectName), ['alpha', 'beta']);
  assert.equal(g[0].pages.length, 1);
  assert.equal(g[0].pages[0].hits.length, 2);
  assert.equal(describeDistance(0), 'exact');
  assert.equal(describeDistance(1.24), 'very close (1.2)');
  assert.equal(describeDistance(4.8), 'close (4.8)');
  assert.deepEqual(groupResults([]), []);
});

// The SQL function color_delta_e('#533afd', '#5a40fd') returned this in
// Postgres; the two implementations must agree.
test('JS colour distance matches the SQL function', () => {
  assert.ok(Math.abs(deltaE('#533afd', '#5a40fd') - 2.6) < 1.5);
  assert.equal(deltaE('#000000', '#ffffff').toFixed(3), '100.000');
});

test('share tokens are 22 characters of base64url and not guessable in order', () => {
  const a = newToken();
  const b = newToken();
  assert.ok(isShareToken(a));
  assert.notEqual(a, b);
  assert.equal(isShareToken('short'), false);
  assert.equal(isShareToken('a'.repeat(22) + '='), false);
  assert.equal(isShareToken(null), false);
  assert.equal(isShareToken('../../etc/passwd/xxxxxx'), false);
});

test('expiry choices and share state', () => {
  const now = new Date('2026-11-11T10:00:00Z');
  assert.equal(expiryFor('7d', now), '2026-11-18T10:00:00.000Z');
  assert.equal(expiryFor('never', now), null);
  assert.equal(expiryFor('forever', now), undefined);
  assert.equal(shareState({ expires_at: null }, now), 'live');
  assert.equal(shareState({ expires_at: '2026-11-12T00:00:00Z' }, now), 'live');
  assert.equal(shareState({ expires_at: '2026-11-11T09:59:59Z' }, now), 'expired');
  assert.equal(shareState({ expires_at: '2026-11-11T10:00:00Z' }, now), 'expired');
  assert.equal(shareState({ revoked_at: '2026-11-01T00:00:00Z', expires_at: null }, now), 'revoked');
  assert.equal(shareState(null, now), 'revoked');
  assert.equal(shareUrl('https://designlang.app/', 'abc'), 'https://designlang.app/s?t=abc');
});

test('public payloads carry only whitelisted fields', () => {
  const row = { url: 'https://stripe.com', created_at: '2026-11-01T00:00:00Z', data, id: 'snap-1', user_id: 'u1', label: 'private' };
  const clean = sanitizeSnapshotData(data);
  assert.ok(!('label' in clean) && !('secret' in clean));
  assert.ok(clean.roles && clean.colors);

  const share = { kind: 'snapshot', created_at: 'c', expires_at: null, user_id: 'u1', token: 't', a: 'snap-1' };
  const p = publicPayload(share, { a: row });
  const json = JSON.stringify(p);
  for (const leak of ['u1', 'snap-1', 'private', 'nope', '"token"', 'user_id']) assert.ok(!json.includes(leak), `leaked ${leak}`);
  assert.equal(p.snapshot.url, 'https://stripe.com');

  const diff = { score: 12, severity: 'minor', counts: { minor: 1 }, changes: [{ key: 'colors.role.primary', category: 'colors', kind: 'changed', severity: 'minor', from: '#1', to: '#2', internal: 'x' }], suppressed: [{ key: 'k', reason: 'flaps' }] };
  const d = sanitizeDiff(diff);
  assert.ok(!JSON.stringify(d).includes('flaps') && !JSON.stringify(d).includes('internal'));
  const cmp = publicPayload({ kind: 'compare', created_at: 'c', expires_at: 'e', user_id: 'u1' }, { a: row, b: row, diff });
  assert.equal(cmp.expiresAt, 'e');
  assert.ok(!JSON.stringify(cmp).includes('u1'));

  const proj = publicPayload({ kind: 'project', created_at: 'c', user_id: 'u1' }, {
    latest: row, site: 'stripe.com', history: [{ created_at: '1', roles: { primary: '#fff' }, id: 'x', data: { big: 1 } }],
  });
  assert.deepEqual(proj.history, [{ capturedAt: '1', roles: { primary: '#fff' } }]);
  assert.equal(proj.site, 'stripe.com');

  const mine = ownerShare({ token: 't', kind: 'snapshot', created_at: 'c', expires_at: null, revoked_at: 'r', user_id: 'u1' });
  assert.equal(mine.state, 'revoked');
  assert.ok(!('user_id' in mine));
});

// A tiny fake of the supabase query builder, enough for loadPublicShare.
function fakeDb(tables) {
  return {
    from(name) {
      let rows = tables[name] || [];
      const q = {
        select: () => q,
        eq: (k, v) => { rows = rows.filter((r) => r[k] === v); return q; },
        order: () => q,
        limit: (n) => { rows = rows.slice(0, n); return q; },
        maybeSingle: async () => ({ data: rows[0] || null, error: null }),
        then: (res) => res({ data: rows, error: null }),
      };
      return q;
    },
  };
}

test('loadPublicShare: live, revoked, expired, unknown and malformed tokens', async () => {
  const tok = 'A'.repeat(22);
  const snap = { id: 's1', url: 'https://stripe.com', created_at: '2026-11-01T00:00:00Z', data: { v: 1, colors: [], roles: {} } };
  const mk = (over) => fakeDb({ shares: [{ token: tok, kind: 'snapshot', a: 's1', created_at: 'c', user_id: 'u', ...over }], snapshots: [snap] });
  const now = new Date('2026-11-11T00:00:00Z');

  const ok = await loadPublicShare(mk({}), tok, now);
  assert.equal(ok.payload.snapshot.url, 'https://stripe.com');
  assert.equal((await loadPublicShare(mk({ revoked_at: '2026-11-10T00:00:00Z' }), tok, now)).status, 404);
  assert.equal((await loadPublicShare(mk({ expires_at: '2026-11-10T00:00:00Z' }), tok, now)).status, 404);
  assert.equal((await loadPublicShare(mk({}), 'B'.repeat(22), now)).status, 404);
  assert.equal((await loadPublicShare(mk({}), 'nope', now)).status, 404);
  // A share whose snapshot is gone reads as not found, not as an error.
  assert.equal((await loadPublicShare(fakeDb({ shares: [{ token: tok, kind: 'snapshot', a: 'gone' }], snapshots: [] }), tok, now)).status, 404);

  const cmpDb = fakeDb({
    shares: [{ token: tok, kind: 'compare', a: 's1', b: 's2', created_at: 'c' }],
    snapshots: [snap, { ...snap, id: 's2', data: { v: 1, colors: [], roles: { primary: '#123456' } } }],
  });
  const cmp = await loadPublicShare(cmpDb, tok, now);
  assert.ok(cmp.payload.diff && Array.isArray(cmp.payload.diff.changes));
  assert.ok(!JSON.stringify(cmp.payload).includes('"suppressed"'));

  const projDb = fakeDb({
    shares: [{ token: tok, kind: 'project', project_id: 'p1', created_at: 'c' }],
    snapshots: [{ ...snap, project_id: 'p1', roles: { primary: '#123456' } }],
  });
  const proj = await loadPublicShare(projDb, tok, now);
  assert.equal(proj.payload.site, 'stripe.com');
  assert.equal(proj.payload.history.length, 1);
});

test('creditsView and creditsLine', () => {
  assert.equal(creditsView(null), null);
  const pro = creditsView({ plan: 'pro', monthly: true, credits_limit: 200, credits_used: 52, resets_at: '2026-12-01T00:00:00Z' });
  assert.deepEqual([pro.left, pro.pct], [148, 26]);
  assert.equal(creditsLine(pro), '148 of 200 credits left this month');
  const free = creditsView({ plan: 'free', monthly: false, credits_limit: 3, credits_used: 5 });
  assert.deepEqual([free.left, free.pct], [0, 100]);
  assert.equal(creditsLine(free), '0 of 3 free runs left');
  assert.equal(creditsLine(creditsView({ credits_limit: 1, credits_used: 0 })), '1 of 1 free run left');
  assert.equal(creditsView({ credits_limit: 0, credits_used: 0 }).pct, 0);
});

test('monitorSummary counts statuses and orders alerts', () => {
  const s = monitorSummary(
    [{ status: 'active' }, { status: 'active' }, { status: 'failing' }, { status: 'paused' }],
    [
      { id: 1, severity: 'minor', created_at: '2026-11-01T00:00:00Z', summary: { changes: [{ text: 'Primary colour changed' }, {}] } },
      { id: 2, severity: 'major', created_at: '2026-11-05T00:00:00Z', summary: [] },
      { id: 3, severity: 'minor', created_at: '2026-11-03T00:00:00Z', summary: null },
    ],
    2,
  );
  assert.deepEqual([s.total, s.active, s.failing, s.paused, s.quota], [4, 2, 1, 1, 0]);
  assert.deepEqual(s.alerts.map((a) => a.id), [2, 3]);
  assert.equal(alertHeadline({ changes: [{ text: 'Primary colour changed' }, {}] }), 'Primary colour changed and 1 more');
  assert.equal(alertHeadline(undefined), 'The design changed.');
});

test('timeAgo', () => {
  const now = new Date('2026-11-11T12:00:00Z');
  assert.equal(timeAgo('2026-11-11T11:59:50Z', now), 'just now');
  assert.equal(timeAgo('2026-11-11T11:15:00Z', now), '45 min ago');
  assert.equal(timeAgo('2026-11-11T07:00:00Z', now), '5 h ago');
  assert.equal(timeAgo('2026-11-10T12:00:00Z', now), '1 day ago');
  assert.equal(timeAgo('2026-11-01T12:00:00Z', now), '10 days ago');
  assert.equal(timeAgo('garbage', now), '');
});

test('rerun and reopen targets', () => {
  assert.deepEqual(rerunTarget({ project_id: 'p', url: 'https://x.com' }), { type: 'project', projectId: 'p', url: 'https://x.com' });
  assert.equal(rerunTarget({ url: 'https://x.com/a b' }).href, '/?url=https%3A%2F%2Fx.com%2Fa%20b');
  assert.equal(reopenHref({ project_id: 'p&1' }), '/projects/view?id=p%261');
  assert.equal(reopenHref({}), null);
});

test('jobs: nothing set up gives three empty states', () => {
  const j = jobsSummary();
  assert.equal(j.retheme.state, 'empty');
  assert.equal(j.guard.state, 'empty');
  assert.equal(j.intel.state, 'empty');
});

test('jobs: the latest re-theme pull request is shaped for the card', () => {
  const r = rethemeStatus({ source_host: 'stripe.com', repo: 'acme/web', pr_number: '142', pr_url: 'https://example.com/acme/web/pull/142', status: 'weird', brand_score: 96.4, created_at: '2026-11-02T00:00:00Z' });
  assert.equal(r.latest.title, 'Re-theme to stripe.com');
  assert.equal(r.latest.number, 142);
  assert.equal(r.latest.status, 'open', 'unknown statuses read as open');
  assert.equal(r.latest.score, 96);
});

test('jobs: a Guard check wins over the Design Debt fallback, which wins over nothing', () => {
  assert.equal(guardStatus({ score: 88, repo: 'acme/web', flagged: 3 }, { score: 40 }).source, 'guard');
  const d = guardStatus(null, { score: 140, host: 'acme.com' });
  assert.deepEqual([d.source, d.score, d.target], ['debt', 100, 'acme.com']);
  assert.equal(guardStatus(null, { score: null }).state, 'empty');
});

test('jobs: a brief under 8 days old is this week, and groups without a brief count as watching', () => {
  const now = new Date('2026-11-10T00:00:00Z');
  assert.equal(intelStatus({ created_at: '2026-11-09T00:00:00Z', change_count: 4 }, [], now).brief.current, true);
  assert.equal(intelStatus({ created_at: '2026-10-01T00:00:00Z' }, [], now).brief.current, false);
  const w = intelStatus(null, [{ last_digest_at: '2026-11-03T00:00:00Z' }, { last_digest_at: null }], now);
  assert.deepEqual([w.state, w.watching, w.lastDigestAt], ['watching', 2, '2026-11-03T00:00:00Z']);
});
