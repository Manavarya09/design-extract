// Agency: a white-label client report behind a password, a bulk batch run by
// the worker, and the public API with a dla_ key.
import { test, expect } from '@playwright/test';
import { api, db, signIn, shot, watchErrors, BASE } from './helpers.mjs';

test.describe.configure({ mode: 'serial' });

let ws;
let project;
const wsRuns = async () => (await db(`runs?workspace_id=eq.${ws}&select=units`)).reduce((n, r) => n + r.units, 0);

test.beforeAll(async () => {
  test.setTimeout(3 * 60_000);
  [{ id: ws }] = await db('workspaces?name=eq.E2E%20Agency&select=id');
  const made = await api('agency', '/api/vault/projects', { method: 'POST', json: { name: 'Linear', root_url: 'https://linear.app', workspace_id: ws } });
  expect(made.status, JSON.stringify(made.body)).toBe(201);
  project = made.body.id;
  const run = await api('agency', `/api/vault/projects/${project}/rerun`, { method: 'POST', json: {} });
  expect(run.status, JSON.stringify(run.body)).toBe(201);
});

test('white-label report: brand it, share it with a password, the client sees the brand and not designlang', async ({ page, browser }) => {
  const errs = watchErrors(page);
  const brand = await api('agency', '/api/agency/brand', { method: 'PUT', json: { name: 'Acme Studio', primary_color: '#5b3df5', accent_color: '#d4f25a', footer: 'hello@acme.studio', show_credit: false } });
  expect(brand.status, JSON.stringify(brand.body)).toBeLessThan(300);
  const report = await api('agency', '/api/agency/reports', { method: 'POST', json: { project_id: project, title: 'Linear design audit', client_name: 'Linear' } });
  expect(report.status, JSON.stringify(report.body)).toBeLessThan(300);
  const reportId = report.body.report?.id || report.body.id;
  const pw = 'client-pass-1234';
  const link = await api('agency', `/api/agency/reports/${reportId}/links`, { method: 'POST', json: { password: pw, expires_in_days: 7 } });
  expect(link.status, JSON.stringify(link.body)).toBeLessThan(300);
  const url = link.body.url || link.body.link;
  expect(url).toMatch(/\/r\//);

  await signIn(page, 'agency');
  await page.goto('/agency');
  await expect(page.getByRole('textbox', { name: 'Agency name' })).toHaveValue('Acme Studio');
  await shot(page, 'agency-01-brand');
  await page.goto('/reports');
  await expect(page.getByText('Linear design audit').first()).toBeVisible();
  await shot(page, 'agency-02-reports');

  const client = await browser.newPage();
  const path = new URL(url).pathname;
  await client.goto(`${BASE}${path}`);
  await client.locator('input[type=password]').fill('wrong-one');
  await client.keyboard.press('Enter');
  await expect(client.locator('input[type=password]')).toBeVisible();
  await client.locator('input[type=password]').fill(pw);
  await client.keyboard.press('Enter');
  await expect(client.locator('body')).toContainText('Acme Studio', { timeout: 30_000 });
  await expect(client.locator('body')).not.toContainText('designlang');
  await shot(client, 'agency-03-client-report');
  await client.close();
  errs.check();
});

test('bulk: two sites run on the worker and spend one credit each', async ({ page }) => {
  test.setTimeout(6 * 60_000);
  const before = await wsRuns();
  const res = await api('agency', '/api/agency/bulk', { method: 'POST', json: { urls: ['https://notion.so', 'https://github.com'], label: 'e2e batch' } });
  expect(res.status, JSON.stringify(res.body)).toBeLessThan(300);
  const batch = res.body.batch_id;
  await expect.poll(async () => {
    const jobs = await db(`bulk_jobs?batch_id=eq.${batch}&select=status`);
    return jobs.length && jobs.every((j) => /done|failed|cancelled/.test(j.status)) ? jobs.map((j) => j.status).sort().join(',') : 'running';
  }, { timeout: 5 * 60_000, intervals: [5000] }).toBe('done,done');
  expect(await wsRuns()).toBe(before + 2);
  await signIn(page, 'agency');
  await page.goto('/bulk');
  await expect(page.getByText('e2e batch').first()).toBeVisible();
  await shot(page, 'agency-04-bulk');
});

test('API v1 with a dla_ key: list projects, read a site', async () => {
  test.setTimeout(3 * 60_000);
  const made = await api('agency', '/api/agency/keys', { method: 'POST', json: { label: 'e2e' } });
  expect(made.status, JSON.stringify(made.body)).toBeLessThan(300);
  const key = made.body.key || made.body.secret;
  expect(key).toMatch(/^dla_/);
  const headers = { authorization: `Bearer ${key}` };
  const list = await api(null, '/api/v1/projects', { headers });
  expect(list.status).toBe(200);
  expect(JSON.stringify(list.body)).toContain(project);
  expect((await api(null, '/api/v1/projects', { headers: { authorization: 'Bearer dla_wrong' } })).status).toBe(401);
  const before = await wsRuns();
  // A page from another site can't be filed under this project.
  const wrong = await api(null, '/api/v1/extract', { method: 'POST', headers, json: { url: 'https://vercel.com', project_id: project } });
  expect(wrong.body.code).toBe('wrong_site');
  const read = await api(null, '/api/v1/extract', { method: 'POST', headers, json: { url: 'https://linear.app/pricing', project_id: project } });
  expect(read.status, JSON.stringify(read.body).slice(0, 300)).toBeLessThan(300);
  expect(JSON.stringify(read.body)).toMatch(/#[0-9a-f]{6}/i);
  expect(await wsRuns()).toBe(before + 1);
});
