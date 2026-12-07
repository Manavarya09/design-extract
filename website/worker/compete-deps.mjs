// The real dependencies for compete.mjs: Supabase (service role) reads and the
// one write, stamping when a group's digest went out.

import { loadGroup } from '../lib/compete/load.js';

function must({ data, error }, what) {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

export function createCompeteDeps(db) {
  return {
    async competeDue() {
      return must(await db.rpc('compete_due_digests', { p_limit: 50 }), 'compete_due_digests') || [];
    },
    competeLoad: (groupId, now) => loadGroup(db, groupId, { now }),
    async competeEmail(userId) {
      return (await db.from('profiles').select('email').eq('id', userId).maybeSingle()).data?.email || null;
    },
    async competeStamp(groupId, now = new Date()) {
      must(await db.from('compete_groups').update({ last_digest_at: now.toISOString() }).eq('id', groupId), 'stamp digest');
    },
  };
}
