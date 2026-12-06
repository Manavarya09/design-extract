// Films a motion, so it can be watched frame by frame:
//
//   node scripts/film-motion.mjs <id> [<id> ...]
//
// Opens the built preview from the dev server (FILM_BASE, default
// http://localhost:4210/library-preview/motion-<id>.html), then
//   1. plays it at full speed and records, every frame, where the tracked
//      element is: the numbers say whether it jumps, stalls or snaps
//   2. plays it at a tenth of the speed and photographs it on the way there,
//      on the way back, and when it is turned round mid-flight
// The photographs go to node_modules/.cache/motion-film/<id>.png as one
// sheet, with the numbers in <id>.json. Look at the sheet.

import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './library-measure-core.mjs';

const WEB = process.cwd();
const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const OUT = join(WEB, 'node_modules/.cache/motion-film');
mkdirSync(OUT, { recursive: true });
const browser = await launch();
const W = 760, H = 620;

function sampler() {
  const m = { frames: [] };
  window.__m = m;
  const nums = (s) => (String(s).match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  const tick = () => {
    const running = document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.timeline instanceof DocumentTimeline && a.effect.getComputedTiming().iterations !== Infinity).length;
    const kit = window.__dlMotion ? window.__dlMotion.moving.size : 0;
    const el = document.querySelector('[data-motion-track]');
    let v = null;
    if (el) { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); v = [r.left, r.top, r.width, r.height, Number(cs.opacity) * 100, ...nums(cs.clipPath === 'none' ? '' : cs.clipPath).slice(0, 4)]; }
    m.frames.push({ t: performance.now(), busy: running + kit, v });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// What the numbers say about one run of frames.
function judge(frames) {
  const busy = frames.filter((f) => f.busy);
  if (!busy.length) return { ms: 0 };
  const run = frames.slice(frames.indexOf(busy[0]) - 1 < 0 ? 0 : frames.indexOf(busy[0]) - 1, frames.lastIndexOf(busy[busy.length - 1]) + 3).filter((f) => f.v);
  const ms = Math.round(busy[busy.length - 1].t - busy[0].t);
  const out = { ms, frames: run.length, slowFrames: 0, channels: [] };
  for (let i = 1; i < run.length; i++) if (run[i].t - run[i - 1].t > 25) out.slowFrames += 1;
  const names = ['x', 'y', 'w', 'h', 'opacity', 'clip0', 'clip1', 'clip2', 'clip3'];
  for (let c = 0; c < (run[0]?.v.length || 0); c++) {
    const xs = run.map((f) => f.v[c]);
    if (xs.some((x) => typeof x !== 'number')) continue;
    const range = Math.max(...xs) - Math.min(...xs);
    if (range < (c === 4 ? 2 : 0.6)) continue;
    const steps = xs.slice(1).map((x, i) => x - xs[i]);
    const biggest = Math.max(...steps.map(Math.abs));
    let turns = 0;
    let dir = 0;
    for (const s of steps) { if (Math.abs(s) < range * 0.004) continue; const d = Math.sign(s); if (dir && d !== dir) turns += 1; dir = d; }
    const last = steps.filter((s) => Math.abs(s) > 0.01);
    out.channels.push({ name: names[c], from: +xs[0].toFixed(1), to: +xs[xs.length - 1].toFixed(1), range: +range.toFixed(1), biggestStep: +(biggest / range).toFixed(2), firstStep: +(Math.abs(steps.find((s) => Math.abs(s) > 0.01) || 0) / range).toFixed(2), lastStep: +(Math.abs(last[last.length - 1] || 0) / range).toFixed(3), turns });
  }
  return out;
}

for (const id of ids) {
  const slug = `motion-${id}`;
  const meta = JSON.parse(readFileSync(join(WEB, 'registry/motion/meta', `${id}.json`), 'utf8'));
  // FILM_SRC=check films the page check-motion.mjs built for this motion alone.
  const url = process.env.FILM_SRC === 'check' ? `${pathToFileURL(join(WEB, 'node_modules/.cache/motion-check', id, 'index.html')).href}#dl` : `${process.env.FILM_BASE || 'http://localhost:4210'}/library-preview/${slug}.html#dl`;
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(sampler);
  await page.waitForTimeout(300);
  const post = (data) => page.evaluate(([s, d]) => window.postMessage({ dlFx: s, ...d }, '*'), [slug, data]);
  const trigger = () => page.locator('[data-motion-trigger]').first();
  const act = async (back = false) => {
    if (meta.trigger === 'hover') { if (back) await page.mouse.move(2, 2); else await trigger().hover(); return; }
    if (meta.trigger === 'press') {
      if (back) { await page.mouse.up(); return; }
      const box = await trigger().boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      return;
    }
    await post({ play: true });
  };
  const count = () => page.evaluate(() => window.__m.frames.length);
  const since = (from) => page.evaluate((n) => window.__m.frames.slice(n), from);
  const quiet = async (max = 5000) => page.evaluate(async (limit) => {
    const began = performance.now();
    let lastBusy = began;
    let seen = false;
    for (;;) {
      await new Promise((r) => requestAnimationFrame(r));
      const f = window.__m.frames[window.__m.frames.length - 1];
      const now = performance.now();
      if (f.busy) { lastBusy = now; seen = true; }
      if ((seen && now - lastBusy > 200) || (!seen && now - began > 700) || now - began > limit) return;
    }
  }, max);

  // 1. Full speed, the numbers.
  let n = await count();
  await act();
  await quiet();
  const there = judge(await since(n));
  n = await count();
  await act(true);
  await quiet();
  const back = judge(await since(n));

  // 2. A tenth of the speed, the photographs.
  const shots = [];
  const snap = async (label) => { shots.push({ label, data: (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64') }); };
  await post({ speed: 0.1 });
  await page.waitForTimeout(200);
  await snap('rest');
  const film = async (label, ms, doAct, marks = [0.04, 0.12, 0.25, 0.45, 0.7, 1.15]) => {
    const total = Math.min(Math.max(ms, 120), 1500) * 10;
    const t0 = Date.now();
    await doAct();
    for (const p of marks) {
      const wait = t0 + total * p - Date.now();
      if (wait > 0) await page.waitForTimeout(wait);
      await snap(`${label} ${Math.round(((Date.now() - t0) / total) * 100)}%`);
    }
  };
  await film('there', there.ms, () => act());
  await quiet(20000);
  await film('back', back.ms || there.ms, () => act(true));
  await quiet(20000);
  if (meta.reversible) {
    const total = Math.min(Math.max(there.ms, 120), 1500) * 10;
    await act();
    await page.waitForTimeout(total * 0.3);
    await snap('turn: before');
    await act(true);
    await page.waitForTimeout(40);
    await snap('turn: just after');
    await page.waitForTimeout(total * 0.25);
    await snap('turn: later');
  }
  await page.close();

  const sheet = await browser.newPage({ viewport: { width: 1560, height: 400 } });
  await sheet.setContent(`<body style="margin:0;background:#222;font:13px/1.2 sans-serif;color:#fff"><div style="display:grid;grid-template-columns:repeat(4,390px)">${shots.map((s) => `<div><div style="padding:3px 6px;background:#000">${id}: ${s.label}</div><img src="data:image/jpeg;base64,${s.data}" style="width:390px;display:block"></div>`).join('')}</div></body>`);
  await sheet.screenshot({ path: join(OUT, `${id}.png`), fullPage: true });
  await sheet.close();
  const report = { id, trigger: meta.trigger, there, back, errors };
  writeFileSync(join(OUT, `${id}.json`), JSON.stringify(report, null, 1));
  const line = (r) => `${r.ms}ms ${r.frames || 0}f${r.slowFrames ? ` slow:${r.slowFrames}` : ''} ${(r.channels || []).map((c) => `${c.name}[${c.from}>${c.to} big:${c.biggestStep} first:${c.firstStep} last:${c.lastStep} turns:${c.turns}]`).join(' ')}`;
  console.log(`${id}\n  there ${line(there)}\n  back  ${line(back)}${errors.length ? `\n  ERRORS ${errors.join(' | ')}` : ''}`);
}
await browser.close();
