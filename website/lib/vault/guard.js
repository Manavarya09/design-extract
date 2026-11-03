// Seam to stream A (SSRF guard). Everything else in the Vault imports the
// guard from here, so merging stream A is a two-line change in this file.

import { validateTargetUrl } from '../url-safety.js';

// STUB: replaced by stream A. Re-export assertPublicUrl and createRequestGuard
// from ../url-safety.js and ../net-guard.js, and delete the two functions below.
export async function assertPublicUrl(raw) {
  return validateTargetUrl(raw);
}

// STUB: replaced by stream A. Allows every request; the real guard checks each
// request the page makes against the private ranges.
export function createRequestGuard() {
  return async () => true;
}
