// The bulk worker's real dependencies: Postgres (service role) and the engine.
// lib/agency/bulk-job.js only sees the shape of this object.

import { adminClient, interpretClaim } from '../lib/account.js';
import { assertPublicCompat } from '../lib/monitors-api.js';
import { createProjectRow, saveDesign } from '../lib/vault/core.js';
import { featuresFor, loadProjectAuth } from '../lib/agency/service.js';
import { hostOf } from '../lib/agency/auth.js';
import { readPage } from '../lib/agency/extract.js';

export function createBulkDeps() {
  const db = adminClient();

  return {
    // The claim: up to `limit` queued jobs, never two at once for one host.
    async claim(limit) {
      const { data, error } = await db.rpc('claim_bulk_jobs', { p_limit: limit });
      if (error) throw new Error(`claim_bulk_jobs: ${error.message}`);
      return data || [];
    },

    assertPublicUrl: (url) => assertPublicCompat(url),

    // Billed to the workspace the batch was queued in (null: the user's own).
    async claimCredit(userId, url, job = {}) {
      const { data, error } = await db.rpc('claim_credits', {
        p_user: userId, p_tool: 'extract', p_url: String(url).slice(0, 2048), p_units: 1, p_source: 'bulk',
        p_workspace: job.workspace_id || null,
      });
      if (error) return { error: 'Could not check your credits.', code: 'accounts_unavailable' };
      const r = interpretClaim(data);
      return r.ok ? { runId: r.runId } : { error: r.error, code: r.code };
    },

    async releaseCredit(runId) {
      const { error } = await db.rpc('release_credits', { p_run_id: runId });
      if (error) console.error('[bulk] release_credits failed', error.message);
    },

    async setRun(jobId, runId) {
      await db.from('bulk_jobs').update({ run_id: runId }).eq('id', jobId);
    },

    // The job's project, or the workspace's project for that site, or a new
    // one. Jobs queued before workspaces (no workspace_id) use the personal one.
    async projectFor(job) {
      let ws = job.workspace_id || null;
      if (!ws) {
        const { data } = await db.rpc('ensure_personal_workspace', { p_user: job.user_id });
        ws = data || null;
      }
      if (!ws) return { error: 'Could not open the workspace.', code: 'project' };
      if (job.project_id) {
        const { data } = await db.from('projects').select('id, name, root_url, workspace_id').eq('id', job.project_id).eq('workspace_id', ws).maybeSingle();
        return data || { error: 'The project was deleted.', code: 'project_gone' };
      }
      const host = hostOf(job.url);
      const { data: mine } = await db.from('projects').select('id, name, root_url, workspace_id').eq('workspace_id', ws).limit(500);
      const hit = (mine || []).find((p) => hostOf(p.root_url) === host);
      if (hit) return hit;
      const root = new URL(job.url).origin;
      const made = await createProjectRow(db, { id: job.user_id }, { name: host, root_url: root, workspace_id: ws });
      if (made.response) {
        const body = await made.response.json().catch(() => ({}));
        return { error: body.error || 'Could not make a project for this site.', code: body.code || 'project' };
      }
      return { id: made.id, name: host, root_url: root, workspace_id: ws };
    },

    async hasAuthCrawl(userId) {
      return (await featuresFor(db, userId))?.auth_crawl === true;
    },

    loadAuth: (projectId) => loadProjectAuth(db, projectId),

    read: (args) => readPage(args),

    async save({ job, project, url, design, runId }) {
      const out = await saveDesign({ db, user: { id: job.user_id }, project, url, design, source: 'bulk', runId });
      if (out.response) {
        const body = await out.response.json().catch(() => ({}));
        return { error: body.error || 'Could not save the snapshot.', code: body.code };
      }
      return { snapshotId: out.snapshot.id };
    },

    async finishJob(id, patch) {
      const { error } = await db.from('bulk_jobs').update(patch).eq('id', id);
      if (error) console.error('[bulk] finishing job failed', id, error.message);
    },
  };
}
