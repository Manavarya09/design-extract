// Seeds the LOCAL Supabase stack with one test user per plan for the e2e
// suite (website/e2e). Refuses to run against anything but localhost.
//
//   cd website && supabase start && supabase db reset
//   node scripts/e2e-seed.mjs            # reads .env.local
//
// Users and passwords live in e2e/fixtures/users.json (local test accounts
// only; they exist nowhere else). Plans are granted the way the billing
// webhook grants them: paid_plan + subscription_status on the profile (Pro)
// or on a team workspace (Team, Agency). Re-running resets each user's runs,
// projects and credits, so every suite run starts from the same state.

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

function loadEnv(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}
loadEnv(join(root, '.env.local'));

const url = process.env.SUPABASE_URL || '';
let host = '';
try { host = new URL(url).hostname; } catch { /* empty */ }
if (host !== 'localhost' && host !== '127.0.0.1') {
  console.error(`e2e-seed: refusing to run. SUPABASE_URL must be localhost or 127.0.0.1 (got "${url || 'unset'}").`);
  process.exit(1);
}
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) { console.error('e2e-seed: SUPABASE_SERVICE_ROLE_KEY is not set.'); process.exit(1); }

const USERS = JSON.parse(readFileSync(join(root, 'e2e/fixtures/users.json'), 'utf8'));
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function must(p, what) {
  const { data, error } = await p;
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

async function ensureUser({ email, password }) {
  const list = await must(db.auth.admin.listUsers({ perPage: 1000 }), 'list users');
  const found = list.users.find((u) => u.email === email);
  if (found) {
    await must(db.auth.admin.updateUserById(found.id, { password, email_confirm: true }), `update ${email}`);
    return found.id;
  }
  const made = await must(db.auth.admin.createUser({ email, password, email_confirm: true }), `create ${email}`);
  return made.user.id;
}

// Wipes what a previous suite run left behind for this user.
async function reset(userId) {
  for (const table of ['alerts', 'monitors', 'compete_groups', 'shares', 'dssites', 'systems', 'kits', 'font_reports', 'debt_reports', 'deep_jobs', 'timemachine_jobs', 'api_keys', 'report_links', 'reports', 'bulk_jobs', 'bulk_batches', 'public_logs', 'context_keys', 'assistant_messages', 'snapshots', 'projects']) {
    const { error } = await db.from(table).delete().eq('user_id', userId);
    if (error) throw new Error(`reset ${table}: ${error.message}`);
  }
  await must(db.from('runs').delete().eq('user_id', userId), 'reset runs');
  await must(db.from('profiles').update({
    free_runs_used: 0, paid_plan: null, subscription_status: null, subscription_id: null,
    billing_interval: null, current_period_end: null, dodo_customer_id: null,
  }).eq('id', userId), 'reset profile');
  // Team workspaces this user owns go; the next step makes the ones the fixture asks for.
  await must(db.from('workspaces').delete().eq('owner_id', userId).eq('kind', 'team'), 'reset workspaces');
}

const periodEnd = () => new Date(Date.now() + 30 * 86400_000).toISOString();

async function grantPro(userId) {
  await must(db.from('profiles').update({
    paid_plan: 'pro', billing_interval: 'month', subscription_status: 'active',
    subscription_id: `sub_local_${userId.slice(0, 8)}`, current_period_end: periodEnd(),
  }).eq('id', userId), 'grant pro');
}

async function teamWorkspace(ownerId, name, plan) {
  const id = await must(db.rpc('create_team_workspace', { p_user: ownerId, p_name: name }), 'create workspace');
  await must(db.from('workspaces').update({
    paid_plan: plan, billing_interval: 'month', subscription_status: 'active',
    subscription_id: `sub_local_ws_${String(id).slice(0, 8)}`, current_period_end: periodEnd(),
  }).eq('id', id), `grant ${plan}`);
  return id;
}

// Webhook deliveries the suite sent before, so their ids apply again.
await must(db.from('webhook_events').delete().like('id', 'msg_e2e%'), 'reset webhook events');

const ids = {};
for (const [name, u] of Object.entries(USERS)) {
  ids[name] = await ensureUser(u);
  await reset(ids[name]);
}

await grantPro(ids.pro);
const teamWs = await teamWorkspace(ids.team, 'E2E Team', 'team');
await must(db.from('workspace_members').insert([
  { workspace_id: teamWs, user_id: ids.teamMember, role: 'editor', invited_by: ids.team },
  { workspace_id: teamWs, user_id: ids.teamViewer, role: 'viewer', invited_by: ids.team },
]), 'team members');
const agencyWs = await teamWorkspace(ids.agency, 'E2E Agency', 'agency');

console.log(JSON.stringify({ ok: true, users: Object.keys(ids), workspaces: { team: teamWs, agency: agencyWs } }));
