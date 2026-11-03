// Free accounts and visitors: every Pro feature shows the right wall, with the
// branded Google and GitHub buttons when signed out, and no credit is spent.
import { test, expect } from '@playwright/test';
import { api, credits, signIn, shot, watchErrors } from './helpers.mjs';

let project;

test.beforeAll(async () => {
  const made = await api('free', '/api/vault/projects', { method: 'POST', json: { name: 'GitHub', root_url: 'https://github.com' } });
  expect(made.status).toBe(201);
  project = made.body.id;
});

async function dialogFor(page) {
  const d = page.getByRole('dialog');
  await expect(d).toBeVisible();
  return d;
}

test('signed out: a live read asks to sign in with the branded Google and GitHub buttons', async ({ page }) => {
  const errs = watchErrors(page);
  await page.goto('/watch');
  await page.getByLabel('Website URL to read').fill('stripe.com');
  await page.getByRole('button', { name: 'Read site' }).click();
  const d = await dialogFor(page);
  await expect(d.getByRole('heading')).toContainText(/Sign in/);
  const google = d.locator('.oauth-btn-google');
  const github = d.locator('.oauth-btn-github');
  await expect(google).toHaveText(/Continue with Google/);
  await expect(github).toHaveText(/Continue with GitHub/);
  // Google's own button: white, with the four-colour G.
  expect(await google.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
  expect(await google.locator('svg path').count()).toBe(4);
  await expect(d).toContainText('3 free runs');
  await shot(page, 'paywall-signed-out');
  errs.check();
});

test('free: each Pro feature shows its own wall and spends nothing', async ({ page }) => {
  test.setTimeout(4 * 60_000);
  const errs = watchErrors(page);
  const before = await credits('free');
  await signIn(page, 'free');

  // Dialogs opened by a Pro action, with the feature's own headline.
  const walls = [
    { path: `/projects/debt?id=${project}`, button: /Score now/, title: 'Design Debt history is part of Pro' },
    { path: `/projects/deep?id=${project}`, button: /^Start/, title: 'Deep Crawl is part of Pro' },
    { path: `/projects/docs?id=${project}`, button: /Publish docs site/, title: 'Hosted docs sites are part of Pro' },
  ];
  for (const w of walls) {
    await page.goto(w.path);
    await page.getByRole('button', { name: w.button }).first().click();
    const d = await dialogFor(page);
    await expect(d.getByRole('heading').first()).toHaveText(w.title);
    await expect(d).toContainText('$9 a month');
    await expect(d.getByRole('button', { name: /Subscribe/ })).toBeVisible();
    await shot(page, `paywall-free-${w.path.split('/')[2].split('?')[0]}`);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }

  // Pages that say so inline, with a way to Pro.
  const inline = [
    { path: '/monitors', text: 'Monitoring is part of Pro' },
    { path: `/projects/system?project=${project}`, text: 'Token systems are part of Pro' },
    { path: `/projects/view?id=${project}&tab=assets`, text: 'The asset pack is part of Pro' },
    { path: `/projects/view?id=${project}&tab=robustness`, text: /part of Pro/ },
    { path: '/projects/history', text: 'The Time Machine is part of Pro', before: async () => { await page.locator('#tm-url').fill('github.com'); await page.getByRole('button', { name: 'Look it up' }).click(); } },
  ];
  for (const w of inline) {
    await page.goto(w.path);
    if (w.before) await w.before();
    await expect(page.getByText(w.text).first()).toBeVisible();
  }
  // Deep options on the project page are locked for free accounts.
  await page.goto(`/projects/view?id=${project}`);
  await expect(page.getByText('Deep options')).toBeVisible();
  for (const box of await page.locator('.vt-card input[type=checkbox]').all()) await expect(box).toBeDisabled();

  // Straight at the API, too: every Pro action answers 402 and charges nothing.
  const pro = [
    ['POST', `/api/vault/projects/${project}/robustness`, {}],
    ['POST', `/api/vault/projects/${project}/assets`, {}],
    ['POST', `/api/vault/projects/${project}/rerun`, { deep: { edge: true, provenance: true } }],
    ['POST', '/api/deep', { project_id: project, pages: 50 }],
    ['POST', '/api/debt/scan', { url: 'https://github.com', project_id: project }],
    ['POST', '/api/timemachine', { url: 'https://github.com' }],
    ['POST', '/api/vault/systems', { project_id: project }],
    ['POST', '/api/monitors', { url: 'https://github.com', interval_hours: 24, project_id: project }],
  ];
  for (const [method, path, json] of pro) {
    const res = await api('free', path, { method, json });
    expect(res.status, `${path}: ${JSON.stringify(res.body)}`).toBe(402);
  }
  expect(await credits('free')).toEqual(before);
  errs.check();
});
