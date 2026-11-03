// POST /api/extract
// Streaming NDJSON: one JSON event per line.
// Events:
//   { type:'cache', cached:true }               — if served from Blob
//   { type:'stage', name:'crawl'|... }           — progress markers
//   { type:'token', category, path, value, $type } — one per semantic token
//   { type:'summary', summary }
//   { type:'files', files }                      — final, full file map
//   { type:'error', error }                      — terminal failure

import { extractDesignLanguage } from '../../../../src/index.js';
import { assertPublicUrl } from '../../../../website/lib/net-guard.js';
import { guardController } from '../../../../website/lib/stream-guard.js';
import { acquireInteractive, busyResponse, laneFor } from '../../../../website/lib/rate-limit.js';
import { claimLiveRun, releaseRun } from '../../../../website/lib/account.js';
import { cacheKey, getCached, putCached } from '../../../../website/lib/cache.js';
import { buildFiles, buildSummary } from '../../../../website/lib/build-files.js';
import { wantsTheatre, frameEvent, THEATRE_SCREENCAST_OPTS } from '../../../../website/lib/theatre.js';
import { browserMemoryArgs } from '../../../../website/lib/ops/limits.js';
import { recordReel, loadReel, buildReplayTimeline } from '../../../../website/lib/reel.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// A live read with the screencast on a cold Chromium ran past 60s and was killed
// mid-stream. 300s is the Fluid Compute default.
export const maxDuration = 300;

const STAGES = [
  'crawl',
  'colors',
  'typography',
  'spacing',
  'shadows',
  'borders',
  'components',
  'regions',
  'a11y',
  'score',
];

// Bundled Chromium via @sparticuz on Vercel/Lambda; bare launch in dev.
async function getLocalBrowserOptions() {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const chromium = (await import('@sparticuz/chromium')).default;
    return {
      executablePath: await chromium.executablePath(),
      browserArgs: [...chromium.args, ...browserMemoryArgs()],
    };
  }
  return { browserArgs: browserMemoryArgs() };
}

async function getBrowserOptions() {
  // Preferred path: connect to a remote Playwright browser (Browserless v2).
  // No Chromium binary on the function — cold starts drop from ~3s to ~50ms,
  // and the heavy work runs on Browserless's infra, not Vercel CPU minutes.
  if (process.env.BROWSERLESS_TOKEN) {
    const region = process.env.BROWSERLESS_REGION || 'production-sfo';
    return {
      wsEndpoint: `wss://${region}.browserless.io/?token=${process.env.BROWSERLESS_TOKEN}`,
    };
  }
  return getLocalBrowserOptions();
}

// A Browserless failure (quota exhausted → 401, region down, ws error)
// should not break extraction — it just means we fall back to the
// bundled Chromium for that request.
function isBrowserlessFailure(err) {
  const m = String(err?.message || err || '').toLowerCase();
  return (
    m.includes('browserless') ||
    m.includes('401') ||
    m.includes('unauthorized') ||
    m.includes('usage limit') ||
    m.includes('connectovercdp') ||
    m.includes('websocket')
  );
}

function ndjson(obj) {
  return new TextEncoder().encode(JSON.stringify(obj) + '\n');
}

// Walk a DTCG token tree and yield every leaf ({ $value, $type }).
function* walkDtcgTokens(tree, path = []) {
  if (!tree || typeof tree !== 'object') return;
  if (tree.$value !== undefined && tree.$type !== undefined) {
    yield { path: path.join('.'), value: tree.$value, $type: tree.$type };
    return;
  }
  for (const key of Object.keys(tree)) {
    if (key.startsWith('$')) continue;
    yield* walkDtcgTokens(tree[key], [...path, key]);
  }
}

function extractIp(request) {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  const real = request.headers.get('x-real-ip');
  if (real) return real.trim();
  return 'unknown';
}

// Emit cached payload as a simulated stream so the hero paints consistently.
// With `theatre` on and a recorded reel present, replays the real screencast
// (frames merged with the token paint) so a cache hit still looks live.
// Hosts the homepage hero replays for everyone. A replay of anything else
// stays idle until the visitor submits it as a real (signed-in) read.
const DEMO_REPLAY_HOSTS = new Set(['stripe.com']);

