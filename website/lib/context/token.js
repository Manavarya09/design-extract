// Context tokens: dlk_ + 32 random bytes (base64url). Shown once, stored as a
// SHA-256 hash. 256 bits of randomness means an unsalted fast hash is enough:
// there is nothing to brute-force.

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const TOKEN_RE = /^dlk_[A-Za-z0-9_-]{43}$/;

export function generateToken() {
  const secret = randomBytes(32).toString('base64url');
  const token = `dlk_${secret}`;
  return { token, hash: hashToken(token), prefix: token.slice(0, 8) };
}

export function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

export function bearerToken(request) {
  const m = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') || '');
  return m && TOKEN_RE.test(m[1]) ? m[1] : null;
}

export function sameHash(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}
