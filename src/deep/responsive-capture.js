// Responsive extraction: the page at mobile 390, tablet 834 and desktop 1440
// with real device emulation, per-breakpoint tokens, what changes between
// them, a screenshot at each width, and the exact widths layouts flip at.
//
// Opt-in. Nothing here runs unless captureResponsiveDeep is called (hosted
// "deep options", or the CLI's --responsive-deep). All traffic goes through
// the guarded session.

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { dismissConsent } from '../utils/consent.js';
import { DEVICES, SCAN_LADDER, WIDTHS } from './devices.js';
import { measureLayout, signatureOf } from './responsive-measure.js';
import {
  bisectBoundary, computeResponsiveDeltas, findChangePoints, summarizeDeltas,
} from './responsive-delta.js';
import { chooseScreens, toResponsiveDtcg, toTailwindResponsive } from './responsive-tokens-out.js';
import { loadAndSettle, openSession, withDeadline } from './session.js';

export const RESPONSIVE_LIMITS = Object.freeze({
  totalMs: 70_000,        // the whole capture
  perDeviceMs: 20_000,    // load, measure and screenshot of one device
  scanMs: 14_000,         // looking for exact flip widths
  maxShotHeight: 3200,    // css px kept from the top of the page
  shotQuality: 70,
});

const settleResize = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

async function measureAt(page, width, height = 900) {
  await page.setViewportSize({ width, height });
  await settleResize(page).catch(() => {});
  await page.waitForTimeout(60);
  return page.evaluate(measureLayout);
}

/** Scan widths for flips and bisect each to the exact pixel. */
async function scanBoundaries(page, { budgetMs, ladder = SCAN_LADDER }) {
  const started = Date.now();
  const cache = new Map(); // width -> signature
  const sigAt = async (w) => {
    if (!cache.has(w)) cache.set(w, signatureOf(await measureAt(page, w)));
    return cache.get(w);
  };
  const rungs = [];
  for (const w of ladder) {
    if (Date.now() - started > budgetMs) break;
    rungs.push({ width: w, values: await sigAt(w) });
  }
  const points = findChangePoints(rungs);
  const boundaries = {};
  for (const [id, info] of Object.entries(points)) {
    if (info.fluid) { boundaries[id] = { fluid: true, points: [] }; continue; }
    const found = [];
    for (const { lo, hi } of info.brackets) {
      const base = (await sigAt(lo))[id];
      const sameAsNarrow = async (w) => {
        if (Date.now() - started > budgetMs) throw new Error('scan budget');
        const v = (await sigAt(w))[id];
        return typeof base === 'number' && typeof v === 'number' ? Math.abs(v - base) < 1 : v === base;
      };
      try {
        const r = await bisectBoundary(lo, hi, sameAsNarrow, { maxEvals: 10 });
        found.push({ at: r.at, approximate: r.approximate });
      } catch {
        found.push({ at: lo, approximate: true });
      }
    }
    boundaries[id] = { fluid: false, points: found };
  }
  return { boundaries, scanned: rungs.length, ms: Date.now() - started };
}

/**
 * @param url
 * @param options  session options (executablePath, browserArgs, channel, requestGuard,
 *                 egressProxy, headers, cookies, insecure, userAgent) plus
 *                 outDir (where screenshots go; omit to skip them) and limits overrides.
 */
