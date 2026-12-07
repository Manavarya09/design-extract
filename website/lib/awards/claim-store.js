// Where claims are kept: Postgres through the service-role client, or memory
// for local development without Supabase and for the tests.

export function supabaseStore(db) {
  const one = async (q) => { const { data, error } = await q; if (error) throw new Error(error.message); return data || null; };
  return {
    findByUserHost: (userId, host) => one(db.from('award_claims').select('*').eq('user_id', userId).eq('host', host).maybeSingle()),
    findById: (id) => one(db.from('award_claims').select('*').eq('id', id).maybeSingle()),
    findVerifiedByHost: (host) => one(db.from('award_claims').select('*').eq('host', host).not('verified_at', 'is', null).maybeSingle()),
    listByUser: async (userId) => (await one(db.from('award_claims').select('*').eq('user_id', userId).order('created_at', { ascending: false }))) || [],
    insert: (row) => one(db.from('award_claims').insert(row).select('*').single()),
    update: (id, patch) => one(db.from('award_claims').update(patch).eq('id', id).select('*').single()),
    lastReread: async (claimId) => (await one(db.from('award_reread_requests').select('requested_at').eq('claim_id', claimId).order('requested_at', { ascending: false }).limit(1).maybeSingle()))?.requested_at || null,
    insertReread: (row) => one(db.from('award_reread_requests').insert(row).select('*').single()),
  };
}

export function memoryStore() {
  const claims = [];
  const rereads = [];
  let n = 0;
  const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
  return {
    claims, rereads,
    findByUserHost: async (userId, host) => claims.find((c) => c.user_id === userId && c.host === host) || null,
    findById: async (cid) => claims.find((c) => c.id === cid) || null,
    findVerifiedByHost: async (host) => claims.find((c) => c.host === host && c.verified_at) || null,
    listByUser: async (userId) => claims.filter((c) => c.user_id === userId).reverse(),
    insert: async (row) => { const c = { id: id(), verified_at: null, verified_via: null, kind: null, proof_missing_since: null, created_at: new Date().toISOString(), ...row }; claims.push(c); return c; },
    update: async (cid, patch) => Object.assign(claims.find((c) => c.id === cid), patch),
    lastReread: async (claimId) => rereads.filter((r) => r.claim_id === claimId).map((r) => r.requested_at).sort().at(-1) || null,
    insertReread: async (row) => { const r = { id: id(), status: 'queued', ...row }; rereads.push(r); return r; },
  };
}
