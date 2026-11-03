// STUB: replaced by stream A (website/lib/net-guard.js). Drop this file at
// merge. Only the interface the monitor worker uses is stubbed:
//   createRequestGuard({ cacheMs }) -> (url) => Promise<boolean>
// This version only runs the synchronous URL check; stream A's resolves DNS
// and blocks private addresses on every request.

import { validateTargetUrl } from './url-safety.js';

export function createRequestGuard() {
  return async (url) => {
    try {
      const u = new URL(url);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return u.protocol === 'data:' || u.protocol === 'blob:' || u.protocol === 'about:';
      return validateTargetUrl(url).ok;
    } catch {
      return false;
    }
  };
}
