// Real dependencies for the guidelines routes: Supabase (service role) for
// documents and links, the assistant's snapshot loader and credit claim, and
// the existing PDF renderer.

import { adminClient, accountsConfigured, getUser, releaseRun } from '../account.js';
import { limiter } from '../context/limiter.js';
import { assistantStore, claimFor } from '../assistant/deps.js';
import { workspaceRole } from '../workspace/access.js';
import { renderBrandPdf } from '../pdf.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLUMNS = 'id, project_id, snapshot_id, snapshot_hash, content, model, credits, cost_usd, created_at, updated_at';

function check({ error }) {
  if (error) throw new Error(error.message);
}

export const guidelinesStore = {
  loadFacts: (userId, projectId) => assistantStore.loadFacts(userId, projectId),

  async projectRole(userId, projectId) {
    if (!UUID.test(String(projectId))) return null;
    const { data } = await adminClient().from('projects').select('workspace_id').eq('id', projectId).maybeSingle();
    if (!data) return null;
    const role = await workspaceRole(adminClient(), userId, data.workspace_id);
    return role ? { role } : null;
  },

  async findDoc(projectId, hash) {
    const r = await adminClient().from('guidelines').select(COLUMNS).eq('project_id', projectId).eq('snapshot_hash', hash).maybeSingle();
    check(r);
    return r.data || null;
  },

  async latestDoc(projectId) {
    const r = await adminClient().from('guidelines').select(COLUMNS).eq('project_id', projectId).order('updated_at', { ascending: false }).limit(1);
    check(r);
    return r.data?.[0] || null;
  },

  // { doc, role } for a document in a project the user belongs to, or null.
  async docWithRole(userId, docId) {
    const r = await adminClient().from('guidelines').select(COLUMNS).eq('id', docId).maybeSingle();
    check(r);
    if (!r.data) return null;
    const a = await guidelinesStore.projectRole(userId, r.data.project_id);
    return a ? { doc: r.data, role: a.role } : null;
  },

  async saveDoc({ projectId, snapshotId, snapshotHash, content, model, credits, costUsd, userId }) {
    const now = new Date().toISOString();
    const r = await adminClient().from('guidelines').upsert({
      project_id: projectId, snapshot_id: snapshotId, snapshot_hash: snapshotHash, content, model,
      credits, cost_usd: costUsd, created_by: userId, updated_at: now,
    }, { onConflict: 'project_id,snapshot_hash' }).select(COLUMNS).single();
    check(r);
    return r.data;
  },

  async updateContent(id, content, { addCredits = 0, addCost = 0 } = {}) {
    const cur = await adminClient().from('guidelines').select('credits, cost_usd').eq('id', id).single();
    check(cur);
    const r = await adminClient().from('guidelines').update({
      content, credits: cur.data.credits + addCredits, cost_usd: Math.round((Number(cur.data.cost_usd) + addCost) * 10000) / 10000, updated_at: new Date().toISOString(),
    }).eq('id', id).select(COLUMNS).single();
    check(r);
    return r.data;
  },

  async features(userId) {
    const { data, error } = await adminClient().rpc('agency_features', { p_user: userId });
    if (error) throw new Error(error.message);
    return data;
  },

  async agencyBrand(userId) {
    const r = await adminClient().from('agency_brands').select('name, logo, primary_color, accent_color, footer, show_credit').eq('user_id', userId).maybeSingle();
    check(r);
    return r.data || null;
  },

  async createShare({ guidelineId, userId, hash, whiteLabel, brand, label }) {
    const r = await adminClient().from('guideline_shares').insert({
      guideline_id: guidelineId, created_by: userId, token_hash: hash, white_label: whiteLabel, brand: whiteLabel ? brand : null, label,
    }).select('id, white_label, label, view_count, created_at, revoked_at').single();
    check(r);
    return r.data;
  },

  async listShares(guidelineId) {
    const r = await adminClient().from('guideline_shares')
      .select('id, white_label, label, view_count, last_viewed_at, created_at, revoked_at').eq('guideline_id', guidelineId).order('created_at', { ascending: false }).limit(50);
    check(r);
    return r.data || [];
  },

  async revokeShare(guidelineId, shareId) {
    const r = await adminClient().from('guideline_shares').update({ revoked_at: new Date().toISOString() })
      .eq('id', shareId).eq('guideline_id', guidelineId).is('revoked_at', null).select('id');
    check(r);
    return !!r.data?.length;
  },

  async openShare(hash) {
    const { data, error } = await adminClient().rpc('guideline_share_open', { p_hash: hash });
    if (error) throw new Error(error.message);
    return data || null;
  },
};

export function defaultDeps() {
  if (!accountsConfigured()) return null;
  return {
    store: guidelinesStore,
    limiter,
    getUser,
    claim: claimFor('guidelines'),
    release: releaseRun,
    fetch: globalThis.fetch,
    pdf: renderBrandPdf,
    now: () => new Date(),
    env: { ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || '' },
  };
}

export function unavailable() {
  return Response.json({ error: 'The guidelines writer is unavailable right now.', code: 'accounts_unavailable' }, { status: 503 });
}
