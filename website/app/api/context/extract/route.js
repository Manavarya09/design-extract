// POST /api/context/extract { url } — hosted extraction for the Preview Gate
// action. Bearer context token; costs the owner 1 credit (Pro).

import { handleExtract } from '../../../../lib/integrations/extract-api.js';
import { defaultDeps, unavailable } from '../../../../lib/context/deps.js';
import { adminClient } from '../../../../lib/account.js';
import { assertPublicUrl, getSharedRequestGuard } from '../../../../lib/net-guard.js';
import { acquireInteractive } from '../../../../lib/rate-limit.js';
import { getLocalBrowserOptions } from '../../../../lib/browser.js';
import { extractDesignLanguage } from '../../../../../src/index.js';
import { toSnapshot } from '../../../../../src/snapshot/index.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const EXTRACT_TIMEOUT_MS = 90_000;

export async function POST(request) {
  const base = defaultDeps();
  if (!base) return unavailable();
  return handleExtract(request, {
    ...base,
    assertPublicUrl,
    // Billed to the workspace that owns the key's project; claim_credits
    // checks the key author's role there.
    async claim(userId, url, projectId) {
      const db = adminClient();
      const { data: project, error: pErr } = await db.from('projects').select('workspace_id').eq('id', projectId).maybeSingle();
      if (pErr) throw new Error(pErr.message);
      if (!project?.workspace_id || !userId) return { billed: 'forbidden' };
      const { data, error } = await db.rpc('claim_credits', {
        p_user: userId, p_tool: 'extract', p_url: String(url).slice(0, 2048), p_units: 1, p_source: 'api',
        p_workspace: project.workspace_id,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    async release(runId) {
      await adminClient().rpc('release_credits', { p_run_id: runId });
    },
    acquire: (userId) => acquireInteractive(userId),
    async extract(url) {
      const run = extractDesignLanguage(url, { ...(await getLocalBrowserOptions()), requestGuard: getSharedRequestGuard() });
      run.catch(() => {});
      let timer;
      try {
        return await Promise.race([run, new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('extraction timed out')), EXTRACT_TIMEOUT_MS); })]);
      } finally {
        clearTimeout(timer);
      }
    },
    toSnapshot,
  });
}
