import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  normalizeHost, instructions, hasMetaTag, proofState, checkMeta, verifyOwnership, startClaim, verifyClaim, updateClaim,
  requestReread, publicState, publicClaim, ClaimError, META_NAME, VISIBILITY, REREAD_EVERY_DAYS,
} from './awards/claims.js';
import { memoryStore } from './awards/claim-store.js';
import { awardsBadge, certificateSvg } from './awards/badge.js';
import { KIND_IDS } from './awards/categories.js';

const ann = { id: 'user-ann' };
const bob = { id: 'user-bob' };
const pass = { verify: async () => ({ ok: true, via: 'dns' }) };
const refuse = { verify: async () => ({ ok: false }) };
const code = async (p) => { try { await p; } catch (e) { assert.ok(e instanceof ClaimError, String(e)); return e.code; } return null; };

test('normalizeHost keeps public host names and drops everything else', () => {
  assert.equal(normalizeHost('https://www.Stripe.com/pricing?x=1'), 'stripe.com');
  assert.equal(normalizeHost('  linear.app '), 'linear.app');
  for (const bad of ['', 'localhost', '127.0.0.1', 'http://10.0.0.5', 'http://169.254.169.254/latest', 'not a host', 'intranet', 'ftp://x.com', 'a'.repeat(300)]) {
    assert.equal(normalizeHost(bad), null, bad);
  }
});

test('instructions name the meta tag and the DNS record', () => {
  const i = instructions('acme.com', 'abc123');
  assert.equal(i.meta.tag, `<meta name="${META_NAME}" content="abc123">`);
  assert.deepEqual(i.dns, { name: '_designlang.acme.com', type: 'TXT', value: 'designlang-verify=abc123' });
});

test('hasMetaTag reads the tag whatever the attribute order or quotes', () => {
  assert.ok(hasMetaTag('<head><meta name="designlang-verify" content="tok"></head>', 'tok'));
  assert.ok(hasMetaTag("<META content='tok' NAME='designlang-verify' />", 'tok'));
  assert.ok(hasMetaTag('<meta name=designlang-verify content=tok>', 'tok'));
  assert.ok(!hasMetaTag('<meta name="designlang-verify" content="other">', 'tok'));
  assert.ok(!hasMetaTag('<meta name="description" content="tok">', 'tok'));
  assert.ok(!hasMetaTag('<p>designlang-verify tok</p>', 'tok'));
  assert.ok(!hasMetaTag(null, 'tok'));
  assert.ok(!hasMetaTag('<meta name="designlang-verify" content="">', ''));
  // Only real markup in the head counts.
  const tag = '<meta name="designlang-verify" content="tok">';
  assert.ok(!hasMetaTag(`<head><title>x</title></head><body><div>${tag}</div></body>`, 'tok'), 'in the body');
  assert.ok(!hasMetaTag(`<head><!-- ${tag} --></head>`, 'tok'), 'in a comment');
  assert.ok(!hasMetaTag(`<head><script>var s = '${tag}';</script></head>`, 'tok'), 'in a script');
  assert.ok(!hasMetaTag(`<head><noscript>${tag}</noscript><title>${tag}</title></head>`, 'tok'), 'in noscript or title');
  assert.ok(!hasMetaTag(`<head><script>${tag}`, 'tok'), 'in an unclosed script');
  assert.ok(!hasMetaTag('<head><meta data-name="designlang-verify" data-content="tok" name="x" content="y"></head>', 'tok'), 'data- attributes');
  assert.ok(!hasMetaTag('<head><metadata name="designlang-verify" content="tok"></head>', 'tok'), 'another element');
  assert.ok(hasMetaTag(`<html><head><script>1</script><!-- c -->${tag}</head><body></body></html>`, 'tok'), 'a real tag after a script');
  // Quoted values are read whole, and the first attribute of a name wins.
  assert.ok(!hasMetaTag('<head><meta title="a > b" x=" name=designlang-verify content=tok "></head>', 'tok'), 'a tag quoted inside a value');
  assert.ok(!hasMetaTag('<head><link title=">" href="x"><div title="<meta name=designlang-verify content=tok>"></head>', 'tok'), 'markup inside a quoted value');
  assert.ok(!hasMetaTag('<head><meta name="x" name="designlang-verify" content="tok"></head>', 'tok'), 'a second name attribute');
  assert.ok(!hasMetaTag('<head><meta name="designlang-verify" content="no" content="tok"></head>', 'tok'), 'a second content attribute');
  assert.ok(hasMetaTag('<head><meta description="a > b" name="designlang-verify" content="tok"></head>', 'tok'), 'a > inside an earlier value');
  assert.ok(hasMetaTag('<HEAD><META CONTENT=tok NAME=designlang-verify></HEAD>', 'tok'), 'unquoted, upper case');
  assert.ok(!hasMetaTag('<head><meta name="designlang-verify" content="tok', 'tok'), 'an unclosed tag');
});

