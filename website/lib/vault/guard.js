// Seam to stream A (SSRF guard). Everything else in the Vault imports the
// guard from here, so merging stream A is a two-line change in this file:
// re-export assertPublicUrl from ../url-safety.js and createRequestGuard from
// ../net-guard.js (plan section 9), and delete the stubs below.

import { validateTargetUrl } from '../url-safety.js';

// The stubs fail closed. They only let anything through under the test
// runner (NODE_ENV=test) or when STUB_ALLOW=1 is set on purpose for local
// development. Never set STUB_ALLOW on a server.
function stubOpen() {
  return process.env.NODE_ENV === 'test' || process.env.STUB_ALLOW === '1';
}

// STUB: replaced by stream A. Refuses every URL unless the stub is open, and
// then applies only the existing string checks, which do not resolve DNS or
// follow redirects.
export async function assertPublicUrl(raw) {
  if (!stubOpen()) {
    return { ok: false, status: 503, reason: 'Reading sites is switched off until the network guard is installed.' };
  }
  return validateTargetUrl(raw);
}

// STUB: replaced by stream A. Blocks every request the page makes unless the
// stub is open, so a browser can load nothing if the real guard never lands.
export function createRequestGuard() {
  return async () => stubOpen();
}
