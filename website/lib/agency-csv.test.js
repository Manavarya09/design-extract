import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseUrlList, parseCsvRows, MAX_BULK_URLS } from './agency/csv.js';

test('one URL per line', () => {
  const r = parseUrlList('https://a.com\nb.com/pricing\r\n\r\n  c.com  \n');
  assert.deepEqual(r.urls, ['https://a.com', 'b.com/pricing', 'c.com']);
  assert.equal(r.errors.length, 0);
});

test('a CSV with a header picks the url column', () => {
  const r = parseUrlList('name,website,notes\nAcme,https://acme.com,"big, important"\nBeta,beta.io,\n');
  assert.deepEqual(r.urls, ['https://acme.com', 'beta.io']);
});

test('a single-column CSV with a header skips the header', () => {
  assert.deepEqual(parseUrlList('url\na.com\nb.com').urls, ['a.com', 'b.com']);
});

test('without a header the first column is used', () => {
  assert.deepEqual(parseUrlList('a.com,Acme\nb.com,Beta').urls, ['a.com', 'b.com']);
});

test('quoted fields, doubled quotes and a BOM', () => {
  assert.deepEqual(parseCsvRows('﻿"a,b","say ""hi"""\n1,2'), [['a,b', 'say "hi"'], ['1', '2']]);
});

test('duplicates are dropped and counted, ignoring scheme and trailing slash', () => {
  const r = parseUrlList('https://a.com/\nA.com\nhttp://a.com\nb.com');
  assert.deepEqual(r.urls, ['https://a.com/', 'b.com']);
  assert.equal(r.duplicates, 2);
});

test('more than 100 URLs are cut and flagged', () => {
  const text = Array.from({ length: 130 }, (_, i) => `site${i}.com`).join('\n');
  const r = parseUrlList(text);
  assert.equal(r.urls.length, MAX_BULK_URLS);
  assert.equal(r.truncated, true);
});

test('values with spaces are reported, not queued', () => {
  const r = parseUrlList('good.com\nnot a url\n');
  assert.deepEqual(r.urls, ['good.com']);
  assert.equal(r.errors.length, 1);
  assert.equal(r.errors[0].value, 'not a url');
});

test('empty input gives nothing', () => {
  assert.deepEqual(parseUrlList('').urls, []);
  assert.deepEqual(parseUrlList('\n\n').urls, []);
});