test('checkMeta fetches the home page over https, with and without www', async () => {
  const seen = [];
  const fetchText = async (url) => { seen.push(url); if (url === 'https://www.acme.com/') return '<meta name="designlang-verify" content="tok">'; throw new Error('refused'); };
  assert.equal(await checkMeta('acme.com', 'tok', { fetchText }), true);
  assert.deepEqual(seen, ['https://acme.com/', 'https://www.acme.com/']);
  assert.equal(await checkMeta('acme.com', 'nope', { fetchText }), false);
});

test('verifyOwnership tries the meta tag, then DNS', async () => {
  const noPage = async () => null;
  const txt = async (name) => (name === '_designlang.acme.com' ? [['designlang-verify=tok']] : []);
  assert.deepEqual(await verifyOwnership('acme.com', 'tok', { fetchText: async () => '<meta name="designlang-verify" content="tok">', resolveTxt: txt }), { ok: true, via: 'meta' });
  assert.deepEqual(await verifyOwnership('acme.com', 'tok', { fetchText: noPage, resolveTxt: txt }), { ok: true, via: 'dns' });
  assert.deepEqual(await verifyOwnership('acme.com', 'tok', { fetchText: noPage, resolveTxt: async () => [] }), { ok: false });
  assert.deepEqual(await verifyOwnership('', 'tok'), { ok: false });
});

test('starting a claim: one per user and host, bad hosts refused', async () => {
  const store = memoryStore();
  const a = await startClaim(store, ann, 'https://www.acme.com/about');
  assert.equal(a.host, 'acme.com');
  assert.match(a.verify_token, /^[0-9a-f]{32}$/);
  assert.equal(a.visibility, 'public');
  assert.equal((await startClaim(store, ann, 'acme.com')).id, a.id);
  assert.equal(store.claims.length, 1);
  assert.equal(await code(startClaim(store, ann, 'localhost')), 'bad_host');
});

test('an unverified claim can do nothing', async () => {
  const store = memoryStore();
  const c = await startClaim(store, ann, 'acme.com');
  assert.equal(await code(updateClaim(store, ann, c.id, { visibility: 'hidden' })), 'verify_first');
  assert.equal(await code(requestReread(store, ann, c.id)), 'verify_first');
  assert.equal(await code(verifyClaim(store, ann, c.id, refuse)), 'not_verified');
  assert.deepEqual(await publicState(store, 'acme.com'), { host: 'acme.com', claimed: false, visibility: 'public' });
  assert.ok(publicClaim(c).instructions.meta.tag.includes(c.verify_token));
});

