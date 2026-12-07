// POST /api/billing/webhook — Dodo Payments subscription events. Verifies the
// Standard Webhooks signature on the raw body, then mirrors the subscription
// onto the user's profile.

import { verifyWebhook, applyWebhookEvent } from '../../../../lib/billing.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const raw = await request.text();
  if (!verifyWebhook(request.headers, raw)) {
    return Response.json({ error: 'bad signature' }, { status: 401 });
  }
  let event;
  try { event = JSON.parse(raw); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  try {
    await applyWebhookEvent(event, request.headers.get('webhook-id'));
  } catch (err) {
    // A 5xx makes Dodo retry the delivery.
    console.error('[billing] webhook failed', event?.type, err.message);
    return Response.json({ error: 'retry' }, { status: 500 });
  }
  return Response.json({ ok: true });
}
