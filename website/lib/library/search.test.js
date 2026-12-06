// The describe-it search: loose descriptions, in the words people use, must
// find the thing. Each line is something a person might type and the item
// that has to be among the first two results.

import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_ITEMS } from './catalog.js';
import { buildIndex, search, stem, terms, ALIASES } from './search.js';

const index = buildIndex(ALL_ITEMS.map((s) => ({ slug: s.slug, name: s.name, kind: s.kind, group: s.group, summary: s.summary })));

const CASES = [
  ['the thingy that slides up from the bottom on phones', 'motion-bottom-sheet'],
  ['fancy text that shows up line by line slowly', 'motion-line-reveal'],
  ['spinny loading thing', 'motion-spinner'],
  ['stars moving background', 'warp-tunnel'],
  ['a popup that asks are you sure', 'dialog'],
  ['little message bottom corner saved', 'toast'],
  ['login screen for my app', 'mobile-sign-in'],
  ['bouncy toggle', 'motion-switch'],
  ['image that zooms slowly when i hover', 'motion-zoom-card'],
  ['page changes like cards stacking', 'motion-stack-transition'],
  ['smooth scrolling like those award sites', 'motion-smooth-scroll'],
  ['tooltop', 'tooltip'],
  ['numbers that count up', 'counting-number'],
  ['wiggle when password is wrong', 'motion-error-shake'],
  ['pictures that move slower when u scroll', 'motion-parallax'],
  ['burger menu fullscreen', 'motion-menu-overlay'],
  ['carousell of cards', 'card-carousel'],
  ['drag stuff to reorder', 'motion-drag-reorder'],
  ['accordian faq', 'accordion'],
  ['make the button fill with color on hover', 'motion-fill-button'],
  ['pricing', 'pricing-table'],
  ['banking app', 'mobile-money-home'],
  ['dashboard with graphs', 'chart-card'],
  ['confetti', 'click-burst'],
  ['dropdown u can type in', 'combobox'],
  ['matrix', 'character-rain'],
  ['otp', 'mobile-verify-code'],
];

test('a loose description finds the item, in the first two results', () => {
  const missed = [];
  for (const [query, slug] of CASES) {
    const top = search(index, query, 2).map((r) => r.item.slug);
    if (!top.includes(slug)) missed.push(`"${query}" gave ${top.join(', ') || 'nothing'}, wanted ${slug}`);
  }
  assert.deepEqual(missed, []);
});

test('filler alone finds nothing, and nonsense does not crash', () => {
  assert.deepEqual(search(index, 'i want like a thing please'), []);
  assert.deepEqual(search(index, ''), []);
  assert.ok(Array.isArray(search(index, 'zzqxj %%% 12')));
});

test('stemming folds the endings people use', () => {
  assert.equal(stem('sliding'), stem('slides'));
  assert.equal(stem('spinny'), stem('spin'));
  assert.deepEqual(terms('I want the buttons'), ['button']);
});

test('every alias belongs to an item that exists', () => {
  const slugs = new Set(ALL_ITEMS.map((s) => s.slug));
  assert.deepEqual(Object.keys(ALIASES).filter((k) => !slugs.has(k)), []);
});

test('a search over the whole library takes a few milliseconds', () => {
  const began = performance.now();
  for (const [query] of CASES) search(index, query);
  assert.ok((performance.now() - began) / CASES.length < 30);
});
