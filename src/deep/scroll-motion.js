// Scroll-triggered animation capture.
//
// A fresh browser context records a WebM (Playwright video) while the page is
// scrolled in measured steps. In the page, every CSS animation, CSS transition
// and Web Animations API effect that starts is read through
// document.getAnimations() (keyframes, duration, easing). Reveals driven by
// script-set inline styles never appear there, so elements that start hidden
// or offset are also watched and reported from their before/after styles.
// Each animation is converted to CSS @keyframes and Framer Motion code.
//
// Caps: scroll time, number of steps, video bytes. A video over the byte cap
// is deleted and reported as skipped; the keyframes and code are still kept.

import { copyFile, mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { dismissConsent } from '../utils/consent.js';
import { animationToCode, safeName } from './keyframes-to-code.js';
import { isBlockedNavigation } from './safe-triggers.js';
import { loadAndSettle, openSession } from './session.js';

export const SCROLL_LIMITS = Object.freeze({
  maxScrollMs: 12_000,
  maxSteps: 14,
  stepWaitMs: 650,
  maxVideoBytes: 8 * 1024 * 1024,
  maxAnimations: 24,
  video: { width: 960, height: 540 },
  viewport: { width: 1280, height: 720 },
});

// Properties worth turning into code. Layout-affecting ones are left out.
const VISUAL = new Set([
  'opacity', 'transform', 'translate', 'scale', 'rotate', 'filter', 'backdropFilter', 'clipPath',
  'backgroundColor', 'color', 'borderColor', 'borderRadius', 'boxShadow', 'letterSpacing', 'maskImage',
]);

/** Keep only visual properties, drop unset ones. Pure. */
export function cleanKeyframes(frames) {
  const out = [];
  for (const f of Array.isArray(frames) ? frames : []) {
    const frame = {};
    const offset = f.offset ?? f.computedOffset;
    if (offset !== null && offset !== undefined) frame.offset = Number(offset);
    if (f.easing && f.easing !== 'linear') frame.easing = f.easing;
    let any = false;
    for (const [k, v] of Object.entries(f)) {
      if (VISUAL.has(k) && v !== null && v !== undefined && v !== '' && v !== 'auto') { frame[k] = String(v); any = true; }
    }
    if (any) out.push(frame);
  }
  return out;
}

/** Dedupe key and a readable name for one observation. Pure. */
export function describeObservation(o, index = 0) {
  const props = [...new Set((o.keyframes || []).flatMap((f) => Object.keys(f).filter((k) => VISUAL.has(k))))].sort();
  const name = o.name && !/^(transition|dl-)/i.test(o.name) ? o.name : `${safeName(o.selector || 'el')}-${props.slice(0, 2).join('-') || 'motion'}`;
  return { props, name: safeName(name, `dl-motion-${index + 1}`), key: `${o.kind}|${o.name || ''}|${o.durationMs}|${props.join(',')}|${o.easing}` };
}

/** Dedupe, cap and attach code. Pure; takes raw page observations. */
export function liftEasing(keyframes, easing) {
  // `animation: x .6s ease-out` reports ease-out on every keyframe and linear
  // on the effect. Say it once, on the animation.
  const eased = keyframes.map((f) => f.easing);
  const shared = eased[0];
  if ((!easing || easing === 'linear') && shared && eased.every((e) => e === shared)) {
    return { keyframes: keyframes.map(({ easing: _e, ...rest }) => rest), easing: shared };
  }
  return { keyframes, easing: easing || 'ease' };
}

/** Merge transitions of different properties that ran together on one element. */
export function mergeTransitions(list) {
  const out = [];
  const index = new Map();
  for (const o of list) {
    if (o.kind !== 'css-transition' || !Array.isArray(o.keyframes) || o.keyframes.length !== 2) { out.push(o); continue; }
    const key = `${o.selector}|${o.durationMs}|${o.easing}|${o.delayMs}|${o.phase}`;
    const hit = index.get(key);
    if (!hit) { const copy = { ...o, keyframes: o.keyframes.map((f) => ({ ...f })) }; index.set(key, copy); out.push(copy); continue; }
    hit.keyframes.forEach((f, i) => Object.assign(f, o.keyframes[i]));
    hit.name = hit.name === o.name ? hit.name : '';
  }
  return out;
}

export function processObservations(raw, { max = SCROLL_LIMITS.maxAnimations } = {}) {
  const seen = new Set();
  const out = [];
  const input = mergeTransitions(Array.isArray(raw) ? raw : []);
  // A script reveal that CSS also reported is the same animation.
  const covered = new Set(input.filter((o) => o.kind !== 'style-reveal').map((o) => o.selector));
  for (const o0 of input) {
    if (o0.kind === 'style-reveal' && covered.has(o0.selector)) continue;
    const lifted = liftEasing(cleanKeyframes(o0.keyframes), o0.easing);
    const o = { ...o0, easing: lifted.easing };
    const keyframes = lifted.keyframes;
    if (keyframes.length < 2) continue;
    const { name, key, props } = describeObservation({ ...o, keyframes }, out.length);
    if (seen.has(key)) continue;
    seen.add(key);
    const anim = {
      id: `anim-${out.length + 1}`,
      kind: o.kind,
      trigger: o.phase === 'load' ? 'load' : 'scroll',
      name,
      selector: o.selector || '',
      properties: props,
      durationMs: Math.round(o.durationMs || 0),
      delayMs: Math.round(o.delayMs || 0),
      easing: o.easing || 'ease',
      iterations: o.iterations === Infinity || o.iterations === 'Infinity' || o.iterations === 'infinite' ? 'infinite' : (Number(o.iterations) || 1),
      fill: o.fill || 'both',
      scrollLinked: !!o.scrollLinked,
      estimated: !!o.estimated,
      keyframes,
    };
    anim.code = animationToCode(anim, { selector: anim.selector || '.animated' });
    out.push(anim);
    if (out.length >= max) break;
  }
  return out;
}

// ---- in the page ---------------------------------------------------------

/* eslint-disable no-undef */
function installObserver() {
  if (window.__dlMotion) return;
  const state = { seen: new WeakSet(), obs: [], phase: 'load', watch: [] };
  window.__dlMotion = state;
  const cssPath = (el) => {
    const parts = [];
    for (let n = el, d = 0; n && n.nodeType === 1 && d < 3; n = n.parentElement, d++) {
      let s = n.tagName.toLowerCase();
      if (n.id && !/\d{3,}/.test(n.id)) { parts.unshift(`${s}#${n.id}`); break; }
      const cls = (typeof n.className === 'string' ? n.className : '').split(/\s+/).filter((c) => c && !/^(in|is-|has-|js-|active|show|visible)/.test(c) && !/\d{3,}/.test(c)).slice(0, 2);
      if (cls.length) s += `.${cls.join('.')}`;
      parts.unshift(s);
    }
    return parts.join(' > ');
  };
  const plain = (kf) => kf.map((f) => { const o = {}; for (const [k, v] of Object.entries(f)) if (typeof v !== 'object') o[k] = v; return o; });
  const sample = () => {
    let list = [];
    try { list = document.getAnimations(); } catch { return; }
    for (const a of list) {
      if (state.seen.has(a)) continue;
      state.seen.add(a);
      const eff = a.effect;
      if (!eff || !eff.target || typeof eff.getKeyframes !== 'function') continue;
      let kind = 'waapi';
      let name = '';
      if (typeof CSSAnimation !== 'undefined' && a instanceof CSSAnimation) { kind = 'css-animation'; name = a.animationName; }
      else if (typeof CSSTransition !== 'undefined' && a instanceof CSSTransition) { kind = 'css-transition'; name = a.transitionProperty; }
      const t = eff.getTiming();
      const scrollLinked = !!(a.timeline && (a.timeline.constructor.name === 'ScrollTimeline' || a.timeline.constructor.name === 'ViewTimeline'));
      if (state.obs.length > 200) return;
      state.obs.push({
        kind, name, phase: state.phase, selector: cssPath(eff.target),
        durationMs: typeof t.duration === 'number' ? t.duration : 0, delayMs: t.delay || 0, easing: t.easing,
        iterations: t.iterations, fill: t.fill, scrollLinked, keyframes: plain(eff.getKeyframes()),
      });
    }
  };
  state.sample = sample;
  for (const ev of ['animationstart', 'transitionrun']) document.addEventListener(ev, () => setTimeout(sample, 0), true);

  // Elements that begin hidden or offset: watch them for a script-driven reveal.
  const els = Array.from(document.querySelectorAll('body *')).slice(0, 3000);
  for (const el of els) {
    if (state.watch.length >= 300) break;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 12 || cs.display === 'none') continue;
    if (Number(cs.opacity) < 0.99 || (cs.transform !== 'none' && cs.transform !== '')) {
      state.watch.push({ el, opacity: cs.opacity, transform: cs.transform, selector: cssPath(el) });
    }
  }
  state.revealed = new Set();
  state.checkReveals = () => {
    for (const w of state.watch) {
      if (state.revealed.has(w.el)) continue;
      const cs = getComputedStyle(w.el);
      if (cs.opacity === w.opacity && cs.transform === w.transform) continue;
      // Settled values only: skip elements still mid-transition.
      if (w.el.getAnimations && w.el.getAnimations().length) continue;
      state.revealed.add(w.el);
      state.obs.push({
        kind: 'style-reveal', phase: state.phase, selector: w.selector, name: '',
        durationMs: parseFloat(cs.transitionDuration) * (/ms/.test(cs.transitionDuration) ? 1 : 1000) || 600,
        delayMs: 0, easing: cs.transitionTimingFunction && cs.transitionTimingFunction !== 'ease' ? cs.transitionTimingFunction : 'ease',
        iterations: 1, fill: 'both', estimated: !parseFloat(cs.transitionDuration),
        keyframes: [{ offset: 0, opacity: w.opacity, transform: w.transform }, { offset: 1, opacity: cs.opacity, transform: cs.transform }],
      });
    }
  };
}

