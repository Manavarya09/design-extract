// Server-side secrets for public changelogs.

import { randomBytes } from 'node:crypto';

// 16 random bytes: 128 bits, unguessable.
export function newToken() {
  return `u_${randomBytes(16).toString('base64url')}`;
}

export function newVerifyToken() {
  return randomBytes(16).toString('hex');
}
