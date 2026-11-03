// Encryption for pasted GitHub tokens: AES-256-GCM with a key derived from the
// DEBT_SECRET env var (HKDF-SHA256). The stored form is
//
//   v1.<iv>.<tag>.<ciphertext>      (base64url parts)
//
// The authenticated data binds a ciphertext to the user and repo it was saved
// for, so a copied value does not decrypt anywhere else. DEBT_SECRET_PREVIOUS
// (optional) is tried on decrypt, for rotating the secret. Nothing here logs,
// and errors never include the plaintext or the secret.

import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

const MIN_SECRET = 32;

export class SecretError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

export function debtSecretConfigured(env = process.env) {
  return String(env.DEBT_SECRET || '').length >= MIN_SECRET;
}

function keyFrom(secret) {
  const s = String(secret || '');
  if (s.length < MIN_SECRET) throw new SecretError('no_secret', `DEBT_SECRET must be set to at least ${MIN_SECRET} characters.`);
  return Buffer.from(hkdfSync('sha256', s, 'designlang-debt-v1', 'github-token', 32));
}

const aad = (userId, repo) => Buffer.from(`user:${userId}|repo:${String(repo).toLowerCase()}`);
const b64 = (buf) => Buffer.from(buf).toString('base64url');

export function encryptToken(plain, { userId, repo }, env = process.env) {
  const key = keyFrom(env.DEBT_SECRET);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(aad(userId, repo));
  const ct = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return `v1.${b64(iv)}.${b64(cipher.getAuthTag())}.${b64(ct)}`;
}

function open(stored, ctx, secret) {
  const [v, iv, tag, ct] = String(stored).split('.');
  if (v !== 'v1' || !iv || !tag || !ct) throw new SecretError('bad_format', 'Stored token is not in a known format.');
  const decipher = createDecipheriv('aes-256-gcm', keyFrom(secret), Buffer.from(iv, 'base64url'));
  decipher.setAAD(aad(ctx.userId, ctx.repo));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(ct, 'base64url')), decipher.final()]).toString('utf8');
}

export function decryptToken(stored, ctx, env = process.env) {
  const secrets = [env.DEBT_SECRET, env.DEBT_SECRET_PREVIOUS].filter(Boolean);
  if (!secrets.length) throw new SecretError('no_secret', 'DEBT_SECRET is not set.');
  for (const s of secrets) {
    try { return open(stored, ctx, s); } catch (e) { if (e instanceof SecretError && e.code === 'bad_format') throw e; }
  }
  throw new SecretError('decrypt_failed', 'The stored token could not be decrypted. Reconnect the repo.');
}

/** Last four characters, for showing which token is connected. */
export const tokenHint = (token) => String(token).slice(-4);

/** Replace any occurrence of the token in text (error messages, logs). */
export function redact(text, token) {
  let out = String(text ?? '');
  if (token) out = out.split(token).join('[token]');
  return out.replace(/github_pat_[A-Za-z0-9_]+/g, '[token]').replace(/gh[pousr]_[A-Za-z0-9]{20,}/g, '[token]');
}