async function streamCached(controller, cached, targetUrl, hash, theatre = false, { withFiles = true } = {}) {
  controller.enqueue(ndjson({ type: 'cache', cached: true }));
  // Permalink up front — the client can rewrite the URL bar to /x/<hash>
  // before any heavy paint, so refresh-and-share works during the stream.
  controller.enqueue(ndjson({ type: 'permalink', hash }));

  // Re-derive DTCG tokens from the cached design so the token-by-token paint
  // still happens on a cache hit.
  const { files, dtcg } = buildFiles(cached.design, targetUrl);
  const tokens = [];
  for (const { path, value, $type } of walkDtcgTokens(dtcg)) {
    tokens.push({ category: path.split('.')[1] || 'misc', path, value, $type });
  }
  const summary = buildSummary(cached.design);

  if (theatre) {
    const reel = await loadReel(hash);
    if (reel) {
      const { steps } = buildReplayTimeline({ frames: reel.frames, tokens, stages: STAGES, summary, files });
      for (const { delayMs, event } of steps) {
        if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
        if (!withFiles && event?.type === 'files') continue;
        controller.enqueue(ndjson(event));
      }
      return;
    }
  }

  for (const stage of STAGES) {
    controller.enqueue(ndjson({ type: 'stage', name: stage }));
    await new Promise((r) => setTimeout(r, 40));
  }
  for (const tok of tokens) controller.enqueue(ndjson({ type: 'token', ...tok }));
  controller.enqueue(ndjson({ type: 'summary', summary }));
  if (withFiles) controller.enqueue(ndjson({ type: 'files', files }));
}

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const validation = await assertPublicUrl(body?.url);
  if (!validation.ok) {
    return Response.json({ error: validation.reason }, { status: validation.status });
  }
  const targetUrl = validation.url;

  const ip = extractIp(request);
  const theatre = wantsTheatre(body, request.url);
  // Autoplay: replay a recorded reel if one exists, but NEVER launch a browser.
  // Keeps the homepage hero free to loop without burning compute per visitor.
  const replayOnly = body?.replayOnly === true;

  // Cache hit serves free — no rate-limit accounting, repeats cost nothing.
  const key = cacheKey(targetUrl);
  const cached = await getCached(key);

  // A replay never bills and never launches a browser: page loads call it,
  // so charging here would spend a credit on every visit. Only the homepage
  // demo hosts replay, and without the downloadable files.
  const demoHost = new URL(targetUrl).hostname.replace(/^www\./, '');
  if (replayOnly && cached && DEMO_REPLAY_HOSTS.has(demoHost)) {
    const free = new ReadableStream({
      async start(controller) {
        try { await streamCached(controller, cached, targetUrl, key, theatre, { withFiles: false }); }
        catch { controller.enqueue(ndjson({ type: 'idle' })); }
        controller.close();
      },
    });
    return new Response(free, {
      headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  if (replayOnly) {
    const idle = new ReadableStream({
      start(controller) {
        controller.enqueue(ndjson({ type: 'idle' }));
        controller.close();
      },
    });
    return new Response(idle, {
      headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' },
    });
  }

  // Live runs need an account: 3 free runs, then Pro credits. Replays
  // (replayOnly, above) stay open so the homepage hero can loop for everyone.
  // The claim comes first so only signed-in, entitled callers take a
  // browser slot.
  const host = new URL(targetUrl).hostname;
  const claim = await claimLiveRun(request, 'extract', targetUrl);
  if (claim instanceof Response) return claim;
  // A fresh read launches a browser, so it takes one of the few slots; a cache
  // hit costs a credit but no browser. The slot is held until the stream ends.
  let release = () => {};
  if (!cached) {
    const slot = await acquireInteractive(claim.user?.id, { lane: laneFor(claim) });
    if (slot.busy) {
      await releaseRun(claim);
      return busyResponse(slot.busy, host, slot.queue);
    }
    release = slot.release;
  }

  // Set once the result reaches the client; after that a failure (cache or
  // reel write) must not hand the run back.
  let delivered = false;
  // The slot is held until the browser work has actually ended. A client that
  // disconnects only stops the writes (the guard drops them); it neither frees
  // the slot early nor makes a finished read refundable.
  let out;
  const stream = new ReadableStream({
    async start(rawController) {
      const controller = (out = guardController(rawController));
      try {
        if (cached) {
          await streamCached(controller, cached, targetUrl, key, theatre);
          controller.close();
          return;
        }

        // Pre-stage markers — best-effort progress since extraction is atomic.
        // Emit the permalink hash early so the URL bar can rewrite to /x/<hash>
        // before the heavy paint begins.
        controller.enqueue(ndjson({ type: 'permalink', hash: key }));
        controller.enqueue(ndjson({ type: 'stage', name: 'crawl' }));

        const browserOpts = await getBrowserOptions();

        // Theatre: a frame sink that streams what Chromium paints, live, into
        // the same NDJSON response. Opt-in only — undefined otherwise, so the
        // crawler skips the screencast entirely.
        const reelFrames = [];
        const onScreencastFrame = theatre
          ? (frame) => {
              reelFrames.push(frame); // captured once, replayed on cache hits
              try { controller.enqueue(ndjson(frameEvent(frame))); } catch { /* stream closed */ }
            }
          : undefined;
        // The viewport screenshot rides along in the cache, so "Save as a project"
        // keeps it with the snapshot instead of saving one with no picture.
        const theatreOpts = {
          viewportScreenshot: true,
          ...(theatre && { onScreencastFrame, screencastOpts: THEATRE_SCREENCAST_OPTS }),
        };

        let design;
        try {
          design = await extractDesignLanguage(targetUrl, { ...browserOpts, ...theatreOpts });
        } catch (err) {
          // Browserless quota / auth / connection failure — retry once on
          // the bundled Chromium so a dead remote browser never takes the
          // whole extractor down.
          if (browserOpts.wsEndpoint && isBrowserlessFailure(err)) {
            console.warn('[extract] browserless failed, falling back to bundled chromium', err?.message);
            const fallback = await getLocalBrowserOptions();
            design = await extractDesignLanguage(targetUrl, { ...fallback, ...theatreOpts });
          } else {
            throw err;
          }
        }

        // Post-stage markers once extraction resolves.
        for (const stage of STAGES.slice(1)) {
          controller.enqueue(ndjson({ type: 'stage', name: stage }));
        }

        const { files, dtcg } = buildFiles(design, targetUrl);

        // Token-by-token paint — every DTCG leaf becomes its own event.
        for (const { path, value, $type } of walkDtcgTokens(dtcg)) {
          const category = path.split('.')[1] || 'misc';
          controller.enqueue(ndjson({ type: 'token', category, path, value, $type }));
        }

        controller.enqueue(ndjson({ type: 'summary', summary: buildSummary(design) }));
        controller.enqueue(ndjson({ type: 'files', files }));
        delivered = true;

        // Persist BEFORE the stream closes. On serverless the instance is
        // frozen once the response ends, so a fire-and-forget write gets
        // killed mid-flight — leaving /x/<hash> and /api/pdf/<hash> with no
        // cached design to render (the source of "downloaded PDF won't open").
        await putCached(key, { design });

        // Record the screencast reel so cache hits can replay this exact run.
        if (theatre && reelFrames.length) {
          await recordReel(key, reelFrames);
        }
      } catch (err) {
        console.error('[extract] failed', { url: targetUrl, ip, message: err?.message });
        // A failed read shouldn't use up someone's only free run.
        if (!delivered) await releaseRun(claim);
        controller.enqueue(ndjson({ type: 'error', error: err?.message || 'Extraction failed' }));
      } finally {
        release();
        controller.close();
      }
    },
    cancel() { out?.cancel(); },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'application/x-ndjson; charset=utf-8',
      'cache-control': 'no-store',
      'x-accel-buffering': 'no',
    },
  });
}
