// Pro, everything around a project: token system, hosted docs site, monitors
// with a worker check and a diff, Time Machine, compare, share links and the
// usage page. Runs against vercel.com and linear.app.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { api, credits, db, signIn, shot, watchErrors, BASE } from './helpers.mjs';

test.describe.configure({ mode: 'serial' });

let page;
let errs;
let project;
let home;     // snapshot of https://vercel.com/
let pricing;  // snapshot of https://vercel.com/pricing (same project)
const used = async () => (await credits('pro')).credits_used;

test.beforeAll(async ({ browser }) => {
  test.setTimeout(5 * 60_000);
  const made = await api('pro', '/api/vault/projects', { method: 'POST', json: { name: 'Vercel', root_url: 'https://vercel.com' } });
  expect(made.status).toBe(201);
  project = made.body.id;
  const a = await api('pro', `/api/vault/projects/${project}/rerun`, { method: 'POST', json: {} });
  expect(a.status, JSON.stringify(a.body)).toBe(201);
  home = a.body.snapshot.id;
  const b = await api('pro', `/api/vault/projects/${project}/rerun`, { method: 'POST', json: { url: 'https://vercel.com/pricing' } });
  expect(b.status, JSON.stringify(b.body)).toBe(201);
  pricing = b.body.snapshot.id;
  page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  errs = watchErrors(page);
  await signIn(page, 'pro');
});
test.afterAll(async () => { errs?.check(); await page?.close(); });

test('token system: build, tune, save and export, without spending credits', async () => {
  const before = await used();
  await page.goto(`/projects/system?project=${project}`);
  await page.getByRole('button', { name: 'Build system' }).click();
  await page.waitForURL(/\/projects\/system\?id=/);
  await expect(page.getByRole('heading', { name: 'Contrast matrix' })).toBeVisible();
  const slider = page.locator('.sy-control input[type=range]').first();
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  await shot(page, 'pro-11-token-system');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download' }).click()]);
  const text = readFileSync(await download.path(), 'utf8');
  expect(text.length).toBeGreaterThan(50);
  // The server export too.
  const id = new URL(page.url()).searchParams.get('id');
  const css = await api('pro', `/api/vault/systems/${id}/export?file=css/system.css`);
  expect(css.status).toBe(200);
  expect(JSON.stringify(css.body)).toMatch(/--[\w-]+/);
  expect(await used()).toBe(before);
});

test('docs site: publish, open logged out, password-protect, unlisted vs verified-domain rules', async ({ browser }) => {
  await page.goto(`/projects/docs?id=${project}`);
  await page.getByRole('button', { name: 'Publish docs site' }).click();
  await expect(page.getByRole('link', { name: 'Open site' })).toBeVisible({ timeout: 60_000 });
  await shot(page, 'pro-12-docs-manage');
  const site = (await api('pro', `/api/ds/manage?project=${project}`)).body.site;
  expect(site.token).toMatch(/^d_/);
  expect(site.listed).toBe(false);

  // Logged out, the private link works.
  const anon = await browser.newPage();
  await anon.goto(`${BASE}/ds/${site.token}`);
  await expect(anon.locator('body')).toContainText(/Colou?rs?/i, { timeout: 60_000 });
  await shot(anon, 'pro-13-docs-public');

  // A public address needs a verified domain; vercel.com is not ours.
  const listed = await api('pro', `/api/ds/manage/${site.id}`, { method: 'POST', json: { action: 'update', listed: true } });
  expect(listed.status).toBe(403);
  expect(listed.body.code).toBe('verify_required');
  const verify = await api('pro', `/api/ds/manage/${site.id}`, { method: 'POST', json: { action: 'verify' } });
  expect(verify.status).toBeGreaterThanOrEqual(400);
  expect((await api(null, '/api/ds/vercel')).status).toBe(404);

  // Password: the page asks for it, a wrong one fails, the right one opens it.
  const pw = 'e2e-docs-password';
  const set = await api('pro', `/api/ds/manage/${site.id}`, { method: 'POST', json: { action: 'update', password: pw } });
  expect(set.status).toBe(200);
  expect((await api(null, `/api/ds/${site.token}`)).body.state).toBe('locked');
  await anon.goto(`${BASE}/ds/${site.token}`);
  await expect(anon.getByText('This design system is protected')).toBeVisible();
  await anon.locator('#ds-pw').fill('wrong-password');
  await anon.keyboard.press('Enter');
  await expect(anon.locator('.ds-error')).toBeVisible();
  await anon.locator('#ds-pw').fill(pw);
  await anon.keyboard.press('Enter');
  await expect(anon.getByText('This design system is protected')).toHaveCount(0, { timeout: 30_000 });
  await expect(anon.locator('body')).toContainText(/Colou?rs?/i);
  await anon.close();
});

