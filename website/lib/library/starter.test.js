// "Build my library": the recipes name real items, and any set of answers
// gives a usable list.

import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_ITEMS } from './catalog.js';
import { buildIndex } from './search.js';
import { QUESTIONS, RECIPE_SLUGS, LIMIT, pickLibrary, projectBrief, libraryName } from './starter.js';

const slugs = new Set(ALL_ITEMS.map((s) => s.slug));
const bySlug = new Map(ALL_ITEMS.map((s) => [s.slug, s]));
const index = buildIndex(ALL_ITEMS);
const keys = (k) => QUESTIONS.find((q) => q.key === k).options.map((o) => o.key);

test('every item a recipe names is in the library', () => {
  assert.deepEqual(RECIPE_SLUGS.filter((s) => !slugs.has(s)), []);
});

test('every combination of answers gives between 8 and 30 different items, each with a reason', () => {
  for (const building of keys('building')) for (const field of keys('field')) for (const feel of keys('feel')) for (const needs of [[], ['accounts'], keys('needs')]) {
    const picks = pickLibrary({ building, field, feel, needs }, index);
    const where = `${building}/${field}/${feel}/${needs.length}`;
    assert.ok(picks.length >= 8 && picks.length <= LIMIT, `${where}: ${picks.length}`);
    assert.equal(new Set(picks.map((p) => p.slug)).size, picks.length, where);
    assert.ok(picks.every((p) => slugs.has(p.slug) && p.why.length > 4), where);
  }
});

test('a mobile app gets screens, a marketing site gets none', () => {
  const app = pickLibrary({ building: 'app', field: 'finance', feel: 'quick', needs: ['accounts'] }, index).map((p) => bySlug.get(p.slug));
  assert.ok(app.filter((s) => s.kind === 'app').length >= 8);
  assert.ok(!app.some((s) => s.kind === 'section'));
  const site = pickLibrary({ building: 'site', field: 'tools', feel: 'cinematic', needs: ['landing', 'payments'] }, index).map((p) => bySlug.get(p.slug));
  assert.ok(!site.some((s) => s.kind === 'app'));
  assert.ok(site.some((s) => s.slug === 'pricing-table'));
});

test('what the person types in their own words is added', () => {
  const picks = pickLibrary({ building: 'site', field: 'other', feel: 'still', needs: [], words: 'numbers that count up' }, index);
  assert.ok(picks.some((p) => p.slug === 'counting-number' && /described/.test(p.why)));
});

test('the brief names the project and lists every piece in order', () => {
  const answers = { building: 'app', field: 'finance', feel: 'quick', needs: [], words: 'a "calm" bank' };
  const items = pickLibrary(answers, index).map((p) => bySlug.get(p.slug));
  const brief = projectBrief(answers, items);
  assert.match(brief, /a mobile app, in money and banking/);
  assert.match(brief, /a 'calm' bank/);
  items.forEach((s, i) => assert.ok(brief.includes(`${i + 1}. ${s.name}`)));
  assert.ok(!/—/.test(brief));
  assert.equal(libraryName(answers), 'Money and banking: mobile app library');
});
