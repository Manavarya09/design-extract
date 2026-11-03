// POST /api/studio
// Extract a site's design language and return a fully self-contained,
// interactive studio document (HTML) that the page renders in an iframe.
// Reuses the exact same `studioHtml` engine that powers `designlang studio`
// on the CLI, so both surfaces stay in lock-step.
//
// Body:  { url: string }
// 200:   { html, hostname, cached }
// 429:   { error, resetAt, cli }   — shared 2/day demo budget with /api/extract

import { extractDesignLanguage } from '../../../../src/index.js';
import { formatDtcgTokens } from '../../../../src/formatters/dtcg-tokens.js';
import { studioHtml } from '../../../../src/studio.js';
import { validateTargetUrl } from '../../../../website/lib/url-safety.js';
import { checkLiveReadBudget } from '../../../../website/lib/rate-limit.js';
import { claimLiveRun, releaseRun } from '../../../../website/lib/account.js';
import { cacheKey, getCached, putCached } from '../../../../website/lib/cache.js';
import { getBrowserOptions, getLocalBrowserOptions, isBrowserlessFailure } from '../../../../website/lib/browser.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function hostPrefix(u) {
  try { return new URL(u).hostname.replace(/^www\./, '').replace(/[^a-z0-9]+/gi, '-'); }
  catch { return 'site'; }
}

function extractIp(request) {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  const real = request.headers.get('x-real-ip');
  return real ? real.trim() : 'unknown';
}

// Shape the extraction's `design` object into what `studioHtml` expects.
// Missing side-panel fields degrade gracefully inside the studio.
function buildStudioData(design, targetUrl) {
  return {
    prefix: hostPrefix(targetUrl),
    tokens: formatDtcgTokens(design),
    intent: { pageIntent: design.pageIntent, sectionRoles: design.sectionRoles },
    visualDna: design.visualDna || { materialLanguage: design.materialLanguage, imageryStyle: design.imageryStyle },
    library: design.componentLibrary,
    voice: design.voice,
    motion: design.motion,
  };
}

function rateLimited(targetUrl, resetAt) {
  let host = 'site';
  try { host = new URL(targetUrl).hostname; } catch {}
  return Response.json(
    {
      error: 'The site is busy with live reads right now. Try again later, or run it locally: npx designlang ' + host + ' && designlang studio',
      resetAt,
      cli: 'npx designlang ' + host,
    },
    { status: 429, headers: { 'retry-after': String(Math.ceil((resetAt - Date.now()) / 1000)) } }
  );
}

export async function POST(request) {
  let body;
  try { body = await request.json(); }
  catch { return Response.json({ error: 'Invalid JSON body' }, { status: 400 }); }

  const validation = validateTargetUrl(body?.url);
  if (!validation.ok) return Response.json({ error: validation.reason }, { status: validation.status });
  const targetUrl = validation.url;
  const ip = extractIp(request);

  // Live runs need an account: one free run, then a subscription.
  const key = cacheKey(targetUrl);
  const cached = await getCached(key);
  // The claim comes first so only signed-in, entitled callers spend the
  // site-wide budget.
  const claim = await claimLiveRun(request, 'studio', targetUrl);
  if (claim instanceof Response) return claim;
  if (!cached) {
    const budget = await checkLiveReadBudget();
    if (!budget.allowed) {
      await releaseRun(claim);
      return rateLimited(targetUrl, budget.resetAt);
    }
  }

  let design;
  let wasCached = false;
  try {
    if (cached) {
      design = cached.design;
      wasCached = true;
    } else {
      const browserOpts = await getBrowserOptions();
      try {
        design = await extractDesignLanguage(targetUrl, browserOpts);
      } catch (err) {
        // Browserless quota/auth/connection failure — retry once on bundled Chromium.
        if (browserOpts.wsEndpoint && isBrowserlessFailure(err)) {
          design = await extractDesignLanguage(targetUrl, await getLocalBrowserOptions());
        } else {
          // Only a failed read hands the run back, never a later render error.
          await releaseRun(claim);
          throw err;
        }
      }
      await putCached(key, { design });
    }

    const html = studioHtml(buildStudioData(design, targetUrl));
    return Response.json({ html, hostname: hostPrefix(targetUrl), cached: wasCached });
  } catch (err) {
    console.error('[studio] failed', { url: targetUrl, ip, message: err?.message });
    return Response.json({ error: err?.message || 'Extraction failed' }, { status: 500 });
  }
}
