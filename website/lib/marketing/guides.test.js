// How-to guides: shape, unique metadata and copy rules.
// Run: node --test lib/marketing/guides.test.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { GUIDES, getGuide } from './guides.js';

const BLOCK_TYPES = new Set(['p', 'h2', 'h3', 'ul', 'ol', 'code', 'callout', 'table']);

test('five public guides with unique slugs, titles and descriptions', () => {
  assert.equal(GUIDES.length, 5);
  for (const key of ['slug', 'title', 'metaTitle', 'description', 'keyword', 'definition']) {
    const values = GUIDES.map((g) => g[key]);
    assert.equal(new Set(values).size, values.length, key);
  }
  assert.equal(getGuide('design-system-audit').slug, 'design-system-audit');
  assert.equal(getGuide('nope'), null);
});

test('meta titles and descriptions fit search result lengths', () => {
  for (const g of GUIDES) {
    assert.ok(g.metaTitle.length >= 30 && g.metaTitle.length <= 60, `${g.slug} title ${g.metaTitle.length}`);
    assert.ok(g.description.length >= 70 && g.description.length <= 160, `${g.slug} description ${g.description.length}`);
    assert.match(g.updated, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(g.totalTime, /^PT\d+[MS]$/);
  }
});

test('every block is a known type and every guide shows real code', () => {
  for (const g of GUIDES) {
    for (const b of g.blocks) assert.ok(BLOCK_TYPES.has(b[0]), `${g.slug}: ${b[0]}`);
    assert.ok(g.blocks.some((b) => b[0] === 'code'), g.slug);
  }
});

test('steps are plain text and there are at least three', () => {
  for (const g of GUIDES) {
    assert.ok(g.steps.length >= 3, g.slug);
    for (const s of g.steps) {
      assert.ok(s.name && s.text, g.slug);
      assert.doesNotMatch(s.text, /`|\]\(/, `${g.slug}: ${s.name}`);
    }
  }
});

test('related links and inline links stay on the site', () => {
  for (const g of GUIDES) {
    assert.ok(g.related.length >= 3, g.slug);
    for (const r of g.related) assert.ok(r.href.startsWith('/'), `${g.slug}: ${r.href}`);
    for (const m of JSON.stringify(g.blocks).matchAll(/\]\(([^)]+)\)/g)) assert.ok(m[1].startsWith('/'), `${g.slug}: ${m[1]}`);
  }
});

test('copy rules: no gradient words, no all-caps headings, no emoji', () => {
  const text = JSON.stringify(GUIDES);
  assert.doesNotMatch(text, /gradient/i);
  assert.doesNotMatch(text, /\p{Extended_Pictographic}/u);
  for (const g of GUIDES) {
    for (const b of g.blocks.filter((x) => x[0] === 'h2' || x[0] === 'h3')) assert.notEqual(b[1], b[1].toUpperCase(), `${g.slug}: ${b[1]}`);
  }
});
