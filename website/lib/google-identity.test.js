import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  BUTTON_MAX_WIDTH, BUTTON_MIN_WIDTH, afterSignIn, buttonTheme, buttonWidth, makeNonce, sha256Hex,
} from './google-identity.js';

test('sha256Hex is lowercase hex SHA-256, the form Supabase compares against', async () => {
  assert.equal(await sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(await sha256Hex(''), createHash('sha256').update('').digest('hex'));
});

test('makeNonce gives a raw value and its hash, new each time', async () => {
  const a = await makeNonce();
  const b = await makeNonce();
  assert.match(a.hashed, /^[0-9a-f]{64}$/);
  assert.equal(a.hashed, createHash('sha256').update(a.raw).digest('hex'));
  assert.ok(a.raw.length >= 43);
  assert.notEqual(a.raw, b.raw);
  assert.notEqual(a.hashed, b.hashed);
});

test('buttonWidth fits the dialog and stays inside what GIS accepts', () => {
  assert.equal(buttonWidth(364), 364);
  assert.equal(buttonWidth(318.6), 318);
  assert.equal(buttonWidth(900), BUTTON_MAX_WIDTH);
  assert.equal(buttonWidth(120), BUTTON_MIN_WIDTH);
  assert.equal(buttonWidth(0), BUTTON_MAX_WIDTH);
  assert.equal(buttonWidth(undefined), BUTTON_MAX_WIDTH);
});

test('buttonTheme is black in the dark look and outlined in the light one', () => {
  assert.equal(buttonTheme('light'), 'outline');
  assert.equal(buttonTheme('dark'), 'filled_black');
  assert.equal(buttonTheme(undefined), 'filled_black');
});

test('afterSignIn on the marketing site goes to the library with the brand form open', () => {
  const next = afterSignIn('https://designlang.app/library');
  assert.equal(next.action, 'go');
  assert.equal(next.url, 'https://designlang.app/library?brand=add');
});

test('afterSignIn stays on the page when asked to, or on /pricing', () => {
  assert.deepEqual(afterSignIn('https://designlang.app/library?q=nav', { stay: true }), { action: 'stay', url: 'https://designlang.app/library?q=nav' });
  assert.equal(afterSignIn('https://designlang.app/pricing').action, 'stay');
  assert.equal(afterSignIn('https://designlang.app/library#hero', { stay: true }).action, 'stay');
});

test('afterSignIn stays on the page on localhost and inside the app', () => {
  assert.equal(afterSignIn('http://localhost:3000/library#top').action, 'stay');
  assert.equal(afterSignIn('https://app.designlang.app/dashboard').action, 'stay');
});

test('afterSignIn on www moves to the bare host', () => {
  assert.deepEqual(afterSignIn('https://www.designlang.app/pricing'), { action: 'go', url: 'https://designlang.app/pricing' });
});
