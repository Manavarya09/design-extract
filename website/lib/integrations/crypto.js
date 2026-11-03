// Encryption for integration secrets (Slack webhook URLs).
//
// AES-256-GCM. The key is derived from INTEGRATIONS_SECRET with HKDF and a
// random per-record salt, so one leaked ciphertext tells nothing about
// another. Format: v1.<salt>.<iv>.<tag>.<ciphertext>, all base64url.

import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

const VERSION = 'v1';
const INFO = 'designlang-integrations-v1';
export const MIN_SECRET_LENGTH = 32;

function keyFor(secret, salt) {
  if (typeof secret !== 'string' || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`INTEGRATIONS_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters`);
  }
  return Buffer.from(hkdfSync('sha256', secret, salt, INFO, 32));
}

export function encryptSecret(plain, secret) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFor(secret, salt), iv);
  const ct = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const parts = [salt, iv, cipher.getAuthTag(), ct].map((b) => b.toString('base64url'));
  return [VERSION, ...parts].join('.');
}

// Throws on a wrong secret, a tampered value or an unknown format.
export function decryptSecret(blob, secret) {
  const [v, salt, iv, tag, ct] = String(blob || '').split('.');
  if (v !== VERSION || !salt || !iv || !tag || !ct) throw new Error('unrecognised secret format');
  const decipher = createDecipheriv('aes-256-gcm', keyFor(secret, Buffer.from(salt, 'base64url')), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(ct, 'base64url')), decipher.final()]).toString('utf8');
}

export function integrationsConfigured(env = process.env) {
  return typeof env.INTEGRATIONS_SECRET === 'string' && env.INTEGRATIONS_SECRET.length >= MIN_SECRET_LENGTH;
}