test('verifying: an owner whose proof is still on the site keeps the host', async () => {
  const store = memoryStore();
  const a = await startClaim(store, ann, 'acme.com');
  const b = await startClaim(store, bob, 'acme.com');
  assert.notEqual(a.verify_token, b.verify_token);
  const done = await verifyClaim(store, ann, a.id, { ...pass, now: Date.parse('2026-12-06T10:00:00Z') });
  assert.equal(done.verified_at, '2026-12-06T10:00:00.000Z');
  assert.equal(done.verified_via, 'dns');
  assert.equal(publicClaim(done).instructions, null);
  // Both tokens are on the site: Ann was first and her proof still stands.
  assert.equal(await code(verifyClaim(store, bob, b.id, { ...pass, proofState: async () => 'present' })), 'claimed');
  // Her proof could not be checked (the site is down): she still keeps it.
  assert.equal(await code(verifyClaim(store, bob, b.id, { ...pass, proofState: async () => 'unknown' })), 'claimed');
  assert.equal((await store.findById(a.id)).proof_missing_since, null);
  // Bob's token is not on the site at all.
  assert.equal(await code(verifyClaim(store, bob, b.id, refuse)), 'not_verified');
  // Verifying twice is harmless and does not run the check again.
  assert.equal((await verifyClaim(store, ann, a.id, refuse)).verified_at, done.verified_at);
});

test('verifying: a host moves only after the old proof has been missing for seven days', async () => {
  const store = memoryStore();
  const t0 = Date.parse('2026-12-01T00:00:00Z');
  const a = await startClaim(store, ann, 'acme.com');
  await verifyClaim(store, ann, a.id, pass);
  await updateClaim(store, ann, a.id, { visibility: 'hidden', kind: 'shop' });
  const b = await startClaim(store, bob, 'acme.com');
  const gone = { verify: async () => ({ ok: true, via: 'meta' }), proofState: async () => 'absent' };
  // First sighting of the missing proof: recorded, nothing moves.
  assert.equal(await code(verifyClaim(store, bob, b.id, { ...gone, now: t0 })), 'contested');
  assert.equal((await store.findById(a.id)).proof_missing_since, '2026-12-01T00:00:00.000Z');
  assert.equal(publicClaim(await store.findById(a.id)).proofMissingSince, '2026-12-01T00:00:00.000Z');
  // Six days on: still Ann's.
  assert.equal(await code(verifyClaim(store, bob, b.id, { ...gone, now: t0 + 6 * 86400000 })), 'contested');
  // Ann puts her proof back: the clock is cleared.
  assert.equal(await code(verifyClaim(store, bob, b.id, { ...gone, proofState: async () => 'present', now: t0 + 6 * 86400000 })), 'claimed');
  assert.equal((await store.findById(a.id)).proof_missing_since, null);
  // Gone again, and still gone seven days later: the claim moves to Bob.
  assert.equal(await code(verifyClaim(store, bob, b.id, { ...gone, now: t0 + 10 * 86400000 })), 'contested');
  // Nobody looked for a month: the old sighting is stale and the clock starts again.
  assert.equal(await code(verifyClaim(store, bob, b.id, { ...gone, now: t0 + 40 * 86400000 })), 'contested');
  assert.equal((await store.findById(a.id)).proof_missing_since, new Date(t0 + 40 * 86400000).toISOString());
  const done = await verifyClaim(store, bob, b.id, { ...gone, now: t0 + 48 * 86400000 });
  assert.equal(done.verified_via, 'meta');
  // The page stays hidden; it does not come back because the claim moved.
  assert.equal(done.visibility, 'hidden');
  const old = await store.findById(a.id);
  assert.deepEqual([old.verified_at, old.verified_via, old.visibility, old.kind, old.proof_missing_since], [null, null, 'public', null, null]);
  assert.equal((await store.findVerifiedByHost('acme.com')).user_id, bob.id);
  assert.deepEqual(await publicState(store, 'acme.com'), { host: 'acme.com', claimed: true, visibility: 'hidden' });
  assert.equal(await code(updateClaim(store, ann, a.id, { visibility: 'removed' })), 'verify_first');
});

