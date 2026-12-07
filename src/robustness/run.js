// The robustness matrix: re-render a page under stress and score how it holds.
//
// One browser, one context per condition, run one after another (never in
// parallel). Every context goes through the guarded session, so in hosted mode
// each request passes the same network guard and egress proxy as an extraction.
// Every step has a time cap: a condition that cannot finish is recorded as such
// and the run moves on, and a condition that would not fit in what is left of
// the total budget is skipped, not started.
//
// Tiers. 'free' (the CLI) runs the baseline, the 320px reflow check, the
// colour-vision pack and the WCAG 2.2 checks. 'pro' (hosted, credits) runs the
// whole matrix.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { dismissConsent } from '../utils/consent.js';
import { loadAndSettle, openSession, withDeadline } from '../deep/session.js';
import {
  applyPseudoLoc, applyRtl, applyTextZoom, conditionProbe, freezeMotion, inspectPage, sampleFocus, settleAnimations,
} from './page-checks.js';
import { pseudoLocalize } from './pseudo-loc.js';
import {
  CVD_TYPES, colorOnlyFindings, confusablePairs, hexToRgb, simulateAll,
} from './cvd.js';
import { evaluateContrast, evaluateFocus, evaluateTargetSize } from './wcag22.js';
import {
  CONDITIONS, CONDITION_IDS, FREE_CONDITION_IDS, conditionInfo, conditionScore, conditionStatus, countIssues, scoreMatrix,
} from './score.js';

export const ROBUSTNESS_LIMITS = Object.freeze({
  totalMs: 85_000,        // the whole matrix
  conditionMs: 16_000,    // one condition: load, measure, screenshot
  baselineMs: 30_000,     // the baseline also does the WCAG 2.2 and colour-vision work
  navMs: 14_000,
  idleMs: 2_500,
  focusMs: 5_000,
  focusStops: 18,
  maxShotHeight: 2_400,
  maxShotWidth: 1_280,
  shotQuality: 55,
  cvdWidth: 640,
  maxIssues: 12,
});

const DESKTOP = { width: 1280, height: 800 };

// How each condition is set up and what is measured in it. `diff` drops
// anything the baseline already had, so a page is not blamed for a flaw it has
// in every condition.
const SPECS = {
  baseline: { ctx: { viewport: DESKTOP }, checks: ['layout', 'contrast', 'targets', 'signals'] },
  rtl: { ctx: { viewport: DESKTOP }, mutate: 'rtl', checks: ['layout'], diff: true },
  zoom200: { ctx: { viewport: DESKTOP }, mutate: 'zoom', checks: ['layout'], diff: true },
  reflow320: { ctx: { viewport: { width: 320, height: 640 } }, checks: ['layout'], diff: false },
  forcedColors: { ctx: { viewport: DESKTOP, forcedColors: 'active' }, checks: ['controls', 'contrast'], diff: true },
  reducedMotion: { ctx: { viewport: DESKTOP, reducedMotion: 'reduce' }, checks: ['motion'], pixelMotion: true },
  contrastMore: { ctx: { viewport: DESKTOP, contrast: 'more' }, checks: ['contrast'], diff: true },
  dark: { ctx: { viewport: DESKTOP, colorScheme: 'dark' }, checks: ['contrast'], diff: true },
  longText: { ctx: { viewport: DESKTOP }, mutate: 'pseudo', checks: ['layout'], diff: true },
};

// Run the conditions that matter most first, so a tight budget drops the least.
const RUN_ORDER = ['reflow320', 'zoom200', 'longText', 'rtl', 'forcedColors', 'reducedMotion', 'dark', 'contrastMore'];

const raf2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

async function settle(page, ms = 150) {
  await page.evaluate(raf2).catch(() => {});
  await page.waitForTimeout(ms);
}

function trimIssue(i) {
  const o = { ...i };
  if (o.text) o.text = String(o.text).slice(0, 80);
  if (o.selector) o.selector = String(o.selector).slice(0, 160);
  if (o.other) o.other = String(o.other).slice(0, 160);
  return o;
}