export async function captureResponsiveDeep(url, options = {}) {
  const limits = { ...RESPONSIVE_LIMITS, ...(options.limits || {}) };
  const outDir = options.outDir ? join(options.outDir, 'responsive') : null;
  if (outDir) mkdirSync(outDir, { recursive: true });
  const started = Date.now();
  const errors = [];
  const measures = {};
  const screenshots = {};

  const session = await openSession({ ...options, url });
  try {
    // Mobile first: the smallest screen is where layouts change most.
    for (const device of DEVICES) {
      if (Date.now() - started > limits.totalMs - limits.scanMs) { errors.push({ device: device.id, error: 'out of time' }); continue; }
      const work = (async () => {
        const context = await session.newContext({
          viewport: { width: device.width, height: device.height },
          deviceScaleFactor: device.deviceScaleFactor,
          isMobile: device.isMobile,
          hasTouch: device.hasTouch,
          ...((device.userAgent || options.userAgent) && { userAgent: device.userAgent || options.userAgent }),
        });
        try {
          const page = await context.newPage();
          await loadAndSettle(page, url);
          await dismissConsent(page).catch(() => null);
          await page.waitForTimeout(250);
          measures[device.id] = await page.evaluate(measureLayout);
          if (outDir) {
            // Scroll once so reveal-on-scroll sections are painted in the picture.
            await page.evaluate(async () => {
              const h = document.documentElement.scrollHeight;
              for (let y = 0; y < Math.min(h, 6000); y += window.innerHeight * 0.8) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); }
              window.scrollTo(0, 0);
            }).catch(() => {});
            await page.waitForTimeout(500);
            const m = measures[device.id];
            const height = Math.max(device.height, Math.min(m.docHeight || device.height, limits.maxShotHeight));
            const file = `${device.id}.jpg`;
            await page.screenshot({
              path: join(outDir, file), type: 'jpeg', quality: limits.shotQuality, fullPage: true, scale: 'css',
              clip: { x: 0, y: 0, width: device.width, height },
            });
            screenshots[device.id] = `responsive/${file}`;
          }
        } finally {
          await context.close().catch(() => {});
        }
      })();
      const done = await withDeadline(work.then(() => true), limits.perDeviceMs, false).catch((err) => { errors.push({ device: device.id, error: String(err?.message || err).slice(0, 200) }); return null; });
      if (done === false) errors.push({ device: device.id, error: 'timed out' });
    }

    if (!Object.keys(measures).length) {
      throw Object.assign(new Error('Could not load the page at any of the three widths.'), { code: 'responsive_failed', errors });
    }

    // Where do layouts flip? A plain desktop context, resized in place.
    let boundaries = {};
    let scan = { scanned: 0, ms: 0 };
    const remaining = limits.totalMs - (Date.now() - started);
    if (remaining > 3000 && options.scan !== false) {
      try {
        const context = await session.newContext({ viewport: { width: 1440, height: 900 }, ...(options.userAgent && { userAgent: options.userAgent }) });
        try {
          const page = await context.newPage();
          await loadAndSettle(page, url);
          await dismissConsent(page).catch(() => null);
          const res = await withDeadline(scanBoundaries(page, { budgetMs: Math.min(limits.scanMs, remaining - 1500) }), Math.min(limits.scanMs, remaining) + 2000, null);
          if (res) { boundaries = res.boundaries; scan = { scanned: res.scanned, ms: res.ms }; }
        } finally {
          await context.close().catch(() => {});
        }
      } catch (err) {
        errors.push({ device: 'scan', error: String(err?.message || err).slice(0, 200) });
      }
    }

    const deltas = computeResponsiveDeltas(measures, { widths: WIDTHS, boundaries });
    const screens = chooseScreens(boundaries, WIDTHS);
    const dtcg = toResponsiveDtcg(measures, { widths: WIDTHS, breakpoints: { tablet: screens.tablet.width, desktop: screens.desktop.width } });
    const tailwind = toTailwindResponsive(measures, { widths: WIDTHS, boundaries });

    return {
      version: 1,
      url,
      capturedAt: new Date().toISOString(),
      devices: DEVICES.map(({ userAgent, ...d }) => ({ ...d, emulated: !!measures[d.id] })),
      measures,
      screenshots,
      boundaries,
      scan,
      deltas,
      summary: summarizeDeltas(deltas),
      tokens: { dtcg, tailwind },
      errors,
      ms: Date.now() - started,
    };
  } finally {
    await session.close();
  }
}