/**
 * Scroll the page while recording. Returns
 * { video, videoSkipped?, animations, steps, ms } and never leaves a file behind
 * unless it is under the byte cap.
 */
export async function captureScrollMotion(url, options = {}) {
  const limits = { ...SCROLL_LIMITS, ...(options.limits || {}) };
  const outDir = options.outDir ? join(options.outDir, 'motion') : null;
  const scratch = await mkdtemp(join(tmpdir(), 'dl-video-'));
  const started = Date.now();
  const session = await openSession({ ...options, url });
  let videoFile = null;
  let raw = [];
  let steps = 0;
  try {
    const context = await session.newContext({
      viewport: limits.viewport,
      reducedMotion: 'no-preference',
      ...(options.userAgent && { userAgent: options.userAgent }),
      recordVideo: { dir: scratch, size: limits.video },
    });
    const page = await context.newPage();
    const video = page.video();
    // Same guard rails as interaction capture: nothing leaves the page.
    await page.route('**/*', (route) => {
      const req = route.request();
      const nav = req.isNavigationRequest() && !req.frame().parentFrame();
      if (nav && isBlockedNavigation(req.url(), url) && req.url() !== url) return route.abort('blockedbyclient');
      return route.fallback();
    });
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await loadAndSettle(page, url);
    await dismissConsent(page).catch(() => null);
    await page.evaluate(installObserver).catch(() => {});
    await page.waitForTimeout(500);
    await page.evaluate(() => { window.__dlMotion?.sample(); window.__dlMotion?.checkReveals(); });

    // Scroll down in steps; each step is sampled shortly after and again later.
    await page.evaluate(() => { window.__dlMotion.phase = 'scroll'; window.scrollTo(0, 0); });
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    const stepPx = Math.round(limits.viewport.height * 0.7);
    for (let y = 0; y < total && steps < limits.maxSteps; y += stepPx, steps++) {
      if (Date.now() - started > limits.maxScrollMs + 6000) break;
      await page.mouse.wheel(0, stepPx);
      await page.waitForTimeout(160);
      await page.evaluate(() => { window.__dlMotion.sample(); });
      await page.waitForTimeout(limits.stepWaitMs - 160);
      await page.evaluate(() => { window.__dlMotion.sample(); window.__dlMotion.checkReveals(); });
      if (await page.evaluate(() => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2)) break;
    }
    await page.waitForTimeout(400);
    raw = await page.evaluate(() => { window.__dlMotion.sample(); window.__dlMotion.checkReveals(); return window.__dlMotion.obs; }).catch(() => []);
    await context.close();

    let video_ = null;
    let videoSkipped = null;
    try {
      const file = await video?.path();
      if (file) {
        const st = await stat(file);
        if (st.size > limits.maxVideoBytes) videoSkipped = 'too_large';
        else if (outDir) {
          await mkdir(outDir, { recursive: true });
          await copyFile(file, join(outDir, 'scroll.webm'));
          videoFile = 'motion/scroll.webm';
          video_ = { file: videoFile, bytes: st.size, durationMs: Date.now() - started, ...limits.video };
        } else videoSkipped = 'no_output_dir';
      } else videoSkipped = 'no_video';
    } catch { videoSkipped = 'no_video'; }

    return {
      video: video_,
      ...(videoSkipped && { videoSkipped }),
      animations: processObservations(raw, { max: limits.maxAnimations }),
      steps,
      ms: Date.now() - started,
    };
  } finally {
    await session.close();
    await rm(scratch, { recursive: true, force: true }).catch(() => {});
  }
}