async function shoot(page, L, { png = false, motion = false } = {}) {
  // An entrance effect that started after the page was measured (a hero that
  // fades in once its script hydrates) would be caught at opacity 0 and leave
  // the picture blank where the issues are; finish it first. Not under the
  // reduced-motion condition, whose picture should show what keeps moving.
  if (!motion) await page.evaluate(settleAnimations).catch(() => 0);
  const dims = await page.evaluate(() => ({
    w: Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0, innerWidth),
    h: Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0, innerHeight),
    vw: innerWidth,
  }));
  const width = Math.max(1, Math.min(Math.max(dims.vw, dims.w), L.maxShotWidth));
  const height = Math.max(1, Math.min(dims.h, L.maxShotHeight));
  return page.screenshot({
    type: png ? 'png' : 'jpeg', ...(png ? {} : { quality: L.shotQuality }),
    clip: { x: 0, y: 0, width, height }, fullPage: true, timeout: 8000,
  });
}

// The top-left `size` of a PNG, re-encoded (the baseline shot is full page).
function cropPng(buf, size) {
  try {
    const src = PNG.sync.read(buf);
    const w = Math.min(size.width, src.width), h = Math.min(size.height, src.height);
    const out = new PNG({ width: w, height: h });
    for (let y = 0; y < h; y++) src.data.copy(out.data, y * w * 4, y * src.width * 4, y * src.width * 4 + w * 4);
    return PNG.sync.write(out);
  } catch { return null; }
}

function pixelChange(a, b) {
  try {
    const pa = PNG.sync.read(a), pb = PNG.sync.read(b);
    if (pa.width !== pb.width || pa.height !== pb.height) return 1;
    const changed = pixelmatch(pa.data, pb.data, null, pa.width, pa.height, { threshold: 0.1 });
    return changed / (pa.width * pa.height);
  } catch { return 0; }
}

async function walkFocus(page, L) {
  await page.evaluate(freezeMotion).catch(() => {});
  await page.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }).catch(() => {});
  const stops = [];
  const seen = new Set();
  const until = Date.now() + L.focusMs;
  let empty = 0;
  for (let i = 0; i < L.focusStops && Date.now() < until; i++) {
    await page.keyboard.press('Tab');
    const s = await page.evaluate(sampleFocus).catch(() => null);
    if (!s) { if (++empty >= 2) break; continue; }
    const id = `${s.selector}|${s.text}`;
    if (seen.has(id)) break; // the focus order has gone all the way round
    seen.add(id);
    stops.push(s);
  }
  return stops;
}

// Where an issue is, whatever its colours or wording: the same element
// failing the same way in the baseline is not new under a condition, even when
// the condition changed its colours (dark mode) or its text (long text).
export function issueSpot(i) {
  return `${i.type}@${i.selector || ''}${i.other ? `|${i.other}` : ''}`;
}

// What the page reports for one condition, as issues.
export function issuesFor(spec, inspected, baseline) {
  const issues = [];
  const baseKeys = spec.diff && baseline ? baseline.keys : new Set();
  if (inspected.layout) for (const i of inspected.layout.issues) issues.push(i);
  if (inspected.controls) for (const i of inspected.controls.issues) issues.push(i);
  if (inspected.motion) for (const i of inspected.motion.issues) issues.push(i);
  if (inspected.contrast) for (const i of evaluateContrast(inspected.contrast).failures) issues.push(i);
  return issues.filter((i) => !baseKeys.has(i.key) && !baseKeys.has(issueSpot(i))).map(trimIssue);
}

const TRANSIENT_NET = /ERR_(TUNNEL_CONNECTION_FAILED|CONNECTION_(RESET|CLOSED|REFUSED|FAILED)|EMPTY_RESPONSE|NETWORK_CHANGED|HTTP2_PROTOCOL_ERROR|TIMED_OUT|PROXY_CONNECTION_FAILED)/;

