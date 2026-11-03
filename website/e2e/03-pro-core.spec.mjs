// Pro, the core flow: read a real site live, save it as a project, open every
// tab of the project page with real data, run each paid action and check the
// credits it spends, what it shows, and that its downloads hold what they say.
import { test, expect } from '@playwright/test';
import JSZip from 'jszip';
import { readFileSync } from 'node:fs';
import { credits, signIn, shot, watchErrors, db } from './helpers.mjs';

test.describe.configure({ mode: 'serial' });

let page;
let errs;
let projectUrl;
const used = async () => (await credits('pro')).credits_used;

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  errs = watchErrors(page);
  await signIn(page, 'pro');
});
test.afterAll(async () => { errs.check(); await page.close(); });

async function readDownload(trigger) {
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 120_000 }), trigger()]);
  return { name: download.suggestedFilename(), body: readFileSync(await download.path()) };
}

async function tab(name) {
  await page.getByRole('tab', { name, exact: true }).click();
  await expect(page.getByRole('tab', { name, exact: true })).toHaveAttribute('aria-selected', 'true');
}

test('read stripe.com live and save it as a project (1 credit, saving is free)', async () => {
  const before = await used();
  await page.goto('/watch');
  // A paying account isn't asked to buy Pro.
  await expect(page.locator('header .nav-cta')).toHaveCount(0);
  await page.getByLabel('Website URL to read').fill('stripe.com');
  await page.getByRole('button', { name: 'Read site' }).click();
  await expect(page.getByRole('button', { name: 'Save as a project' })).toBeVisible({ timeout: 180_000 });
  await expect(page.getByText(/Everything designlang read from stripe\.com/)).toBeVisible();
  expect(await used()).toBe(before + 1);
  await shot(page, 'pro-01-watch-read');

  await page.getByRole('button', { name: 'Save as a project' }).click();
  await page.getByRole('link', { name: 'Saved. Open the project' }).click();
  await expect(page.locator('#vt-cur')).toBeVisible();
  expect(await used()).toBe(before + 1);
  projectUrl = page.url();
});

