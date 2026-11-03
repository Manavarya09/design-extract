// Refunds and refusals: a run on a private, loopback or nonexistent address is
// refused before it spends anything, or handed back when the read fails.
import { test, expect } from '@playwright/test';
import { api, credits, signIn, watchErrors } from './helpers.mjs';

const BAD = ['http://127.0.0.1/', 'http://localhost:3000/', 'http://169.254.169.254/latest/meta-data/', 'http://10.0.0.1/', 'https://designlang-e2e-does-not-exist.invalid/'];

async function readNdjson(res) {
  const text = typeof res.body === 'string' ? res.body : JSON.stringify(res.body);
  return text.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

test('live reads of blocked or unreachable addresses cost nothing', async () => {
  test.setTimeout(4 * 60_000);
  const before = await credits('pro');
  for (const url of BAD) {
    const res = await api('pro', '/api/extract', { method: 'POST', json: { url } });
    if (res.status === 200) {
      // A stream that started must end in an error, and be refunded.
      const events = await readNdjson(res);
      expect(events.some((e) => e.type === 'error'), `${url}: ${JSON.stringify(events.slice(-2))}`).toBe(true);
    } else {
      expect(res.status, `${url}: ${JSON.stringify(res.body)}`).toBeGreaterThanOrEqual(400);
    }
  }
  expect(await credits('pro')).toEqual(before);
});

test('paid tools refuse blocked addresses and leave credits untouched', async () => {
  test.setTimeout(4 * 60_000);
  const before = await credits('pro');
  for (const url of BAD) {
    for (const [path, json] of [
      ['/api/fonts', { url }],
      ['/api/debt/scan', { url }],
      ['/api/vault/projects', { name: 'bad', root_url: url }],
      ['/api/monitors', { url, interval_hours: 24, project_name: 'bad' }],
      ['/api/timemachine/plan', { url }],
    ]) {
      const res = await api('pro', path, { method: 'POST', json });
      expect(res.status, `${path} ${url}: ${JSON.stringify(res.body)}`).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    }
  }
  expect(await credits('pro')).toEqual(before);
});

test('the page says why, without a crash', async ({ page }) => {
  const errs = watchErrors(page);
  await signIn(page, 'pro');
  const before = await credits('pro');
  await page.goto('/watch');
  await page.getByLabel('Website URL to read').fill('127.0.0.1');
  await page.getByRole('button', { name: 'Read site' }).click();
  await expect(page.locator('.thtr-note')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.thtr-note')).not.toBeEmpty();
  await page.getByLabel('Website URL to read').fill('designlang-e2e-does-not-exist.invalid');
  await page.getByRole('button', { name: 'Read site' }).click();
  await expect(page.locator('.thtr-note')).toBeVisible({ timeout: 90_000 });
  expect(await credits('pro')).toEqual(before);
  errs.check();
});