test('proof state: absent needs a clear answer from both the page and the DNS', async () => {
  const page = (html) => ({ fetchText: async () => html });
  const noName = { resolveTxt: async () => { const e = new Error('nx'); e.code = 'ENOTFOUND'; throw e; } };
  const broken = { resolveTxt: async () => { const e = new Error('timeout'); e.code = 'ETIMEOUT'; throw e; } };
  const down = { fetchText: async () => { throw new Error('down'); } };
  const tag = '<head><meta name="designlang-verify" content="tok"></head>';
  assert.equal(await proofState('acme.com', 'tok', { ...page(tag), ...broken }), 'present');
  assert.equal(await proofState('acme.com', 'tok', { ...down, resolveTxt: async () => [['designlang-verify=tok']] }), 'present');
  assert.equal(await proofState('acme.com', 'tok', { ...page('<head></head>'), ...noName }), 'absent');
  assert.equal(await proofState('acme.com', 'tok', { ...page('<head></head>'), resolveTxt: async () => [['other']] }), 'absent');
  assert.equal(await proofState('acme.com', 'tok', { ...down, ...noName }), 'unknown');
  assert.equal(await proofState('acme.com', 'tok', { ...page('<head></head>'), ...broken }), 'unknown');
  // One address failed, the other answered without the tag: not sure.
  const half = { fetchText: async (u) => { if (u.includes('www.')) throw new Error('timeout'); return '<head></head>'; } };
  assert.equal(await proofState('acme.com', 'tok', { ...half, ...noName }), 'unknown');
  // The apex redirects (no page) and www answers without the tag: absent.
  const redirect = { fetchText: async (u, o) => { if (u.includes('www.')) return '<head></head>'; o.info.status = 301; return null; } };
  assert.equal(await proofState('acme.com', 'tok', { ...redirect, ...noName }), 'absent');
  // The apex answers 403 or 503 (a block page, an outage): not sure.
  for (const status of [403, 429, 503]) {
    const blocked = { fetchText: async (u, o) => { if (u.includes('www.')) return '<head></head>'; o.info.status = status; return null; } };
    assert.equal(await proofState('acme.com', 'tok', { ...blocked, ...noName }), 'unknown');
  }
  // A page cut off at the byte limit, counted in bytes, not characters.
  assert.equal(await proofState('acme.com', 'tok', { ...page('é'.repeat(131072)), ...noName }), 'unknown');
  // Neither address serves a page, or the page was cut off: not sure.
  assert.equal(await proofState('acme.com', 'tok', { fetchText: async () => null, ...noName }), 'unknown');
  assert.equal(await proofState('acme.com', 'tok', { ...page('x'.repeat(262144)), ...noName }), 'unknown');
  // One DNS name fails while the other is clean: not sure.
  const flaky = { resolveTxt: async (n) => { if (n.startsWith('_designlang.')) return [['other']]; const e = new Error('servfail'); e.code = 'ESERVFAIL'; throw e; } };
  assert.equal(await proofState('acme.com', 'tok', { ...page('<head></head>'), ...flaky }), 'unknown');
});

test('nobody can touch another user\'s claim', async () => {
  const store = memoryStore();
  const a = await startClaim(store, ann, 'acme.com');
  await verifyClaim(store, ann, a.id, pass);
  assert.equal(await code(verifyClaim(store, bob, a.id, pass)), 'not_found');
  assert.equal(await code(updateClaim(store, bob, a.id, { visibility: 'removed' })), 'not_found');
  assert.equal(await code(requestReread(store, bob, a.id)), 'not_found');
  assert.equal(await code(updateClaim(store, ann, 'no-such-id', { visibility: 'hidden' })), 'not_found');
});

