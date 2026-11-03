// The password gate of a docs site.
//
// Passwords are hashed with scrypt (see agency/password.js, which this reuses).
// Attempts are counted in Postgres (dssite_unlock_begin) before the password is
// checked, so the limit holds across instances and parallel guesses. A correct
// password earns an access token: "<expiry>.<hmac>", bound to the site and to
// the current password hash, so changing the password (or removing and setting
// it again) signs every visitor out. The static pages keep the token in
// sessionStorage and send it as X-DS-Access.

import { hashPassword, passwordProblem, signAccess, verifyAccess, verifyPassword } from '../agency/password.js';

export { hashPassword, passwordProblem, verifyPassword };
export const ACCESS_HEADER = 'x-ds-access';
export const ACCESS_SECONDS = 6 * 60 * 60;

export class GateError extends Error {
  constructor(code, message, status = 400, extra = {}) {
    super(message);
    this.code = code;
    this.status = status;
    Object.assign(this, extra);
  }
}

export function accessSecret(env = process.env) {
  const s = env.DS_ACCESS_SECRET || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new GateError('unavailable', 'Docs sites are unavailable right now.', 503);
  return s;
}

// What the token is bound to.
export function scopeOf(site) {
  return `${site.id}.${String(site.password_hash || '').slice(-16)}`;
}

export const isProtected = (site) => !!site?.password_hash;

export function grantAccess(site, secret, now = Date.now()) {
  return signAccess(scopeOf(site), secret, now, ACCESS_SECONDS);
}

// 'open' (no password), 'granted' (a valid token) or 'locked'.
export function gateState(site, token, secret, now = Date.now()) {
  if (!isProtected(site)) return 'open';
  return token && verifyAccess(token, scopeOf(site), secret, now) ? 'granted' : 'locked';
}

// Check a password. `db.rpc` is the Supabase client's. Resolves to
// { token } or throws GateError: 'not_found', 'locked' (retry after .until)
// or 'wrong_password'.
export async function unlock(db, site, password, { secret, now = Date.now() } = {}) {
  const { data, error } = await db.rpc('dssite_unlock_begin', { p_id: site.id });
  if (error) throw new GateError('unavailable', 'Could not check the password. Try again in a minute.', 503);
  if (data?.state === 'missing') throw new GateError('not_found', 'Not found.', 404);
  if (data?.state === 'open') return { token: null };
  if (data?.state === 'locked') {
    throw new GateError('locked', 'Too many attempts. Try again in 15 minutes.', 429, { until: data.until });
  }
  const ok = typeof password === 'string' && await verifyPassword(password, data?.password_hash);
  if (!ok) throw new GateError('wrong_password', 'That password is not right.', 401);
  await db.rpc('dssite_unlock_success', { p_id: site.id });
  return { token: grantAccess({ ...site, password_hash: data.password_hash }, secret, now) };
}