test('Overview: screenshot, palette, type, spacing and exports with real data', async () => {
  await expect(page.locator('.vt-shot')).toBeVisible();
  expect(await page.locator('.vt-shot').evaluate((img) => img.naturalWidth)).toBeGreaterThan(200);
  const swatches = page.locator('.vt-palette .vt-swatch-cell');
  expect(await swatches.count()).toBeGreaterThan(3);
  await expect(page.getByText(/Base unit \d+px/)).toBeVisible();
  await expect(page.locator('.vt-type-specimen').first()).toBeVisible();
  await shot(page, 'pro-02-overview');

  const tokens = await readDownload(() => page.getByRole('button', { name: 'DTCG tokens' }).click());
  expect(tokens.name).toBe('design-tokens.json');
  const json = JSON.parse(tokens.body.toString('utf8'));
  expect(JSON.stringify(json)).toContain('"$value"');
  const css = await readDownload(() => page.getByRole('button', { name: 'CSS variables' }).click());
  expect(css.body.toString('utf8')).toMatch(/--[\w-]+:\s*#[0-9a-f]{3,8}/i);
  const md = await readDownload(() => page.getByRole('button', { name: 'DESIGN.md' }).click());
  expect(md.body.toString('utf8')).toContain('stripe');
});

test('Stack tab lists detected technologies', async () => {
  await tab('Stack');
  await expect(page.getByText(/\d+ technolog(y|ies)/)).toBeVisible();
  await expect(page.getByText('Evidence').first()).toBeVisible();
  await shot(page, 'pro-03-stack');
});

test('Robustness: the matrix costs 3 credits and fills every thumbnail', async () => {
  test.setTimeout(5 * 60_000);
  await tab('Robustness');
  const before = await used();
  await page.getByRole('button', { name: 'Run the matrix (3 credits)' }).click();
  await expect(page.getByText(/Scored \d+\/100 across \d+ conditions/)).toBeVisible({ timeout: 4 * 60_000 });
  expect(await used()).toBe(before + 3);
  await expect(page.getByText('/100', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Conditions' })).toBeVisible();
  // Every condition that ran has its picture (none "expired" on a fresh run).
  await expect(page.locator('.rb-img').first()).toBeVisible();
  await expect(page.getByText('No picture. It may have expired.')).toHaveCount(0);
  await shot(page, 'pro-04-robustness');
});

test('Fonts: a check costs 1 credit and shows the report, which stays open on return', async () => {
  test.setTimeout(3 * 60_000);
  await tab('Fonts');
  const before = await used();
  await page.getByRole('button', { name: 'Check fonts (1 credit)' }).click();
  await expect(page.getByText(/web font famil(y|ies)/)).toBeVisible({ timeout: 120_000 });
  expect(await used()).toBe(before + 1);
  await expect(page.getByRole('heading', { name: 'Saved reports' })).toBeVisible();
  await shot(page, 'pro-05-fonts');
  await page.reload();
  await tab('Fonts');
  await expect(page.getByText(/web font famil(y|ies)/)).toBeVisible();
});

test('Assets: the pack costs 2 credits, and the ZIP holds the icons and the manifest', async () => {
  test.setTimeout(4 * 60_000);
  await tab('Assets');
  const before = await used();
  await page.getByRole('button', { name: /Build asset pack/ }).click();
  await expect(page.getByRole('button', { name: 'Download ZIP' })).toBeVisible({ timeout: 180_000 });
  expect(await used()).toBe(before + 2);
  await expect(page.getByText(/\d+ unique from \d+ on the page/)).toBeVisible();
  await shot(page, 'pro-06-assets');
  const zip = await readDownload(() => page.getByRole('button', { name: 'Download ZIP' }).click());
  expect(zip.name).toMatch(/\.zip$/);
  const files = Object.keys((await JSZip.loadAsync(zip.body)).files);
  expect(files.some((f) => /icons\/svg\/.+\.svg$/.test(f)), files.slice(0, 20).join(', ')).toBe(true);
  expect(files.some((f) => /manifest\.json$/.test(f))).toBe(true);
});

test('Edge states and provenance: a re-read with both costs 1 + 1 + 1 and fills both tabs', async () => {
  test.setTimeout(5 * 60_000);
  await tab('Overview');
  const before = await used();
  await page.locator('label.dp-option', { hasText: 'Edge-state capture' }).locator('input').check();
  await page.locator('label.dp-option', { hasText: 'Provenance' }).locator('input').check();
  await page.getByRole('button', { name: /Read again/ }).click();
  await expect(page.locator('.vt-banner')).toContainText(/Saved a new snapshot|Nothing changed/, { timeout: 4 * 60_000 });
  const spent = (await used()) - before;
  // Parts that find nothing are refunded on their own; the read itself is 1.
  expect(spent).toBeGreaterThanOrEqual(1);
  expect(spent).toBeLessThanOrEqual(3);

  await tab('Edge states');
  await expect(page.getByText('Saved with this snapshot').first()).toBeVisible();
  await shot(page, 'pro-07-edge');
  await tab('Provenance');
  await expect(page.getByText('Top tokens').first()).toBeVisible();
  await expect(page.locator('#panel-main')).toContainText(/\.css:\d+/);
  await shot(page, 'pro-08-provenance');
});

test('Design Debt: a scan costs 1 credit and saves a score with a plan', async () => {
  test.setTimeout(3 * 60_000);
  await page.locator('a.rb-tab-link', { hasText: 'Design Debt' }).click();
  const before = await used();
  await page.getByRole('button', { name: /Score now/ }).click();
  await expect(page.getByText('Consolidation plan').first()).toBeVisible({ timeout: 120_000 });
  await expect(page.locator('main')).toContainText(/\d+ out of 100/);
  expect(await used()).toBe(before + 1);
  await shot(page, 'pro-09-debt');
  await page.goto(projectUrl);
});

test('Deep Crawl: 50 pages reserve 5 credits, the worker reads them and keeps only what it read', async () => {
  test.setTimeout(10 * 60_000);
  await page.locator('a.rb-tab-link', { hasText: 'Deep Crawl' }).click();
  const before = await used();
  await page.getByRole('button', { name: /^Start \(5 credits\)/ }).click();
  await expect.poll(used).toBe(before + 5);
  const project = new URL(projectUrl).searchParams.get('id');
  await expect.poll(async () => (await db(`deep_jobs?project_id=eq.${project}&select=status&order=created_at.desc&limit=1`))[0]?.status, { timeout: 9 * 60_000, intervals: [5000] })
    .toMatch(/done|failed/);
  const [job] = await db(`deep_jobs?project_id=eq.${project}&select=status,error,run_id&order=created_at.desc&limit=1`);
  expect(job.status, job.error || '').toBe('done');
  const [run] = await db(`runs?id=eq.${job.run_id}&select=units`);
  expect(run.units).toBeGreaterThanOrEqual(1);
  expect(run.units).toBeLessThanOrEqual(5);
  expect(await used()).toBe(before + run.units);
  await page.reload();
  await expect(page.locator('main')).toContainText(/\d+\s*pages read/, { timeout: 60_000 });
  await expect(page.getByText('Component inventory').first()).toBeVisible();
  await shot(page, 'pro-10-deep');
});

test('the account page shows the credits the database counted', async () => {
  const c = await credits('pro');
  await page.goto('/account');
  await expect(page.getByText(`${c.credits_limit - c.credits_used} of ${c.credits_limit} credits left`)).toBeVisible();
});
