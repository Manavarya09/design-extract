import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowedSlugs, availablePages, isSlug, isToken, parseRef, RESERVED_SLUGS, slugFromHost } from './dssite/refs.js';
import { newSiteToken } from './dssite/tokens.js';
import { brandProblem, DEFAULT_ACCENT, normalizeBrand } from './dssite/brand.js';
import { docOf } from './dssite/test-fixture.js';

test('site tokens are unguessable and have the d_ shape', () => {
  const a = newSiteToken();
  assert.match(a, /^d_[A-Za-z0-9_-]{22}$/);
  assert.notEqual(a, newSiteToken());
  assert.ok(isToken(a));
});

test('a changelog token is not a docs token, and neither is a slug', () => {
  assert.equal(isToken('u_AAAAAAAAAAAAAAAAAAAAAA'), false);
  assert.equal(isToken('d_short'), false);
  assert.equal(isToken('d_AAAAAAAAAAAAAAAAAAAAAA!'), false);
  assert.equal(parseRef('u_AAAAAAAAAAAAAAAAAAAAAA'), null);
});

test('refs parse into token or slug, and nothing else', () => {
  const t = newSiteToken();
  assert.deepEqual(parseRef(t), { by: 'token', value: t });
  assert.deepEqual(parseRef('stripe-com'), { by: 'slug', value: 'stripe-com' });
  for (const bad of ['', 'A', 'Stripe', '-ab', 'ab-', 'a_b', 'a'.repeat(41), '../etc', 'a/b', null, undefined]) {
    assert.equal(parseRef(bad), null, String(bad));
  }
});

test('reserved names cannot be slugs', () => {
  for (const name of RESERVED_SLUGS) assert.equal(isSlug(name), false, name);
  assert.equal(isSlug('view'), false);
  assert.equal(isSlug('manage'), false);
});

test('a slug can only come from the verified host, one to one', () => {
  assert.deepEqual(allowedSlugs('stripe.com'), ['stripe-com']);
  assert.deepEqual(allowedSlugs('www.stripe.com'), ['www-stripe-com']);
  assert.notDeepEqual(allowedSlugs('stripe.com'), allowedSlugs('stripe.io'));
  // a hyphen and a dot never collide
  assert.notEqual(slugFromHost('a-b.com'), slugFromHost('a.b.com'));
  // hosts that cannot encode to a valid slug get none
  assert.deepEqual(allowedSlugs('localhost'), []);
  assert.deepEqual(allowedSlugs(`${'a'.repeat(50)}.com`), []);
  assert.deepEqual(allowedSlugs(''), []);
});

test('icons, voice and the changelog pages exist only when there is something to show', () => {
  const full = docOf('#8a4fe0');
  const ids = (doc, changes = 0) => availablePages(doc, { changes }).map((p) => p.id);
  assert.deepEqual(ids(full, 1), ['overview', 'colors', 'typography', 'spacing', 'shape', 'motion', 'components', 'icons', 'voice', 'changelog', 'downloads']);
  const bare = docOf('#8a4fe0', { extras: {} });
  assert.deepEqual(ids(bare, 0), ['overview', 'colors', 'typography', 'spacing', 'shape', 'motion', 'components', 'downloads']);
});

test('brand: defaults, clean values, and clear problems', () => {
  assert.equal(normalizeBrand(null).accent, DEFAULT_ACCENT);
  assert.equal(normalizeBrand({ accent: 'red' }).accent, DEFAULT_ACCENT);
  assert.equal(normalizeBrand({ accent: '#ABCDEF' }).accent, '#abcdef');
  assert.equal(normalizeBrand({ mode: 'neon' }).mode, 'system');
  assert.equal(normalizeBrand({ brand_name: '<b>Acme</b>' }).brand_name, 'bAcme/b');
  assert.equal(brandProblem({ accent: 'red' }) !== null, true);
  assert.equal(brandProblem({ mode: 'neon' }) !== null, true);
  assert.equal(brandProblem({ tagline: 'x'.repeat(121) }) !== null, true);
  assert.equal(brandProblem({ accent: '#8a4fe0', mode: 'dark', brand_name: 'Acme' }), null);
});
