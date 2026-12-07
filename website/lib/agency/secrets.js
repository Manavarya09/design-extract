// API keys and report-link tokens. Both are long random secrets shown once;
// only a SHA-256 of them is stored. SHA-256 (not a slow hash) is right here
// because the secrets carry 256 bits of randomness, so there is nothing to
// brute-force.

import { createHash, randomBytes } from 'node:crypto';

export const KEY_PREFIX = 'dla_';
const KEY_RE = /^dla_[A-Za-z0-9_-]{43}$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export const sha256Hex = (s) => createHash('sha256').update(String(s)).digest('hex');

// { key, hash, prefix }. `prefix` is the first characters, for display only.
export function generateApiKey(bytes = randomBytes) {
  const key = KEY_PREFIX + bytes(32).toString('base64url');
  return { key, hash: sha256Hex(key), prefix: key.slice(0, 8) };
}

export const looksLikeApiKey = (s) => typeof s === 'string' && KEY_RE.test(s);

// The key from `Authorization: Bearer dla_...` or `X-API-Key`, else null.
export function keyFromHeaders(headers) {
  const get = (n) => (typeof headers.get === 'function' ? headers.get(n) : headers[n]) || '';
  const m = String(get('authorization')).match(/^Bearer\s+(\S+)$/i);
  const candidate = m ? m[1] : String(get('x-api-key')).trim();
  return looksLikeApiKey(candidate) ? candidate : null;
}

// A report link token: 32 random bytes, 43 base64url characters.
export function generateReportToken(bytes = randomBytes) {
  const token = bytes(32).toString('base64url');
  return { token, hash: sha256Hex(token) };
}

export const looksLikeReportToken = (s) => typeof s === 'string' && TOKEN_RE.test(s);
