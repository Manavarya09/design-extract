// AES-256-GCM for the credentials stored per project. The key comes from
// AGENCY_SECRET (any string of 32+ characters) through scrypt, and each
// record is bound to its project and host as additional authenticated data,
// so a stored secret cannot be moved to another project or host.

import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';

const SALT = 'designlang-agency-v1';
let cached = { secret: null, key: null };

export function agencySecretProblem(secret = process.env.AGENCY_SECRET) {
  if (!secret || String(secret).length < 32) return 'AGENCY_SECRET must be set to a random string of at least 32 characters.';
  return null;
}

function keyFor(secret) {
  const problem = agencySecretProblem(secret);
  if (problem) throw new Error(problem);
  if (cached.secret !== secret) cached = { secret, key: scryptSync(secret, SALT, 32) };
  return cached.key;
}

// "v1.<iv>.<tag>.<ciphertext>" in base64url.
export function encryptSecret(plain, aad, secret = process.env.AGENCY_SECRET, iv = randomBytes(12)) {
  const c = createCipheriv('aes-256-gcm', keyFor(secret), iv);
  c.setAAD(Buffer.from(String(aad)));
  const ct = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), ct.toString('base64url')].join('.');
}

// Throws on a wrong key, a different aad or any tampering.
export function decryptSecret(blob, aad, secret = process.env.AGENCY_SECRET) {
  const [v, iv, tag, ct] = String(blob).split('.');
  if (v !== 'v1' || !iv || !tag || !ct) throw new Error('unreadable credential');
  const d = createDecipheriv('aes-256-gcm', keyFor(secret), Buffer.from(iv, 'base64url'));
  d.setAAD(Buffer.from(String(aad)));
  d.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([d.update(Buffer.from(ct, 'base64url')), d.final()]).toString('utf8');
}
