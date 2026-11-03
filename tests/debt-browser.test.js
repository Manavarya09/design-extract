// Design Debt's browser read: CSS that only exists after scripts run.
// airbnb.com answers plain HTTP with a form that redirects in the browser,
// and CSS-in-JS libraries insert rules through the CSSOM, leaving <style>
// tags empty. Over plain HTTP both look like "no stylesheets".

import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { debtFor } from '../src/debt/index.js';

const PAGE = `<!doctype html><html><head><title>CSS in JS</title><style id="sc"></style></head><body>
<div class="a">Hello</div>
<script>
  const sheet = document.getElementById('sc').sheet;
  const rules = [
    ':root { --brand: #ff385c; --space-4: 16px; }',
    '.a { color: #222222; padding: 16px; margin: 24px; border-radius: 8px; font-size: 14px; }',
    '.b { color: #222; background: var(--brand); padding: var(--space-4); }',
    '.c { color: #717171; padding: 15px 16px; font-size: 14px; }',
  ];
  for (const r of rules) sheet.insertRule(r, sheet.cssRules.length);
  ${'/* padding so the page is not tiny */ '.repeat(10)}
</script></body></html>`;

function serve() {
  const server = http.createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(PAGE); });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

test('debt: plain HTTP finds no CSS on a CSS-in-JS page; the browser read does', async (t) => {
  const server = await serve();
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  await assert.rejects(() => debtFor(url), /No stylesheets/);
  let result;
  try {
    result = await debtFor(url, { browser: 'auto' });
  } catch (err) {
    if (/Executable doesn't exist|browserType\.launch/i.test(String(err?.message))) { t.skip('Chromium is not available here'); return; }
    throw err;
  }
  assert.equal(result.browser, true);
  assert.ok(result.report.score != null);
  assert.ok(result.report.categories.spacing.hardcoded >= 3);
  assert.ok(result.report.categories.color.tokenised >= 1);
});
