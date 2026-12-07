// POST /api/motion — motion-only analysis for a URL.
//
// Reuses the same extraction + Blob cache as /api/extract, so a site
// already extracted anywhere on the site loads here for free (cache hit,
// no rate-limit accounting). On a miss it runs one extraction, persists
// it to the shared cache, and returns just the motion slice plus a few
// ready-to-copy exports.

import { extractDesignLanguage } from '../../../../src/index.js';
import { assertPublicUrl } from '../../../lib/net-guard.js';
import { acquireInteractive, busyResponse, laneFor } from '../../../lib/rate-limit.js';
import { claimLiveRun, releaseRun } from '../../../lib/account.js';
import { cacheKey, getCached, putCached } from '../../../lib/cache.js';
import { getBrowserOptions, getLocalBrowserOptions, isBrowserlessFailure } from '../../../lib/browser.js';
import { formatMotionTokens } from '../../../../src/formatters/motion-tokens.js';
import { formatFramerMotion } from '../../../../src/formatters/framer-motion.js';
import { formatMotionCss } from '../../../../src/formatters/motion-css.js';
import { formatMotionOne } from '../../../../src/formatters/motion-one.js';
import { formatMotionTailwind } from '../../../../src/formatters/motion-tailwind.js';
import { formatMotionGsap } from '../../../../src/formatters/motion-gsap.js';
import { formatMotionWaapi } from '../../../../src/formatters/motion-waapi.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function err(status, message, extra) {
  return Response.json({ error: message, ...extra }, { status });
}


// Pull the accent color + meta the dashboard uses for curve/dot tinting.
function present(design, cached) {
  return {
    url: design.meta?.url || '',
    title: design.meta?.title || design.meta?.url || '',
    primary: design.colors?.primary?.hex || design.colors?.accent?.hex || '#ef4444',
    motion: design.motion || null,
    cached: Boolean(cached),
    exports: {
      tokens: formatMotionTokens(design.motion),
      framer: formatFramerMotion(design),
      css: formatMotionCss(design),
      motionone: formatMotionOne(design),
      tailwind: formatMotionTailwind(design),
      gsap: formatMotionGsap(design),
      waapi: formatMotionWaapi(design),
    },
  };
}

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return err(400, 'Invalid JSON body'); }

  const validation = await assertPublicUrl(body?.url);
  if (!validation.ok) return err(validation.status, validation.reason);
  const targetUrl = validation.url;

  // Live runs need an account: 3 free runs, then Pro credits.
  const key = cacheKey(targetUrl);
  const cached = await getCached(key);
  const host = new URL(targetUrl).hostname;
  // The claim comes first so only signed-in, entitled callers take a
  // browser slot.
  const claim = await claimLiveRun(request, 'motion', targetUrl);
  if (claim instanceof Response) return claim;
  if (cached?.design) return Response.json(present(cached.design, true));
  const slot = await acquireInteractive(claim.user?.id, { lane: laneFor(claim) });
  if (slot.busy) {
    await releaseRun(claim);
    return busyResponse(slot.busy, host, slot.queue);
  }

  try {
    return await runLive();
  } finally {
    slot.release();
  }

  async function runLive() {
    const browserOpts = await getBrowserOptions();
    let design;
    try {
      design = await extractDesignLanguage(targetUrl, browserOpts);
    } catch (e) {
      if (browserOpts.wsEndpoint && isBrowserlessFailure(e)) {
        design = await extractDesignLanguage(targetUrl, await getLocalBrowserOptions());
      } else {
        await releaseRun(claim);
        return err(500, e?.message || 'Extraction failed');
      }
    }

    // Persist to the shared cache so the home page / permalink / PDF all hit it.
    await putCached(key, { design });
    return Response.json(present(design, false));
  }
}
