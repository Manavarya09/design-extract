// GET    /api/debt/connections                list connected repos (never the token)
// POST   /api/debt/connections { repo, token }  connect a repo with a pasted fine-grained token
// DELETE /api/debt/connections?id=<id>        disconnect and delete the stored token
//
// The token is checked against GitHub, then stored encrypted (AES-GCM, key from
// DEBT_SECRET). It is never returned and never logged.

import { requireUser } from '../../../../lib/vault/core.js';
import { isUuid } from '../../../../lib/vault/files.js';
import { fail, proFeatures, proOnly } from '../../../../lib/debt/service.js';
import { createGitHub, GitHubError, parseRepo } from '../../../../lib/debt/github.js';
import { debtSecretConfigured, encryptToken, redact, tokenHint } from '../../../../lib/debt/secret.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const COLUMNS = 'id, repo, token_hint, default_branch, created_at, last_used_at';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { data, error } = await auth.db.from('debt_connections').select(COLUMNS)
    .eq('user_id', auth.user.id).order('created_at', { ascending: false });
  if (error) return fail(500, 'debt_error', 'Could not load your repositories.');
  return Response.json({ connections: data || [], available: debtSecretConfigured() }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  const feat = await proFeatures(db, user);
  if (!feat.pro) return proOnly();
  if (!debtSecretConfigured()) return fail(503, 'not_configured', 'Repo connections are not set up on this server yet.');

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }
  const repo = parseRepo(body?.repo);
  if (!repo) return fail(400, 'bad_repo', 'Enter the repository as owner/name.');
  const token = String(body?.token || '').trim();

  try {
    const gh = createGitHub({ token });
    const info = await gh.repo(repo);
    if (info.archived || info.disabled) return fail(409, 'repo_archived', 'That repository is archived, so a pull request cannot be opened.');
    if (!info.canPush) return fail(403, 'no_write', 'That token cannot write to the repository. Give it Contents: read and write and Pull requests: write on this repository only.');

    const { error } = await db.rpc('connect_debt_repo', {
      p_user: user.id, p_repo: info.full.toLowerCase(),
      p_token_enc: encryptToken(token, { userId: user.id, repo: info.full }), p_hint: tokenHint(token), p_branch: info.defaultBranch,
    });
    if (error) {
      if (String(error.message).includes('debt_connection_limit')) return fail(409, 'connection_limit', 'You can connect up to 10 repositories. Disconnect one first.');
      console.error('[debt] connect failed', redact(error.message, token));
      return fail(500, 'debt_error', 'Could not save the connection.');
    }
    return Response.json({ ok: true, repo: info.full, hint: tokenHint(token), default_branch: info.defaultBranch }, { status: 201 });
  } catch (e) {
    // Never 401 for GitHub: the page reads that as "sign in".
    if (e instanceof GitHubError) return fail(e.status === 502 ? 502 : e.status === 404 ? 404 : 422, e.code, e.message);
    console.error('[debt] connect error', redact(e?.message, token));
    return fail(500, 'debt_error', 'Could not connect the repository.');
  }
}

export async function DELETE(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const id = new URL(request.url).searchParams.get('id');
  if (!isUuid(id)) return fail(404, 'not_found', 'Connection not found.');
  const { error } = await auth.db.from('debt_connections').delete().eq('id', id).eq('user_id', auth.user.id);
  if (error) return fail(500, 'debt_error', 'Could not disconnect.');
  return Response.json({ ok: true });
}
