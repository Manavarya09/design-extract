// Server-side secrets for docs sites.

import { randomBytes } from 'node:crypto';

export { newVerifyToken } from '../changelog/tokens.js';

// 16 random bytes: 128 bits, unguessable. "d_" keeps it apart from changelog ("u_") tokens.
export function newSiteToken() {
  return `d_${randomBytes(16).toString('base64url')}`;
}
