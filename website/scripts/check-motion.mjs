// Checks one motion on its own, without touching the shared build:
//
//   node scripts/check-motion.mjs <id> [<id> ...]
//
// For registry/motion/<id>.tsx, its demo and its meta file it applies the
// source rules and the meta rules (lib/library/rules.js, lib/library/motion.js),
// renders the demo, builds a stylesheet and script just for it, and opens it
// in a browser. There it holds the motion to the library's rules:
//
//   still state     with reduced motion, in each fitted theme at 1280, 390 and
//                   360px, before and after the motion's action: contrast,
//                   sideways overflow, nothing left running
//   reduced motion  the action moves nothing (a fade is allowed), unless the
//                   meta file lists a property under "keeps"
//   first paint     nothing animates on load unless the trigger is load or auto
//   properties      only transform, opacity, filter, clip-path and colours are
//                   animated, unless the meta file says "layout": true
//   exit and enter  the way back takes no longer than the way there
//   slow motion     at quarter speed the motion takes at least twice as long
//   interruption    where "reversible": true, reversing mid-flight carries on
//                   from where the element is, with no jump
//   without         with motion switched off the action is over at once
//   keyboard        the trigger is reached with Tab and its key acts; focus
//                   stays put, or for an overlay returns to the trigger
//   focus           playing the motion from outside never moves focus
//   controls        every control changed in turn, then all at the far end
//   card            as a card on /library, playing by itself
//
// The action is the demo's own: the host sends `play` and the demo does its
// main thing (hover and press are done with the real pointer). Screenshots
// go to node_modules/.cache/motion-check/<id>/. Look at them.

import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';
import { previewCss, fxEntries } from './library-shared.mjs';
import { launch, measure, verdict } from './library-measure-core.mjs';
import { lintMotion } from '../lib/library/rules.js';
const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
// Only the motions being checked are read, so one being written elsewhere cannot break this run.
process.env.MOTION_ONLY = ids.join(',');
const { MOTION_ITEMS, checkMotionMeta } = await import('../lib/library/motion.js');

const WEB = process.cwd();
// The demos' photographs, for the server's render too.
globalThis.__dlPhotos = `${pathToFileURL(join(WEB, 'public/library-img')).href}/`;
if (!ids.length) { console.log('usage: node scripts/check-motion.mjs <id> [<id> ...]'); process.exit(1); }
const browser = await launch();
let failed = false;