/** Load the page, trying once more when the connection itself failed. */
export async function loadWithRetry(page, url, opts, { retries = 1, wait = 600, until = Infinity } = {}) {
  for (let attempt = 0; ; attempt++) {
    try { return await loadAndSettle(page, url, opts); } catch (err) {
      if (attempt >= retries || !TRANSIENT_NET.test(String(err?.message || '')) || Date.now() + wait + (opts.gotoTimeoutMs || 0) > until) throw err;
      await new Promise((r) => setTimeout(r, wait));
    }
  }
}

/**
 * Did the condition take effect? `before` and `after` are conditionProbe()
 * readings (before = the page as loaded in this context, after = once the
 * condition was applied). Returns null when it did, else the reason.
 */
export function notApplied(id, before, after) {
  if (!after) return null;
  if (id === 'rtl' && after.direction !== 'rtl') return 'the page did not switch to right-to-left';
  if (id === 'zoom200' && before && before.medianFont > 0 && after.medianFont < before.medianFont * 1.6) return `text only grew from ${before.medianFont}px to ${after.medianFont}px`;
  if (id === 'forcedColors' && !after.forcedColors) return 'forced colours did not switch on';
  if (id === 'reducedMotion' && !after.reducedMotion) return 'the reduced-motion preference did not switch on';
  if (id === 'dark' && !after.dark) return 'the dark preference did not switch on';
  if (id === 'contrastMore' && !after.contrastMore) return 'the more-contrast preference did not switch on';
  if (id === 'longText' && before && before.text && after.text === before.text) return 'no text could be lengthened';
  return null;
}

/**
 * @param url
 * @param options  session options (executablePath, browserArgs, channel,
 *                 requestGuard, egressProxy, headers, cookies, insecure) plus
 *                 tier ('pro' | 'free'), conditions (ids, pro only), outDir
 *                 (where screenshots go; omit to skip files), limits, onProgress.
 */