test('the owner can hide, show and remove; removal is final', async () => {
  const store = memoryStore();
  const a = await startClaim(store, ann, 'acme.com');
  await verifyClaim(store, ann, a.id, pass);
  assert.deepEqual(VISIBILITY, ['public', 'hidden', 'removed']);
  assert.equal((await updateClaim(store, ann, a.id, { visibility: 'hidden' })).visibility, 'hidden');
  assert.deepEqual(await publicState(store, 'www.acme.com'), { host: 'acme.com', claimed: true, visibility: 'hidden' });
  assert.equal((await updateClaim(store, ann, a.id, { visibility: 'public' })).visibility, 'public');
  assert.equal(await code(updateClaim(store, ann, a.id, { visibility: 'paid' })), 'bad_visibility');
  assert.equal(await code(updateClaim(store, ann, a.id, {})), 'bad_request');
  assert.equal((await updateClaim(store, ann, a.id, { kind: 'restaurant' })).kind, 'restaurant');
  assert.equal(await code(updateClaim(store, ann, a.id, { kind: 'winner' })), 'bad_kind');
  await updateClaim(store, ann, a.id, { visibility: 'removed' });
  assert.equal(await code(updateClaim(store, ann, a.id, { visibility: 'public' })), 'removed');
  assert.equal(await code(requestReread(store, ann, a.id)), 'removed');
});

test('a new reading can be asked for once every seven days', async () => {
  const store = memoryStore();
  const a = await startClaim(store, ann, 'acme.com');
  await verifyClaim(store, ann, a.id, pass);
  const t0 = Date.parse('2026-12-06T10:00:00Z');
  const r = await requestReread(store, ann, a.id, { now: t0 });
  assert.equal(r.status, 'queued');
  assert.equal(r.host, 'acme.com');
  assert.equal(await code(requestReread(store, ann, a.id, { now: t0 + 6 * 86400000 })), 'too_soon');
  assert.equal(publicClaim(a, { lastReread: r.requested_at, now: t0 + 86400000 }).reread.allowedAt, '2026-12-13T10:00:00.000Z');
  await requestReread(store, ann, a.id, { now: t0 + REREAD_EVERY_DAYS * 86400000 });
  assert.equal(store.rereads.length, 2);
});

test('the badge shows the live rank, or "not ranked"', () => {
  const svg = awardsBadge({ rank: 3, of: 27, tied: false, value: 93.5 });
  assert.match(svg, /^<svg /);
  assert.ok(svg.includes('#3 of 27 · 93.5'));
  assert.ok(awardsBadge({ rank: 14, of: 27, tied: true, value: 85 }).includes('#14 tied of 27 · 85'));
  assert.ok(awardsBadge(null).includes('not ranked'));
});

test('the certificate carries the name, rank, score and date, escaped', () => {
  const svg = certificateSvg({ name: 'A&B <Co>', host: 'ab.com', overall: 91.2, rank: 2, of: 27, tied: false, kind: 'Shops', league: 'Small', honours: ['Best type'], palette: ['#ff0000', '#00ff00'], readAt: '25 June 2026', methodVersion: '1.0' });
  assert.ok(svg.includes('A&amp;B &lt;Co&gt;'));
  assert.ok(!svg.includes('<Co>'));
  for (const s of ['Ranked 2 of 27', '91.2', 'Best type', '25 June 2026', 'METHOD 1.0', 'width="1200" height="630"']) assert.ok(svg.includes(s), s);
});

test('the migration matches the code: kinds, visibility, proof methods, token shape', () => {
  const sql = readFileSync(join(import.meta.dirname, '..', 'supabase', 'migrations', '20261206000000_awards.sql'), 'utf8');
  for (const k of KIND_IDS) assert.ok(sql.includes(`'${k}'`), `kind ${k}`);
  for (const v of VISIBILITY) assert.ok(sql.includes(`'${v}'`), `visibility ${v}`);
  for (const via of ['meta', 'dns']) assert.ok(sql.includes(`'${via}'`), via);
  for (const t of ['award_claims', 'award_reread_requests', 'award_reads']) assert.match(sql, new RegExp(`alter table public\\.${t}\\s+enable row level security`), t);
  assert.ok(sql.includes("'^[0-9a-f]{32}$'"));
  assert.match(sql, /unique index award_claims_one_owner on public\.award_claims \(host\) where verified_at is not null/);
});
