// Bring-your-own OpenAI or Anthropic keys, encrypted at rest with AES-256-GCM.
//
// The encryption key is derived (HKDF-SHA256) from ASSISTANT_KEY_SECRET and a
// random per-record salt. The user id is bound in as additional authenticated
// data, so a ciphertext copied to another user's row fails to decrypt. The
// stored form is `v1.<salt>.<iv>.<tag>.<ciphertext>` in base64url. Nothing
// here is ever sent to a browser: the API returns only maskKey(key).

import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

import { keyProvider } from '../ai/provider.js';

export const KEY_RE = /^sk-[A-Za-z0-9_-]{20,250}$/;
const INFO = 'designlang-assistant-key-v1';

export function validKeyFormat(key) {
  return typeof key === 'string' && KEY_RE.test(key.trim()) && keyProvider(key) !== null;
}

export function secretConfigured(secret) {
  return typeof secret === 'string' && secret.length >= 16;
}

// "sk-ant-…wxyz" or "sk-…wxyz": enough to recognise the key, nothing that helps use it.
export function maskKey(key) {
  const k = String(key || '');
  return `${keyProvider(k) === 'anthropic' ? 'sk-ant-' : 'sk-'}…${k.slice(-4)}`;
}

function derive(secret, salt) {
  return Buffer.from(hkdfSync('sha256', Buffer.from(secret, 'utf8'), salt, INFO, 32));
}

export function encryptKey(key, secret, userId) {
  if (!secretConfigured(secret)) throw new Error('ASSISTANT_KEY_SECRET must be set (16 characters or more)');
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', derive(secret, salt), iv);
  cipher.setAAD(Buffer.from(String(userId), 'utf8'));
  const ct = Buffer.concat([cipher.update(String(key).trim(), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ['v1', salt, iv, tag, ct].map((p) => (typeof p === 'string' ? p : p.toString('base64url'))).join('.');
}

// The plain key, or null when the record is malformed, was made with another
// secret, or belongs to another user. Never throws on bad input.
export function decryptKey(stored, secret, userId) {
  try {
    if (!secretConfigured(secret)) return null;
    const [v, salt, iv, tag, ct] = String(stored).split('.');
    if (v !== 'v1' || !salt || !iv || !tag || !ct) return null;
    const decipher = createDecipheriv('aes-256-gcm', derive(secret, Buffer.from(salt, 'base64url')), Buffer.from(iv, 'base64url'));
    decipher.setAAD(Buffer.from(String(userId), 'utf8'));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    const out = Buffer.concat([decipher.update(Buffer.from(ct, 'base64url')), decipher.final()]).toString('utf8');
    return validKeyFormat(out) ? out : null;
  } catch {
    return null;
  }
}