test('monitors: create one, the worker checks it, a change is confirmed and shows as a diff', async () => {
  test.setTimeout(6 * 60_000);
  await page.goto('/monitors');
  const made = await api('pro', '/api/monitors', { method: 'POST', json: { url: 'https://vercel.com/', interval_hours: 24, project_id: project } });
  expect(made.status, JSON.stringify(made.body)).toBe(201);
  const id = made.body.monitor?.id || made.body.id;
  // Make the stored baseline the pricing page, so the next check of the home page differs.
  await db(`monitors?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ last_snapshot_id: pricing, next_run_at: new Date().toISOString() }) });
  const before = await used();
  const checks = async () => db(`monitor_checks?monitor_id=eq.${id}&select=outcome,change_keys,drift_score&order=checked_at.desc`);
  await expect.poll(async () => (await checks()).length, { timeout: 3 * 60_000, intervals: [3000] }).toBeGreaterThan(0);
  const [first] = await checks();
  expect(first.outcome).toBe('pending');
  expect(first.change_keys.length).toBeGreaterThan(0);
  expect(await used()).toBe(before + 1);

  // The confirm runs (normally 10 minutes apart, 3 sightings in all) are free
  // and the last raises the alert. Each time, wait until the worker has written
  // the pending change, or the early run would count as a fresh first sighting.
  let latest = first;
  for (let run = 2; run <= 3 && latest.outcome === 'pending'; run++) {
    await expect.poll(async () => (await db(`monitors?id=eq.${id}&select=pending`))[0]?.pending?.sightings || 0, { timeout: 60_000 }).toBe(run - 1);
    await db(`monitors?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ next_run_at: new Date().toISOString() }) });
    await expect.poll(async () => (await checks()).length, { timeout: 3 * 60_000, intervals: [3000] }).toBe(run);
    [latest] = await checks();
  }
  expect(latest.outcome).toBe('changed');
  expect(await used()).toBe(before + 1);
  const [alert] = await db(`alerts?monitor_id=eq.${id}&select=from_snapshot,to_snapshot,severity`);
  expect(alert).toBeTruthy();

  await page.goto('/monitors');
  await expect(page.getByText('vercel.com').first()).toBeVisible();
  await expect(page.locator('.mon-last')).toContainText(/Change confirmed: \d+ changes in /);
  await expect(page.locator('.mon-last')).not.toContainText('colors.palette');
  await shot(page, 'pro-14-monitors');
  await page.goto(`/projects/diff?id=${project}&a=${alert.from_snapshot}&b=${alert.to_snapshot}`);
  await expect(page.locator('main')).toContainText(/changed|Colou?r/i, { timeout: 60_000 });
  await shot(page, 'pro-15-monitor-diff');
});

test('compare two snapshots, in the page and the API', async () => {
  const diff = await api('pro', `/api/vault/compare?a=${home}&b=${pricing}`);
  expect(diff.status).toBe(200);
  expect(diff.body).toBeTruthy();
  await page.goto(`/projects/view?id=${project}`);
  await page.getByRole('link', { name: 'Compare' }).click();
  await page.waitForURL(/\/projects\/diff/);
  await expect(page.locator('main')).not.toContainText('Something went wrong');
  await shot(page, 'pro-16-compare');
});

test('share links: a snapshot link opens logged out, and stops at once when revoked', async ({ browser }) => {
  const made = await api('pro', '/api/vault/shares', { method: 'POST', json: { kind: 'snapshot', a: home, expires: '7d' } });
  expect(made.status, JSON.stringify(made.body)).toBe(201);
  const token = made.body.token || made.body.share?.token;
  expect(token).toBeTruthy();
  expect((await api(null, `/api/share/${token}`)).status).toBe(200);
  const anon = await browser.newPage();
  await anon.goto(`${BASE}/s?t=${token}`);
  await expect(anon.locator('main')).toContainText(/vercel/i, { timeout: 60_000 });
  await shot(anon, 'pro-17-share-public');
  expect((await api('pro', `/api/vault/shares/${token}`, { method: 'DELETE' })).status).toBe(200);
  expect((await api(null, `/api/share/${token}`)).status).toBe(404);
  await anon.close();
});

test('Time Machine: plan is free, a 2-capture history costs 2 credits and finishes', async () => {
  test.setTimeout(8 * 60_000);
  const plan = await api('pro', '/api/timemachine/plan', { method: 'POST', json: { url: 'https://linear.app', max: 4, from: '2021' } });
  expect(plan.status, JSON.stringify(plan.body)).toBe(200);
  const picks = plan.body.picks.slice(0, 2).map((p) => p.ts);
  expect(picks.length).toBe(2);
  const before = await used();
  const start = await api('pro', '/api/timemachine', { method: 'POST', json: { url: 'https://linear.app', timestamps: picks } });
  expect(start.status, JSON.stringify(start.body)).toBe(201);
  expect(await used()).toBe(before + 2);
  const id = start.body.id || start.body.job?.id;
  await expect.poll(async () => (await db(`timemachine_jobs?id=eq.${id}&select=status`))[0]?.status, { timeout: 7 * 60_000, intervals: [5000] }).toMatch(/done|failed|partial/);
  const [job] = await db(`timemachine_jobs?id=eq.${id}&select=status,error`);
  expect(job.status, job.error || '').toBe('done');
  await page.goto(`/projects/history?id=${id}`);
  await expect(page.getByText('Timeline').first()).toBeVisible({ timeout: 60_000 });
  await shot(page, 'pro-18-timemachine');
});

test('usage page: the numbers match the runs table', async () => {
  const c = await credits('pro');
  const uid = (await db(`profiles?email=eq.pro@e2e.test&select=id`))[0].id;
  const runs = await db(`runs?user_id=eq.${uid}&select=units`);
  const total = runs.reduce((n, r) => n + r.units, 0);
  expect(total).toBe(c.credits_used);
  await page.goto('/account/usage');
  await expect(page.getByText(`${c.credits_used} of ${c.credits_limit} credits used`)).toBeVisible();
  await expect(page.getByRole("img", { name: `${c.credits_used} of ${c.credits_limit} credits used, ${c.credits_limit - c.credits_used} left` })).toBeVisible();
  await shot(page, 'pro-19-usage');
});