const MOVES = ['transform', 'translate', 'scale', 'rotate', 'clipPath', 'offsetDistance', 'strokeDashoffset'];
const CHEAP = [...MOVES, 'opacity', 'filter', 'backdropFilter', 'color', 'backgroundColor', 'borderColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'fill', 'stroke', 'textDecorationColor', 'visibility', 'display', 'overlay', 'borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius', 'transformOrigin', 'maskPosition', 'webkitMaskPosition', 'backgroundPosition', 'backgroundPositionX', 'outlineOffset', 'boxShadow'];

// Runs in the page: records, every frame, what is animating and where the
// tracked element is.
function sampler() {
  const m = { frames: [], props: {}, changes: 0, scrolls: 0, t0: performance.now() };
  window.__m = m;
  new MutationObserver((list) => { m.changes += list.length; }).observe(document.getElementById('root'), { subtree: true, childList: true, attributes: true, characterData: true });
  document.addEventListener('scroll', () => { m.scrolls += 1; }, true);
  const nums = (s) => (String(s).match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  const tick = () => {
    const timed = (a) => typeof DocumentTimeline === 'undefined' || a.timeline instanceof DocumentTimeline;
    const running = document.getAnimations().filter((a) => a.playState === 'running' && a.effect && timed(a));
    let finite = 0;
    for (const a of running) {
      const timing = a.effect.getComputedTiming();
      if (timing.iterations !== Infinity) finite += 1;
      for (const k of a.effect.getKeyframes()) for (const key of Object.keys(k)) if (!['offset', 'easing', 'composite', 'computedOffset'].includes(key)) m.props[key] = Math.max(m.props[key] || 0, Number(timing.duration) || 0);
    }
    const kit = window.__dlMotion ? window.__dlMotion.moving.size : 0;
    const el = document.querySelector('[data-motion-track]');
    let v = null;
    if (el) { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); v = [r.left, r.top, r.width, r.height, Number(cs.opacity) * 100, ...nums(cs.clipPath === 'none' ? '' : cs.clipPath).slice(0, 6)]; }
    m.frames.push({ t: performance.now(), n: finite, inf: running.length - finite, kit, v });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

for (const id of ids) {
  const slug = `motion-${id}`;
  const out = join(WEB, 'node_modules/.cache/motion-check', id);
  mkdirSync(out, { recursive: true });
  const file = `registry/motion/${id}.tsx`;
  const demo = `registry/motion/demos/${id}.tsx`;
  const metaFile = `registry/motion/meta/${id}.json`;
  const problems = [];
  const notes = [];
  for (const f of [file, demo, metaFile]) if (!existsSync(join(WEB, f))) problems.push(`${f} is missing`);
  if (problems.length) { console.log(`${id}: ${problems.join('; ')}`); failed = true; continue; }
  let meta;
  try { meta = JSON.parse(readFileSync(join(WEB, metaFile), 'utf8')); } catch (e) { console.log(`${id}: ${metaFile} is not valid JSON: ${e.message}`); failed = true; continue; }
  const src = readFileSync(join(WEB, file), 'utf8');
  const demoSrc = readFileSync(join(WEB, demo), 'utf8');
  problems.push(...lintMotion(src).map((p) => `${file} ${p}`), ...lintMotion(demoSrc, { demo: true }).map((p) => `${demo} ${p}`), ...checkMotionMeta(id, meta, src).map((p) => p.replace(`${id}: `, `${metaFile}: `)));
  if (!new RegExp(`export function ${meta.component}\\(`).test(src)) problems.push(`${file} does not export function ${meta.component}`);
  if (!/^\/\/ designlang motion: /m.test(src.split('\n').slice(0, 4).join('\n'))) problems.push(`${file}: the first comment line is "// designlang motion: <Name>."`);
  if (!/export default function Demo\(/.test(demoSrc)) problems.push(`${demo} must export default function Demo`);
  if (!/usePlay\(|useReplay\(|usePlayScroll\(/.test(demoSrc)) problems.push(`${demo} must answer play (usePlay from ../../preview/motion-host)`);
  if (!/\bthumb\b/.test(demoSrc)) problems.push(`${demo} must take thumb (pass it to Stage)`);
  if (!/data-motion-trigger/.test(demoSrc + src)) problems.push('nothing is marked data-motion-trigger');
  if (!/data-motion-track/.test(demoSrc + src)) problems.push('nothing is marked data-motion-track (the element whose motion is the subject)');
  if (!meta.layout && /\.style\.(?:width|height|top|left|right|bottom|margin\w*|padding\w*|fontSize|flexBasis)\s*=|setProperty\("(?:width|height|top|left)"/.test(src)) problems.push(`${file} sets a layout property frame by frame; only an item with "layout": true may`);
  if (!/(?:bg|text|border|outline|fill|stroke|ring)-(?:background|foreground|card|popover|primary|secondary|muted|accent|border|input|ring)\b|var\(--(?:background|foreground|card|popover|primary|secondary|muted|accent|border|input|ring)/.test(src + demoSrc)) problems.push('takes no colour from the theme');
  const item = MOTION_ITEMS.find((m) => m.id === id);
  if (!item) { console.log(`${id}: ${problems.join('\n  - ') || 'not ready'}`); failed = true; continue; }

  const shared = { bundle: true, jsx: 'automatic', logLevel: 'warning', alias: { '@/lib/utils': resolve(WEB, 'registry/lib/utils.ts') }, define: { 'process.env.NODE_ENV': '"production"' } };
  const entries = fxEntries({ web: WEB, items: [item], hostFile: 'registry/preview/motion-host.tsx', hostName: 'MotionHost', demoOf: (m) => m.demo });
  writeFileSync(join(out, 'server.tsx'), entries.server);
  writeFileSync(join(out, 'client.tsx'), entries.client);
  let html = '';
  try {
    await build({ ...shared, entryPoints: [join(out, 'client.tsx')], outfile: join(out, 'preview.js'), format: 'iife', minify: true, target: 'es2020' });
    await build({ ...shared, entryPoints: [join(out, 'server.tsx')], outfile: join(out, 'server.mjs'), format: 'esm', platform: 'node', packages: 'external' });
    const mod = await import(`${pathToFileURL(join(out, 'server.mjs')).href}?t=${Date.now()}`);
    html = mod.renderFx(slug);
  } catch (error) {
    console.log(`${id}: does not build or render\n${error.message}`);
    failed = true;
    continue;
  }
  const kb = Math.round(readFileSync(join(out, 'preview.js')).length / 1024);
  writeFileSync(join(out, 'in.css'), previewCss({ web: WEB, sources: [file, demo, 'registry/motion/demos/_harbor.tsx', 'registry/motion/demos/_house.tsx', 'registry/preview/motion-host.tsx'], fonts: pathToFileURL(join(WEB, 'public/library-preview/fonts')).href }));
  const tw = spawnSync(join(WEB, 'node_modules/.bin/tailwindcss'), ['-i', join(out, 'in.css'), '-o', join(out, 'preview.css')], { cwd: WEB, stdio: ['ignore', 'ignore', 'inherit'] });
  if (tw.status !== 0) { console.log(`${id}: the stylesheet does not build`); failed = true; continue; }
  writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="en" data-theme="none" data-slug="${slug}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="preview.css"><script>globalThis.__dlPhotos=${JSON.stringify(`${pathToFileURL(join(WEB, 'public/library-img')).href}/`)};(function(){var d=document.documentElement;function set(){d.dataset.theme=location.hash.slice(1)||'none'}set();addEventListener('hashchange',set);if(location.search.indexOf('thumb')>=0)d.dataset.thumb=''})()</script></head><body><div id="root">${html}</div><script src="preview.js"></script></body></html>`);
  const url = pathToFileURL(join(out, 'index.html')).href;

  const errors = [];
  const watch = (page, label) => {
    page.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${label}: ${m.text().slice(0, 240)}`); });
  };
  const open = async (width, theme, opts = {}, query = '') => {
    const page = await browser.newPage({ viewport: { width, height: 800 }, ...opts });
    watch(page, `${opts.reducedMotion ? 'reduced ' : ''}${theme} ${width}`);
    await page.goto(`${url.replace('index.html', `index.html${query}`)}#${theme}`);
    await page.evaluate(() => document.fonts.ready);
    return page;
  };
  const post = (page, data) => page.evaluate(([s, d]) => window.postMessage({ dlFx: s, ...d }, '*'), [slug, data]);
  const trigger = (page) => page.locator('[data-motion-trigger]').first();
  // The action, there and back. Hover and press use the real pointer.
  const act = async (page, back = false) => {
    if (meta.trigger === 'hover') { if (back) await page.mouse.move(2, 2); else await trigger(page).hover(); return; }
    if (meta.trigger === 'press') {
      if (back) { await page.mouse.up(); return; }
      const box = await trigger(page).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      return;
    }
    await post(page, { play: true });
  };
  const mark = (page) => page.evaluate(() => { window.__m.props = {}; window.__m.changes = 0; window.__m.scrolls = 0; return window.__m.frames.length; });
  // Waits until nothing has run for a moment; returns the milliseconds the motion took.
  const settle = async (page, from, limit = 6000) => page.evaluate(async ([start, max]) => {
    const m = window.__m;
    const t0 = m.frames[Math.max(start - 1, 0)]?.t ?? performance.now();
    const began = performance.now();
    let lastBusy = 0;
    for (;;) {
      await new Promise((r) => requestAnimationFrame(r));
      const frames = m.frames.slice(start);
      for (const f of frames) if (f.n || f.kit) lastBusy = f.t;
      const now = performance.now();
      const quietFor = now - Math.max(lastBusy, t0);
      if ((lastBusy && quietFor > 160) || (!lastBusy && now - began > 700) || now - began > max) return { ms: lastBusy ? Math.round(lastBusy - t0) : 0, timedOut: now - began > max, props: m.props, changes: m.changes, scrolls: m.scrolls, loops: frames.some((f) => f.inf) };
    }
  }, [from, limit]);
  const value = (page) => page.evaluate(() => window.__m.frames[window.__m.frames.length - 1]?.v || null);
  const auto = meta.trigger === 'auto' || meta.trigger === 'load';

  // 1. The still state, with reduced motion: readable, fits, and the action moves nothing.
  for (const theme of ['dl', 'stripe', 'linear', 'posthog']) {
    const all = { text: [], buttons: [], fields: [], images: 0 };
    let overflow = 0;
    for (const width of [1280, 390, 360]) {
      const page = await open(width, theme, { reducedMotion: 'reduce' });
      await page.waitForTimeout(300);
      const add = async (label) => {
        const m = await page.evaluate(measure);
        all.text.push(...m.text); all.buttons.push(...m.buttons); all.fields.push(...m.fields); all.images += m.images;
        if (m.overflow > 0) { overflow = Math.max(overflow, m.overflow); problems.push(`reduced motion, ${theme}, ${label}: ${m.overflow}px wider than a ${width}px screen`); }
      };
      await add('at rest');
      const idle = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().iterations !== Infinity).length);
      if (idle && !auto) problems.push(`reduced motion, ${theme} ${width}: ${idle} animation(s) running at rest`);
      if (width !== 360) await page.screenshot({ path: join(out, `reduced-${theme}-${width}.png`), fullPage: true });
      if (width === 1280) {
        await page.evaluate(sampler);
        await page.waitForTimeout(60);
        const from = await mark(page);
        await act(page);
        const seen = await settle(page, from, 2500);
        const moved = Object.keys(seen.props).filter((p) => MOVES.includes(p) && !(meta.keeps || []).includes(p));
        if (theme === 'dl' && moved.length) problems.push(`with reduced motion the action still animates ${moved.join(', ')} (a fade is fine; movement is not, unless the meta file lists it under "keeps")`);
        if (theme === 'dl' && await page.evaluate(() => window.__dlMotion?.moving.size)) problems.push('with reduced motion a spring is still running');
        await page.waitForTimeout(250);
        await add('after the action');
        await page.screenshot({ path: join(out, `reduced-${theme}-1280-acted.png`), fullPage: true });
        if (meta.trigger === 'press') await page.mouse.up();
      }
      await page.close();
    }
    const v = verdict(all, overflow);
    if (!v.pass) problems.push(`reduced motion, ${theme}: contrast or fit fails ${JSON.stringify({ text: v.text, largeText: v.largeText, button: v.button, field: v.field, fits360: v.fits360 })}`);
    if (!all.text.length) notes.push(`reduced motion, ${theme}: no visible text was found; check the screenshot is not blank`);
  }

  // 2. With motion, on the dark stage.
  let enterMs = 0;
  {
    const page = await open(1280, 'dl');
    await page.evaluate(sampler);
    await page.waitForTimeout(180);
    const early = await page.evaluate(() => window.__m.frames.some((f) => f.n || f.kit));
    if (early && !auto) problems.push('something animates on first paint (only a motion whose trigger is load or auto may)');
    await page.screenshot({ path: join(out, 'motion-rest.png'), fullPage: true });

    // There.
    let from = await mark(page);
    await act(page);
    await page.waitForTimeout(90);
    await page.screenshot({ path: join(out, 'motion-90ms.png'), fullPage: true });
    const there = await settle(page, from);
    enterMs = there.ms;
    await page.screenshot({ path: join(out, 'motion-there.png'), fullPage: true });
    const rangeFrames = await page.evaluate((start) => window.__m.frames.slice(start).map((f) => f.v).filter(Boolean), from);
    // A scroll-linked animation is not on the clock: for one, the action must scroll.
    if (!there.ms && !there.loops && !auto && !(meta.trigger === 'scroll' && there.scrolls)) problems.push('the action animates nothing (no CSS transition, animation or kit spring ran)');
    if (meta.trigger === 'scroll' && !there.scrolls) problems.push('the trigger is scroll, but playing it scrolled nothing');
    if (there.timedOut && !there.loops) notes.push('the motion was still running after 6 seconds');
    // Back.
    from = await mark(page);
    await act(page, true);
    const back = await settle(page, from);
    await page.screenshot({ path: join(out, 'motion-back.png'), fullPage: true });
    const props = { ...there.props, ...back.props };
    const dear = Object.keys(props).filter((p) => !CHEAP.includes(p));
    if (dear.length && !meta.layout) problems.push(`animates ${dear.join(', ')}; only transform, opacity, filter, clip-path and colours may be animated unless the meta file says "layout": true`);
    if (props.boxShadow) notes.push('animates box-shadow, which repaints every frame; a second layer faded with opacity is cheaper');
    notes.push(`there ${there.ms}ms, back ${back.ms}ms, animating ${Object.keys(props).join(', ') || 'through the kit'}`);
    if (back.ms > there.ms + 40 && there.ms > 0 && !meta.exitMayBeSlower) problems.push(`the way back (${back.ms}ms) is slower than the way there (${there.ms}ms)`);

    // Slow motion, and reversing mid-flight.
    if (there.ms >= 60 && !auto) {
      await post(page, { speed: 0.25 });
      await page.waitForTimeout(120);
      from = await mark(page);
      await act(page);
      if (meta.reversible) {
        await page.waitForTimeout(Math.min(Math.max(there.ms * 4 * 0.14, 90), 700));
        const v1 = await value(page);
        await act(page, true);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const v2 = await value(page);
        await page.screenshot({ path: join(out, 'motion-reversed.png'), fullPage: true });
        if (v1 && v2) {
          const range = v1.map((_, i) => { const col = rangeFrames.map((f) => f[i]).filter((n) => typeof n === 'number'); return col.length ? Math.max(...col) - Math.min(...col) : 0; });
          const live = range.map((r, i) => (r > 1.5 ? i : -1)).filter((i) => i >= 0);
          const mid = live.some((i) => { const col = rangeFrames.map((f) => f[i]); const lo = Math.min(...col); const p = (v1[i] - lo) / range[i]; return p > 0.04 && p < 0.96; });
          const jump = live.map((i) => Math.abs((v2[i] ?? v1[i]) - v1[i]) / range[i]).reduce((a, b) => Math.max(a, b), 0);
          if (!live.length) notes.push('interruption: the tracked element did not change measurably, so the reversal was not judged');
          else if (!mid) notes.push('interruption: the element was not caught mid-flight, so the reversal was not judged');
          else if (jump > 0.3) problems.push(`reversing mid-flight jumps: the tracked element moved ${Math.round(jump * 100)}% of its travel in two frames at quarter speed`);
          else notes.push(`reversed mid-flight with a step of ${Math.round(jump * 100)}% of the travel`);
        } else notes.push('interruption: the tracked element was not in the page mid-flight');
        await settle(page, from, 12000);
      } else {
        const slow = await settle(page, from, 20000);
        if (slow.ms < there.ms * 2) problems.push(`slow motion does not reach it: ${there.ms}ms at full speed, ${slow.ms}ms at quarter speed`);
        from = await mark(page);
        await act(page, true);
        await settle(page, from, 20000);
      }
      if (meta.reversible) {
        // Slow motion is judged on a clean run.
        from = await mark(page);
        await act(page);
        const slow = await settle(page, from, 20000);
        if (slow.ms < there.ms * 2) problems.push(`slow motion does not reach it: ${there.ms}ms at full speed, ${slow.ms}ms at quarter speed`);
        from = await mark(page);
        await act(page, true);
        await settle(page, from, 20000);
      }
      await post(page, { speed: 1 });
    }

    // Without motion.
    if (!auto) {
      await post(page, { mode: 'off' });
      await page.waitForTimeout(120);
      from = await mark(page);
      await act(page);
      const off = await settle(page, from, 3000);
      if (off.ms > 140) problems.push(`with motion switched off the action still takes ${off.ms}ms`);
      await act(page, true);
      await page.waitForTimeout(200);
      await post(page, { mode: 'tuned' });
    }

    // Every control, one value at a time, then all at their far end.
    const far = {};
    for (const c of item.controls) {
      const tries = c.type === 'range' ? [c.min, c.max] : c.type === 'toggle' ? [!c.default] : c.type === 'text' ? ['Hi', 'A much longer line of text than the default one, to see it wrap'] : c.options.map((o) => o.value).filter((v) => v !== c.default);
      for (const v of tries) { await post(page, { values: { [c.prop]: v } }); await page.waitForTimeout(60); }
      far[c.prop] = c.type === 'text' ? c.default : tries[tries.length - 1];
    }
    await post(page, { values: far, replay: true });
    await page.waitForTimeout(200);
    await act(page);
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(out, 'controls-far-end.png'), fullPage: true });
    const overFar = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overFar > 0) problems.push(`with every control at its far end the page is ${overFar}px too wide`);
    if (meta.trigger === 'press') await page.mouse.up();
    await page.close();
  }

  // 3. The keyboard, and focus.
  if (!auto) {
    const page = await open(1280, 'dl');
    await page.evaluate(sampler);
    await page.waitForTimeout(150);
    // Playing it from outside must not move focus (an overlay opened that way may take it).
    if (!meta.overlay && meta.trigger !== 'hover' && meta.trigger !== 'press') {
      const before = await page.evaluate(() => document.activeElement?.tagName);
      await post(page, { play: true }); await page.waitForTimeout(500);
      await post(page, { play: true }); await page.waitForTimeout(500);
      const after = await page.evaluate(() => document.activeElement?.tagName);
      if (before !== after) problems.push(`playing the motion moved focus (to <${String(after).toLowerCase()}>); an animation must never move focus`);
    }
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(sampler);
    await page.waitForTimeout(150);
    const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
    const has = await page.evaluate((sel) => { const t = document.querySelector('[data-motion-trigger]'); return Boolean(t && (t.matches(sel) || t.querySelector(sel))); }, FOCUSABLE);
    if (!has) problems.push('nothing in the trigger can take focus, so the keyboard cannot set the motion off');
    else {
      let reached = false;
      for (let i = 0; i < 60 && !reached; i++) {
        await page.keyboard.press('Tab');
        reached = await page.evaluate(() => { const t = document.querySelector('[data-motion-trigger]'); return Boolean(t && document.activeElement && (t === document.activeElement || t.contains(document.activeElement))); });
      }
      if (!reached) problems.push('Tab never reaches the trigger');
      else {
        await page.evaluate(() => { window.__focus = document.activeElement; });
        await page.waitForTimeout(350);
        const from = await mark(page);
        const key = meta.key || (meta.trigger === 'hover' ? null : meta.trigger === 'scroll' ? 'PageDown' : 'Enter');
        if (key) await page.keyboard.press(key);
        else { await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(400); await page.keyboard.press('Tab'); }
        const seen = await settle(page, from, 4000);
        if (!seen.ms && !seen.changes && !seen.scrolls && !seen.loops) problems.push(`nothing happens from the keyboard (${key ? `pressed ${key} on the trigger` : 'focused the trigger'})`);
        await page.screenshot({ path: join(out, 'keyboard.png'), fullPage: true });
        if (meta.overlay) {
          await page.keyboard.press('Escape');
          await settle(page, await mark(page), 4000);
          const home = await page.evaluate(() => document.activeElement === window.__focus);
          if (!home) problems.push('after Escape, focus did not return to what opened the overlay');
        } else {
          const kept = await page.evaluate(() => { const t = document.querySelector('[data-motion-trigger]'); const a = document.activeElement; return Boolean(a && a !== document.body && (a === window.__focus || (t && t.contains(a)))); });
          if (!kept) problems.push('focus left the trigger after the motion; an animation must never move or drop focus');
        }
      }
    }
    await page.close();
  }

  // 4. On a phone, with motion.
  {
    const page = await open(390, 'linear');
    await page.evaluate(sampler);
    await page.waitForTimeout(150);
    const from = await mark(page);
    await act(page);
    await settle(page, from);
    await page.screenshot({ path: join(out, 'motion-390.png'), fullPage: true });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) problems.push(`with motion, on a phone: ${over}px wider than a 390px screen`);
    if (meta.trigger === 'press') await page.mouse.up();
    await page.close();
  }

  // 5. As a card on /library: the dark stage, 840 by 630, playing by itself.
  {
    const page = await open(840, 'dl', { viewport: { width: 840, height: 630 } }, '?thumb');
    for (const ms of [600, 1000, 2400]) {
      await page.waitForTimeout(ms === 600 ? 600 : ms === 1000 ? 400 : 1400);
      await page.screenshot({ path: join(out, `card-dl-${ms}ms.png`) });
    }
    const over = await page.evaluate(() => [document.documentElement.scrollWidth - document.documentElement.clientWidth, document.documentElement.scrollHeight - document.documentElement.clientHeight]);
    if (over[0] > 0) problems.push(`as a card it is ${over[0]}px too wide`);
    if (over[1] > 0) notes.push(`as a card the demo is ${over[1]}px taller than the card (840 by 630)`);
    await page.close();
  }

  problems.push(...[...new Set(errors)].map((e) => `browser error, ${e}`));
  const unique = [...new Set(problems)];
  console.log(`${id}: ${unique.length ? `${unique.length} problem(s)\n  - ${unique.join('\n  - ')}` : 'passes'}\n  script alone ${kb} KB (includes React, about 190 KB). ${notes.join('. ')}.\n  Screenshots: node_modules/.cache/motion-check/${id}/`);
  if (unique.length) failed = true;
}
await browser.close();
process.exit(failed ? 1 : 0);
