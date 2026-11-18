import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scanHref, prefillFrom } from './scan-link.js';

test('the scan link opens the free scan with the site filled in', () => {
  assert.equal(scanHref('stripe.com'), 'https://app.designlang.app/scan?url=stripe.com');
  assert.equal(scanHref('a.b/c d'), 'https://app.designlang.app/scan?url=a.b%2Fc%20d');
  assert.equal(scanHref(''), 'https://app.designlang.app/scan');
  assert.equal(scanHref(null), 'https://app.designlang.app/scan');
});

test('the scan page takes a site from ?url=, but never alongside a result id', () => {
  assert.equal(prefillFrom('?url=stripe.com'), 'stripe.com');
  assert.equal(prefillFrom('?url=stripe.com&id=abc'), '');
  assert.equal(prefillFrom(''), '');
  assert.equal(prefillFrom('?url=' + 'x'.repeat(400)).length <= 200, true);
});
