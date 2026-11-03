// AI features with no provider key on the server: a clean "unavailable"
// answer, no crash, and no credit spent.
import { test, expect } from '@playwright/test';
import { api, credits, signIn, shot, watchErrors } from './helpers.mjs';

let project;

test.beforeAll(async () => {
  test.setTimeout(3 * 60_000);
  const made = await api('pro', '/api/vault/projects', { method: 'POST', json: { name: 'Notion AI', root_url: 'https://notion.so' } });
  expect(made.status).toBe(201);
  project = made.body.id;
  expect((await api('pro', `/api/vault/projects/${project}/rerun`, { method: 'POST', json: {} })).status).toBe(201);
});

test('assistant, guidelines and kits answer "unavailable" and charge nothing', async () => {
  const before = await credits('pro');
  const assistant = await api('pro', '/api/assistant', { method: 'POST', json: { project, message: 'What are the primary colours?' } });
  expect(assistant.status).toBe(409);
  expect(assistant.body.code).toBe('byok_required');
  expect(assistant.body.error).toMatch(/no AI provider/);
  const guidelines = await api('pro', '/api/guidelines', { method: 'POST', json: { project } });
  expect(guidelines.status, JSON.stringify(guidelines.body)).toBe(503);
  expect(JSON.stringify(guidelines.body)).toMatch(/unavailable/i);
  const kit = await api('pro', '/api/kit', { method: 'POST', json: { project } });
  expect(kit.status, JSON.stringify(kit.body)).toBe(503);
  expect(JSON.stringify(kit.body)).toMatch(/not charged/);
  expect(await credits('pro')).toEqual(before);
});

test('the pages show the unavailable state instead of breaking', async ({ page }) => {
  const errs = watchErrors(page);
  await signIn(page, 'pro');
  const before = await credits('pro');

  await page.goto(`/projects/view?id=${project}`);
  // The assistant says how to turn it on and won't send (so it can't charge).
  await expect(page.getByText(/Add an OpenAI or Anthropic API key/)).toBeVisible();
  await page.locator('#as-input').fill('What are the primary colours?');
  await expect(page.locator('form button.as-btn', { hasText: 'Send' })).toBeDisabled();
  await expect(page.getByText('Nothing is charged until a key is added.')).toBeVisible();
  await page.locator('#as-input').scrollIntoViewIfNeeded();
  await shot(page, 'ai-01-assistant');

  await page.goto(`/projects/guidelines?id=${project}`);
  const write = page.getByRole('button', { name: /Write|Generate/ }).first();
  if (await write.isEnabled()) await write.click();
  await expect(page.getByText(/unavailable|no AI provider/i).first()).toBeVisible();
  await shot(page, 'ai-02-guidelines');

  await page.goto(`/projects/kit?id=${project}`);
  const build = page.getByRole('button', { name: /Build|Make|Generate/ }).first();
  if (await build.isEnabled()) await build.click();
  await expect(page.getByText(/unavailable|no AI provider/i).first()).toBeVisible();
  await shot(page, 'ai-03-kit');

  expect(await credits('pro')).toEqual(before);
  errs.check();
});
