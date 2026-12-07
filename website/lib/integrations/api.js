// /api/integrations/slack, as one pure handler over injected deps
// (getUser, store, limiter, secret, send) so it is testable without Next or
// Supabase. The route file wires the real ones from store.js.
//
//   GET     status: { connected, hint, alerts, weekly_report, status, ... }
//   POST    { url }        validate, send a test message, then store it encrypted
//   POST    { test: true } send a test message to the stored webhook
//   PATCH   { alerts?, weekly_report? }
//   DELETE  disconnect

import { validateSlackWebhook, buildTestMessage } from './slack.js';
import { encryptSecret, decryptSecret } from './crypto.js';

const JSON_HEADERS = { 'cache-control': 'no-store' };
const json = (body, status = 200) => Response.json(body, { status, headers: JSON_HEADERS });
const fail = (status, code, error) => json({ error, code }, status);

export function publicStatus(row) {
  if (!row) return { connected: false };
  return {
    connected: true,
    hint: row.hint,
    alerts: !!row.alerts,
    weekly_report: !!row.weekly_report,
    status: row.status,
    last_ok_at: row.last_ok_at,
    last_error: row.last_error,
  };
}

export async function handleSlack(request, deps) {
  if (!deps.secret) return fail(503, 'integrations_unavailable', 'Integrations are not set up on this server.');
  const user = await deps.getUser(request);
  if (!user) return fail(401, 'sign_in', 'Sign in to manage integrations.');

  try {
    switch (request.method) {
      case 'GET':
        return json(publicStatus(await deps.store.get(user.id)));

      case 'POST': {
        let body;
        try { body = await request.json(); } catch { return fail(400, 'bad_json', 'Invalid JSON body.'); }
        const rate = deps.limiter.take(`slack-send:${user.id}`, 6, 60_000);
        if (!rate.allowed) return fail(429, 'rate_limited', 'Too many test messages. Try again in a minute.');

        if (body?.test === true) {
          const row = await deps.store.get(user.id);
          if (!row) return fail(404, 'not_connected', 'Connect a Slack webhook first.');
          let url;
          try { url = decryptSecret(row.secret_enc, deps.secret); } catch { return fail(500, 'server_error', 'The stored webhook could not be read. Connect it again.'); }
          const res = await deps.send(url, buildTestMessage());
          await deps.store.update(user.id, res.ok
            ? { status: 'ok', consecutive_failures: 0, last_ok_at: new Date().toISOString(), last_error: null }
            : { status: res.revoked ? 'revoked' : row.status, last_error: String(res.error || '').slice(0, 300) });
          return res.ok ? json({ sent: true }) : fail(422, 'send_failed', res.error || 'Slack did not accept the message.');
        }

        const v = validateSlackWebhook(body?.url);
        if (!v.ok) return fail(400, 'bad_url', v.reason);
        const res = await deps.send(v.url, buildTestMessage());
        if (!res.ok) return fail(422, 'send_failed', res.error || 'Slack did not accept the test message, so nothing was saved.');
        const row = await deps.store.upsert(user.id, {
          secret_enc: encryptSecret(v.url, deps.secret),
          hint: v.hint,
          status: 'ok',
          consecutive_failures: 0,
          last_ok_at: new Date().toISOString(),
          last_error: null,
        });
        return json({ ...publicStatus(row), sent: true }, 201);
      }

      case 'PATCH': {
        let body;
        try { body = await request.json(); } catch { return fail(400, 'bad_json', 'Invalid JSON body.'); }
        const patch = {};
        for (const k of ['alerts', 'weekly_report']) {
          if (body?.[k] === undefined) continue;
          if (typeof body[k] !== 'boolean') return fail(400, 'bad_request', `${k} must be true or false.`);
          patch[k] = body[k];
        }
        if (!Object.keys(patch).length) return fail(400, 'bad_request', 'Nothing to change.');
        const row = await deps.store.update(user.id, patch);
        return row ? json(publicStatus(row)) : fail(404, 'not_connected', 'Connect a Slack webhook first.');
      }

      case 'DELETE':
        await deps.store.remove(user.id);
        return json({ connected: false });

      default:
        return new Response(null, { status: 405, headers: { allow: 'GET, POST, PATCH, DELETE' } });
    }
  } catch (err) {
    console.error('[integrations] slack', err?.message);
    return fail(503, 'unavailable', 'Something went wrong. Try again in a minute.');
  }
}
