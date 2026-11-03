// GET /api/guard/github/install?workspace=<id>
// The GitHub App install link with a signed state that binds this workspace
// and user. Admins and owners only. The page calls it and follows `url`.

import { guardContext } from '../../../../../lib/guard/http.js';
import { fail, ok } from '../../../../../lib/guard/service.js';
import { githubAppConfig } from '../../../../../lib/guard/github-app.js';
import { signState } from '../../../../../lib/guard/webhook.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const cfg = githubAppConfig();
  if (!cfg) return fail(503, 'not_configured', 'The Brand Guard GitHub App is not set up on this server yet.');
  const ctx = await guardContext(request, { action: 'manage' });
  if (ctx instanceof Response) return ctx;
  const state = signState({ workspaceId: ctx.workspaceId, userId: ctx.user.id, secret: cfg.webhookSecret });
  return ok({ url: `https://github.com/apps/${cfg.slug}/installations/new?state=${encodeURIComponent(state)}` });
}
