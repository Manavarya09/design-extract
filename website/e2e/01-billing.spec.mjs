// Billing: a Dodo subscription webhook, signed locally with Standard Webhooks,
// turns a free user into Pro and a workspace into Team, and the credit status
// and account page follow. Nothing here talks to Dodo.
import { test, expect } from '@playwright/test';
import { ENV, sendWebhook, credits, userId, db, signIn, shot, watchErrors } from './helpers.mjs';

const nextMonth = () => new Date(Date.now() + 30 * 86400_000).toISOString();

function subEvent(type, { user, workspace, product, sub = 'sub_e2e_1' } = {}) {
  return {
    business_id: 'bus_local', type, timestamp: new Date().toISOString(),
    data: {
      subscription_id: sub, product_id: product, status: 'active',
      customer: { customer_id: 'cus_e2e_1', email: 'billing@e2e.test' },
      next_billing_date: nextMonth(),
      metadata: { ...(user && { user_id: user }), ...(workspace && { workspace_id: workspace }) },
    },
  };
}

test.describe('billing webhook', () => {
  test('a bad signature is refused and changes nothing', async () => {
    const id = await userId('billing');
    const res = await sendWebhook(subEvent('subscription.active', { user: id, product: ENV.DODO_PRODUCT_ID_MONTHLY }), { secret: 'whsec_' + Buffer.from('not-the-secret-at-all-000').toString('base64') });
    expect(res.status).toBe(401);
    expect((await credits('billing')).plan).toBe('free');
  });

  test('subscription.active makes the user Pro with 200 monthly credits; a replay is a no-op; cancel keeps access to period end', async ({ page }) => {
    const errs = watchErrors(page);
    const id = await userId('billing');
    expect(await credits('billing')).toMatchObject({ plan: 'free', credits_limit: 3 });

    const event = subEvent('subscription.active', { user: id, product: ENV.DODO_PRODUCT_ID_MONTHLY });
    const first = await sendWebhook(event, { id: 'msg_e2e_active_1' });
    expect(first.status).toBe(200);
    expect(await credits('billing')).toMatchObject({ plan: 'pro', credits_limit: 200, credits_used: 0 });
    const [profile] = await db(`profiles?id=eq.${id}&select=paid_plan,subscription_status,billing_interval,subscription_id`);
    expect(profile).toEqual({ paid_plan: 'pro', subscription_status: 'active', billing_interval: 'month', subscription_id: 'sub_e2e_1' });

    // The same delivery again (Dodo retries) changes nothing.
    expect((await sendWebhook(event, { id: 'msg_e2e_active_1' })).status).toBe(200);

    await signIn(page, 'billing');
    await page.goto('/account');
    await expect(page.getByText(/Pro, \$9 a month/)).toBeVisible();
    await expect(page.getByText(/200 of 200 credits left/)).toBeVisible();
    await shot(page, 'billing-account-pro');

    // Cancelled: still Pro until the period ends.
    expect((await sendWebhook(subEvent('subscription.cancelled', { user: id, product: ENV.DODO_PRODUCT_ID_MONTHLY }))).status).toBe(200);
    expect((await credits('billing')).plan).toBe('pro');
    // Expired: back to free.
    expect((await sendWebhook(subEvent('subscription.expired', { user: id, product: ENV.DODO_PRODUCT_ID_MONTHLY }))).status).toBe(200);
    expect((await credits('billing')).plan).toBe('free');
    errs.check();
  });

  test('a Team product goes to the workspace named in the metadata, never to the person', async () => {
    const id = await userId('billing');
    const [ws] = await db(`workspaces?owner_id=eq.${id}&kind=eq.personal&select=id`);
    // A personal workspace can't carry a subscription: the event is dropped.
    expect((await sendWebhook(subEvent('subscription.active', { user: id, workspace: ws.id, product: ENV.DODO_PRODUCT_ID_TEAM_MONTHLY, sub: 'sub_e2e_ws' }))).status).toBe(200);
    const [after] = await db(`workspaces?id=eq.${ws.id}&select=paid_plan`);
    expect(after.paid_plan).toBeNull();
    expect((await credits('billing')).plan).toBe('free');

    const team = (await db(`workspaces?name=eq.E2E%20Team&select=id,paid_plan`))[0];
    expect((await sendWebhook(subEvent('subscription.plan_changed', { user: id, workspace: team.id, product: ENV.DODO_PRODUCT_ID_AGENCY_MONTHLY, sub: 'sub_e2e_team' }))).status).toBe(200);
    expect((await db(`workspaces?id=eq.${team.id}&select=paid_plan`))[0].paid_plan).toBe('agency');
    // Put it back for the team tests.
    expect((await sendWebhook(subEvent('subscription.plan_changed', { user: id, workspace: team.id, product: ENV.DODO_PRODUCT_ID_TEAM_MONTHLY, sub: 'sub_e2e_team' }))).status).toBe(200);
    expect((await db(`workspaces?id=eq.${team.id}&select=paid_plan`))[0].paid_plan).toBe('team');
  });
});
