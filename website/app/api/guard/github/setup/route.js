// GET  /api/guard/github/setup?installation_id=&state=&setup_action=
//      GitHub's post-install redirect. The browser carries no session here, so
//      it only forwards the two values to /guard, which finishes the link.
// POST /api/guard/github/setup { installation_id, state }
//      Link an installation to the workspace in `state`. The state must be
//      ours, unexpired and minted for this same user; the user must still be
//      an admin of that workspace; and the installation must have been
//      announced by a signed webhook, be unclaimed and recent, and (when the
//      user signed in with GitHub) have been installed by that GitHub account.

import { guardContext, jsonBody, githubUserId } from '../../../../../lib/guard/http.js';
import { fail, ok, siteUrl } from '../../../../../lib/guard/service.js';
import { githubAppConfig } from '../../../../../lib/guard/github-app.js';
import { verifyState, claimDecision } from '../../../../../lib/guard/webhook.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const u = new URL(request.url);
  const id = u.searchParams.get('installation_id') || '';
  const state = u.searchParams.get('state') || '';
  const target = new URL('/guard', siteUrl());
  if (/^\d{1,15}$/.test(id) && /^[A-Za-z0-9_.-]{20,600}$/.test(state)) {
    target.searchParams.set('installation_id', id);
    target.searchParams.set('state', state);
  }
  return Response.redirect(target.toString(), 303);
}

const REFUSED = {
  unknown_installation: [409, 'GitHub has not told us about this installation yet. Wait a few seconds and try again.'],
  claimed_elsewhere: [409, 'This GitHub installation is already linked to another workspace.'],
  too_old: [409, 'This installation link has expired. Open the install link from /guard again.'],
  other_installer: [403, 'This installation was made by a different GitHub account than the one you signed in with.'],
  github_required: [403, 'Sign in to designlang with GitHub (the account that installs the App) to link an installation.'],
};

export async function POST(request) {
  const cfg = githubAppConfig();
  if (!cfg) return fail(503, 'not_configured', 'The Brand Guard GitHub App is not set up on this server yet.');
  const body = await jsonBody(request);
  const installationId = Number(body?.installation_id);
  if (!Number.isSafeInteger(installationId) || installationId <= 0) return fail(400, 'bad_request', 'Missing installation.');
  const state = verifyState(body?.state, { secret: cfg.webhookSecret });
  if (!state) return fail(400, 'bad_state', 'This install link is invalid or has expired. Start again from /guard.');

  const ctx = await guardContext(request, { workspace: state.workspaceId, action: 'manage' });
  if (ctx instanceof Response) return ctx;
  if (state.userId !== ctx.user.id) return fail(403, 'bad_state', 'This install link was started by someone else.');

  const inst = await ctx.store.installation(installationId);
  const decision = claimDecision(inst, { workspaceId: ctx.workspaceId, githubUserId: githubUserId(ctx.user) });
  if (!decision.ok) {
    const [status, msg] = REFUSED[decision.code] || [409, 'Could not link this installation.'];
    return fail(status, decision.code, msg);
  }
  if (!decision.already) await ctx.store.claimInstallation(installationId, ctx.workspaceId, ctx.user.id);
  return ok({ ok: true, account: inst.account_login });
}
