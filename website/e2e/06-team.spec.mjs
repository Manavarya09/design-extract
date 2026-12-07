// Team: members see the workspace's projects, a viewer cannot spend the
// shared credits, and the seat limit (5 on Team) holds, open invites included.
import { test, expect } from '@playwright/test';
import { api, db, signIn, shot, watchErrors, USERS } from './helpers.mjs';

test.describe.configure({ mode: 'serial' });

let ws;
let project;
const wsRuns = async () => (await db(`runs?workspace_id=eq.${ws}&select=units`)).reduce((n, r) => n + r.units, 0);

test.beforeAll(async () => {
  [{ id: ws }] = await db('workspaces?name=eq.E2E%20Team&select=id');
  const made = await api('team', '/api/vault/projects', { method: 'POST', json: { name: 'Notion', root_url: 'https://notion.so', workspace_id: ws } });
  expect(made.status, JSON.stringify(made.body)).toBe(201);
  project = made.body.id;
});

test('an editor sees the workspace project and spends the shared credits', async ({ page }) => {
  test.setTimeout(3 * 60_000);
  const errs = watchErrors(page);
  const list = await api('teamMember', `/api/vault/projects?workspace=${ws}`);
  expect(list.status).toBe(200);
  expect(JSON.stringify(list.body)).toContain(project);
  const before = await wsRuns();
  const run = await api('teamMember', `/api/vault/projects/${project}/rerun`, { method: 'POST', json: {} });
  expect(run.status, JSON.stringify(run.body)).toBe(201);
  expect(await wsRuns()).toBe(before + 1);

  await signIn(page, 'teamMember');
  await page.goto(`/projects/view?id=${project}`);
  await expect(page.getByRole('heading', { name: 'Notion' })).toBeVisible();
  await expect(page.locator('#vt-cur')).toBeVisible();
  await shot(page, 'team-01-member-project');
  errs.check();
});

test('a viewer can read the project but not spend credits', async ({ page }) => {
  const before = await wsRuns();
  for (const [path, json] of [
    [`/api/vault/projects/${project}/rerun`, {}],
    [`/api/vault/projects/${project}/robustness`, {}],
    [`/api/vault/projects/${project}/assets`, {}],
    ['/api/fonts', { project_id: project }],
    ['/api/deep', { project_id: project, pages: 50 }],
  ]) {
    const res = await api('teamViewer', path, { method: 'POST', json });
    expect(res.status, `${path}: ${JSON.stringify(res.body)}`).toBe(403);
  }
  expect(await wsRuns()).toBe(before);
  await signIn(page, 'teamViewer');
  await page.goto(`/projects/view?id=${project}`);
  await expect(page.getByRole('heading', { name: 'Notion' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Read again/ })).toHaveCount(0);
  await shot(page, 'team-02-viewer-project');
});

test('the seat limit: 3 members + 2 open invites fill Team, the 6th is refused', async ({ page }) => {
  for (const who of ['spare1', 'spare2']) {
    const res = await api('team', `/api/workspaces/${ws}/invites`, { method: 'POST', json: { email: USERS[who].email, role: 'editor' } });
    expect(res.status, JSON.stringify(res.body)).toBeLessThan(300);
  }
  const full = await api('team', `/api/workspaces/${ws}/invites`, { method: 'POST', json: { email: USERS.spare3.email, role: 'editor' } });
  expect(full.status, JSON.stringify(full.body)).toBe(402);
  expect(full.body.code).toBe('seat_limit');

  // The page says the same, with the Team and Agency upgrade.
  await signIn(page, 'team');
  await page.goto('/workspace');
  await page.getByRole('combobox', { name: 'Workspace' }).selectOption({ label: 'E2E Team' });
  await expect(page.getByRole('heading', { name: 'E2E Team' })).toBeVisible();
  // A paid workspace in use: the header doesn't upsell.
  await expect(page.locator('header .nav-cta')).toHaveCount(0);
  await expect(page.locator('.ws-seatfull')).toContainText('All 5 seats are taken or held by open invites');
  await expect(page.locator('.ws-invite-form input[type=email]')).toBeDisabled();
  await expect(page.getByText('0 seats left')).toBeVisible();
  await shot(page, 'team-03-seat-limit');
});

test('an invited person accepts with their own account and joins', async () => {
  const [invite] = await db(`workspace_invites?workspace_id=eq.${ws}&email=eq.${encodeURIComponent(USERS.spare1.email)}&select=id`);
  expect(invite).toBeTruthy();
  // The token is only in the email (logged locally); revoking and re-inviting returns the link.
  const del = await api('team', `/api/workspaces/${ws}/invites/${invite.id}`, { method: 'DELETE' });
  expect(del.status).toBeLessThan(300);
  const again = await api('team', `/api/workspaces/${ws}/invites`, { method: 'POST', json: { email: USERS.spare1.email, role: 'viewer' } });
  expect(again.status).toBeLessThan(300);
  const link = again.body.link || again.body.invite?.link || again.body.url;
  expect(link, JSON.stringify(again.body)).toBeTruthy();
  const token = new URL(link).searchParams.get('token') || link.split('token=')[1];
  const wrong = await api('spare2', '/api/invites', { method: 'POST', json: { token } });
  expect(wrong.status).toBeGreaterThanOrEqual(400);
  const ok = await api('spare1', '/api/invites', { method: 'POST', json: { token } });
  expect(ok.status, JSON.stringify(ok.body)).toBeLessThan(300);
  const list = await api('spare1', `/api/vault/projects?workspace=${ws}`);
  expect(JSON.stringify(list.body)).toContain(project);
});
