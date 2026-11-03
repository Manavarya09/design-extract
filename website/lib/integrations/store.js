// Real dependencies for the integrations routes (Supabase service role).

import { adminClient, accountsConfigured, getUser } from '../account.js';
import { limiter } from '../context/limiter.js';
import { sendSlack } from './slack.js';

const COLUMNS = 'secret_enc, hint, alerts, weekly_report, status, last_ok_at, last_error';

export const integrationsStore = {
  async get(userId) {
    const { data, error } = await adminClient().from('integrations').select(COLUMNS)
      .eq('user_id', userId).eq('kind', 'slack').maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },
  async upsert(userId, fields) {
    const { data, error } = await adminClient().from('integrations')
      .upsert({ user_id: userId, kind: 'slack', ...fields, updated_at: new Date().toISOString() })
      .select(COLUMNS).single();
    if (error) throw new Error(error.message);
    return data;
  },
  async update(userId, patch) {
    const { data, error } = await adminClient().from('integrations')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('user_id', userId).eq('kind', 'slack').select(COLUMNS).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },
  async remove(userId) {
    const { error } = await adminClient().from('integrations').delete().eq('user_id', userId).eq('kind', 'slack');
    if (error) throw new Error(error.message);
  },
};

export function integrationsDeps(env = process.env) {
  if (!accountsConfigured()) return null;
  return { getUser, store: integrationsStore, limiter, secret: env.INTEGRATIONS_SECRET || '', send: sendSlack };
}

export function unavailable() {
  return Response.json({ error: 'Integrations are unavailable right now.', code: 'accounts_unavailable' }, { status: 503 });
}

// Extra reads the Figma and Preview Gate endpoints need on top of the context store.
export const contextExtras = {
  async projectInfo(projectId) {
    const { data } = await adminClient().from('projects').select('name, root_url').eq('id', projectId).maybeSingle();
    return data;
  },
  async listSnapshots(projectId, limit = 30) {
    const { data, error } = await adminClient().from('snapshots').select('id, label, created_at')
      .eq('project_id', projectId).order('created_at', { ascending: false }).limit(limit);
    if (error) throw new Error(error.message);
    return data || [];
  },
  async listSystems(projectId, limit = 30) {
    const { data, error } = await adminClient().from('system_list').select('id, name, updated_at')
      .eq('project_id', projectId).order('updated_at', { ascending: false }).limit(limit);
    if (error) throw new Error(error.message);
    return data || [];
  },
  async loadSystem({ projectId, systemId }) {
    const { data, error } = await adminClient().from('systems').select('snapshot_id, snapshot_data, params')
      .eq('id', systemId).eq('project_id', projectId).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },
};
