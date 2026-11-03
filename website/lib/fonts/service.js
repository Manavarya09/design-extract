// Server side of Font intelligence: read a finished extraction's fonts, fetch the
// font files through net-guard, and build the report.
//
// Font files are fetched into memory, read, and dropped. Every fetch is checked
// by net-guard (syntax and port rules, then a DNS check that refuses any
// non-public answer) and the connection goes to the address that check returned,
// so the answer cannot change between the check and the connect. Files are
// capped in size, count and time (see src/font-intel/identify.js and fetch.js).

import { assertPublicUrl, createHostChecker } from '../net-guard.js';
import { fetchFontBytes } from '../../../src/font-intel/fetch.js';
import { identifyFonts } from '../../../src/font-intel/identify.js';
import { buildReport } from './report.js';

// No caching: each fetch resolves the name afresh and connects to that answer.
const checker = createHostChecker({ cacheMs: 0 });

export async function guardedFetchBytes(url, opts = {}) {
  const v = await assertPublicUrl(url, { checker });
  if (!v.ok) return { ok: false, reason: 'blocked' };
  return fetchFontBytes(v.url, { ...opts, checker });
}

/**
 * @param {object} design  result of extractDesignLanguage
 * @param {{ tier: 'free'|'pro', fetchBytes?: Function, now?: Date }} opts
 */
export async function analyseDesign(design, { tier = 'free', fetchBytes = guardedFetchBytes, now } = {}) {
  const url = design?.meta?.url || '';
  const block = { ...(design?.fonts || {}), fonts: design?.fonts?.fonts || [], loadedFiles: design?.fonts?.loadedFiles || [] };
  const identified = await identifyFonts(block, {
    baseUrl: url,
    detail: tier === 'pro' ? 'full' : 'basic',
    checker,
    fetchBytes,
    usedFamilies: design?.typography?.families || [],
  });
  return buildReport({ url, identified, typography: design?.typography, tier, now });
}