export async function runRobustness(url, options = {}) {
  const { tier = 'pro', conditions, outDir, limits, onProgress, ...sessionOptions } = options;
  const L = { ...ROBUSTNESS_LIMITS, ...(limits || {}) };
  const started = Date.now();
  const deadline = started + L.totalMs;
  const pool = tier === 'free' ? FREE_CONDITION_IDS : CONDITION_IDS;
  const wanted = (conditions && conditions.length ? conditions : pool).filter((id) => pool.includes(id));
  const order = RUN_ORDER.filter((id) => wanted.includes(id));
  const files = outDir ? { shots: join(outDir, 'shots'), cvd: join(outDir, 'cvd') } : null;
  if (files) { mkdirSync(files.shots, { recursive: true }); mkdirSync(files.cvd, { recursive: true }); }
  const progress = (step) => { if (typeof onProgress === 'function') { try { onProgress(step); } catch { /* observer only */ } } };

  const session = await openSession({ ...sessionOptions, url });
  const result = {
    version: 1, url, tier, capturedAt: new Date(started).toISOString(),
    baseline: null, conditions: [], wcag22: null, cvd: null, score: null, errors: [], ms: 0,
  };

  // Open a page in a fresh context for a condition, run `work`, always close.
  async function inContext(id, budgetMs, work) {
    const spec = SPECS[id];
    const holder = {};
    const run = (async () => {
      holder.ctx = await session.newContext(spec.ctx);
      const page = await holder.ctx.newPage();
      await loadWithRetry(page, url, { gotoTimeoutMs: L.navMs, idleMs: L.idleMs }, { until: Date.now() + budgetMs });
      await dismissConsent(page).catch(() => {});
      return work(page, spec);
    })();
    const timeout = Symbol('timeout');
    const got = await withDeadline(run.catch((e) => ({ failed: e })), budgetMs, timeout);
    if (holder.ctx) await holder.ctx.close().catch(() => {});
    if (got === timeout) { run.catch(() => {}); return { failed: new Error(`took longer than ${Math.round(budgetMs / 1000)}s`) }; }
    return got;
  }

  const save = (name, buffer) => {
    if (!files || !buffer) return null;
    const dir = name.startsWith('cvd/') ? files.cvd : files.shots;
    writeFileSync(join(dir, name.split('/').pop()), buffer);
    return name;
  };

  try {
    // ---- baseline: layout reference, WCAG 2.2, colour vision ----
    progress({ step: 'baseline' });
    const base = await inContext('baseline', Math.min(L.baselineMs, deadline - Date.now()), async (page, spec) => {
      await page.evaluate(settleAnimations).catch(() => 0);
      await settle(page, 120);
      const inspected = await page.evaluate(inspectPage, { checks: spec.checks });
      const png = await shoot(page, L, { png: true });
      const jpg = await shoot(page, L);
      const stops = await walkFocus(page, L);
      return { inspected, png, jpg, stops, title: await page.title().catch(() => '') };
    });
    if (base.failed) {
      result.errors.push({ part: 'baseline', error: String(base.failed.message || base.failed).slice(0, 200) });
      result.ms = Date.now() - started;
      return result;
    }
    const baseIssues = base.inspected.layout.issues;
    const baseFound = [...baseIssues, ...evaluateContrast(base.inspected.contrast).failures];
    const baseline = { keys: new Set([...baseFound.map((i) => i.key), ...baseFound.map(issueSpot)]), png: base.png };
    result.title = base.title;
    result.baseline = { shot: save('shots/baseline.jpg', base.jpg) && 'shots/baseline.jpg', issues: baseIssues.map(trimIssue), viewport: DESKTOP };

    result.wcag22 = {
      targetSize: evaluateTargetSize(base.inspected.targets.items),
      focus: evaluateFocus(base.stops),
      contrast: evaluateContrast(base.inspected.contrast),
    };
    result.wcag22.pass = result.wcag22.targetSize.pass && result.wcag22.focus.pass && result.wcag22.contrast.pass;

    // Colour vision: four simulated screenshots and the colour-only findings.
    const sim = simulateAll(base.png, { maxWidth: L.cvdWidth });
    const cvdFiles = {};
    for (const t of CVD_TYPES) cvdFiles[t] = save(`cvd/${t}.png`, sim[t]) && `cvd/${t}.png`;
    const accents = [...new Set([
      ...base.inspected.contrast.groups.flatMap((g) => [g.fg, g.bg]),
      ...base.inspected.signals.signals.map((s) => s.color),
      ...base.inspected.signals.links.map((l) => l.color),
    ])].filter((h) => { const c = hexToRgb(h); return c && Math.max(...c) - Math.min(...c) >= 40; }).slice(0, 24);
    const palettePairs = {};
    for (const t of CVD_TYPES) palettePairs[t] = confusablePairs(accents, t).slice(0, 6);
    result.cvd = {
      files: cvdFiles,
      findings: colorOnlyFindings(base.inspected.signals).slice(0, 20),
      palettePairs,
      accents: accents.length,
    };
    result.cvd.pass = result.cvd.findings.length === 0;

    // ---- the conditions ----
    for (const id of order) {
      const info = conditionInfo(id);
      const left = deadline - Date.now();
      if (left < 5000) {
        result.conditions.push({ id, label: info.label, status: 'skipped', score: null, counts: { errors: 0, warns: 0 }, issues: [], note: 'not enough time left in this run' });
        continue;
      }
      progress({ step: id });
      const t0 = Date.now();
      const got = await inContext(id, Math.min(L.conditionMs, left), async (page, spec) => {
        const before = await page.evaluate(conditionProbe).catch(() => null);
        if (spec.mutate === 'rtl') await page.evaluate(applyRtl);
        if (spec.mutate === 'zoom') await page.evaluate(applyTextZoom, 2);
        if (spec.mutate === 'pseudo') await page.evaluate(`(${applyPseudoLoc})(${pseudoLocalize}, 0.4)`);
        if (spec.mutate) await settle(page, 250);
        if (!spec.pixelMotion) { await page.evaluate(settleAnimations).catch(() => 0); await settle(page, 80); }
        let after = await page.evaluate(conditionProbe).catch(() => null);
        // A page that re-renders after the load (airbnb.com hydrates late)
        // throws away the inline sizes and RTL attribute; apply them once more.
        if (spec.mutate && spec.mutate !== 'pseudo' && notApplied(id, before, after)) {
          await page.waitForTimeout(600);
          if (spec.mutate === 'rtl') await page.evaluate(applyRtl);
          if (spec.mutate === 'zoom') await page.evaluate(applyTextZoom, 2);
          await settle(page, 250);
          after = await page.evaluate(conditionProbe).catch(() => null);
        }
        const inspected = await page.evaluate(inspectPage, { checks: spec.checks });
        let moving = 0;
        if (spec.pixelMotion) {
          const a = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, ...DESKTOP }, timeout: 6000 }).catch(() => null);
          await page.waitForTimeout(450);
          const b = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, ...DESKTOP }, timeout: 6000 }).catch(() => null);
          if (a && b) moving = pixelChange(a, b);
        }
        const jpg = await shoot(page, L, { motion: !!spec.pixelMotion });
        // Did the page itself respond (a dark theme, a high-contrast palette)?
        let changed = null;
        if (spec.ctx.colorScheme || spec.ctx.contrast) {
          const now = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, ...DESKTOP }, timeout: 6000 }).catch(() => null);
          if (now && baseline.png) changed = pixelChange(cropPng(baseline.png, DESKTOP), now);
        }
        return { inspected, jpg, moving, missing: notApplied(id, before, after), changed };
      });
      if (got.failed) {
        result.conditions.push({
          id, label: info.label, status: 'error', score: null, counts: { errors: 0, warns: 0 }, issues: [],
          note: `could not be measured: ${String(got.failed.message || got.failed).slice(0, 120)}`, ms: Date.now() - t0,
        });
        continue;
      }
      if (got.missing) {
        result.conditions.push({
          id, label: info.label, status: 'error', score: null, counts: { errors: 0, warns: 0 }, issues: [],
          note: `did not take effect: ${got.missing}`, ms: Date.now() - t0,
        });
        continue;
      }
      let issues = issuesFor(SPECS[id], got.inspected, baseline);
      if (SPECS[id].pixelMotion && got.moving > 0.004 && !issues.some((i) => i.severity === 'error')) {
        issues.push({
          type: 'pixels-changing', severity: 'warn', selector: 'page', text: '',
          detail: `${Math.round(got.moving * 1000) / 10}% of the first screen changed within half a second`, key: 'pixels-changing',
        });
      }
      issues = issues.slice(0, L.maxIssues);
      const counts = countIssues(issues);
      const horizontal = got.inspected.layout?.horizontal;
      result.conditions.push({
        id, label: info.label, wcag: info.wcag, status: conditionStatus(issues), score: conditionScore(issues), counts, issues,
        shot: save(`shots/${id}.jpg`, got.jpg) && `shots/${id}.jpg`, ms: Date.now() - t0,
        ...(horizontal != null && { info: { scrollsSideways: horizontal, documentWidth: got.inspected.layout.documentWidth, viewport: got.inspected.layout.viewport } }),
        ...(got.changed != null && { info: { responded: got.changed > 0.02, changedShare: Math.round(got.changed * 1000) / 1000 } }),
        ...(got.inspected.motion && { info: { animations: got.inspected.motion.animations, running: got.inspected.motion.running } }),
      });
    }
    // Keep matrix order for the page, whatever order they ran in.
    const rank = Object.fromEntries(CONDITIONS.map((c, i) => [c.id, i]));
    result.conditions.sort((a, b) => rank[a.id] - rank[b.id]);
    result.score = scoreMatrix(result.conditions);
  } catch (err) {
    result.errors.push({ part: 'run', error: String(err?.message || err).slice(0, 200) });
  } finally {
    await session.close();
    result.ms = Date.now() - started;
  }
  return result;
}

/** Every stored file path a result points at (for the vault store). */
export function resultFiles(result) {
  const out = new Set();
  if (result?.baseline?.shot) out.add(result.baseline.shot);
  for (const c of result?.conditions || []) if (c.shot) out.add(c.shot);
  for (const f of Object.values(result?.cvd?.files || {})) if (f) out.add(f);
  return [...out];
}
