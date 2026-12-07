'use client';

// The sound side of the library, in the browser: the gallery's sound cards and
// a sound's own page (the stage, the settings, a real control to try it on, and
// the code with the values you set).
//
// The recipes are TypeScript in registry/sounds; scripts/build-sounds.mjs
// bundles them into one small module that is fetched the first time a sound
// card comes into view. A preview renders the recipe off screen (render() in
// the kit, the same chain an installed sound plays through) and plays that
// buffer, so the picture drawn is exactly what is heard. Previews play
// whenever they are pressed: here the sound is the content, not decoration.
//
// The picture is the sound's spectrogram: time across, pitch up (on a log
// scale, 60Hz to 16kHz), loudness as heat from black through green to lime
// and white. A low thud glows at the bottom, a glass ping as a thin bright
// line near the top, a whoosh as a smear that climbs.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// ---------------------------------------------------------------------------
// Loading, rendering and playing.

let kit = null;
const load = (url) => (kit ||= import(/* webpackIgnore: true */ url));
const buffers = new Map();
let ctx = null;
let master = null;

// The gallery's own volume: one gain every preview goes through, kept between
// visits. It is the site's, not the kit's: an installed sound has volume.
const VOLUME_KEY = 'designlang-sound-preview-volume';
export function previewVolume() {
  try { const v = Number(localStorage.getItem(VOLUME_KEY)); return Number.isFinite(v) && localStorage.getItem(VOLUME_KEY) !== null ? Math.max(0, Math.min(1, v)) : 1; } catch { return 1; }
}
export function setPreviewVolume(v) {
  try { localStorage.setItem(VOLUME_KEY, String(v)); } catch { /* storage unavailable */ }
  if (master) master.gain.value = v;
}

/** The rendered buffer of a sound with these settings, cached. */
async function bufferFor(item, values) {
  const key = `${item.id}|${JSON.stringify(values)}`;
  if (!buffers.has(key)) {
    if (buffers.size > 200) buffers.clear();
    buffers.set(key, load(item.bundle).then((m) => m.render(m.SOUNDS[item.id], values)).catch((e) => { buffers.delete(key); throw e; }));
  }
  return buffers.get(key);
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain();
    master.gain.value = previewVolume();
    master.connect(ctx.destination);
  }
  return ctx;
}

/** An ear on one card's sound: the blob reads its level and its lows and highs. */
function earFor() {
  const c = audio();
  if (!c) return null;
  const a = c.createAnalyser();
  a.fftSize = 512;
  a.smoothingTimeConstant = 0.35;
  a.connect(master);
  return a;
}

/** Plays a rendered buffer now. A rate a little off 1 is how the demos wander, like play() does. */
function playBuffer(buffer, rate = 1, ear = null) {
  if (!audio()) return null;
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  src.connect(ear || master);
  src.start();
  return buffer.duration / rate;
}

// Where the sound has fallen 50dB under its peak: the end worth drawing.
function audibleEnd(buffer) {
  const L = buffer.getChannelData(0);
  const R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L;
  let peak = 0;
  for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const floor = peak * 0.00316;
  let end = L.length - 1;
  while (end > 0 && Math.abs(L[end]) < floor && Math.abs(R[end]) < floor) end--;
  return { peak, end: Math.min(L.length, end + Math.floor(buffer.sampleRate * 0.015)) };
}

// An in-place radix-2 FFT.
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

const SIZE = 1024;
const HANN = Float32Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (SIZE - 1)));

/** The sound as a cols x rows grid of heat from 0 to 1, its audible length in ms and its peak in dBFS. */
function shapeOf(buffer, cols, rows) {
  const { peak, end } = audibleEnd(buffer);
  const sr = buffer.sampleRate;
  const L = buffer.getChannelData(0);
  const R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L;
  const heat = new Float32Array(cols * rows);
  const bins = SIZE / 2;
  const lo = 60;
  const hi = 16000;
  const bandOf = (r) => Math.min(bins - 1, Math.max(1, Math.round(((lo * (hi / lo) ** (r / rows)) / sr) * SIZE)));
  const edges = Array.from({ length: rows + 1 }, (_, r) => bandOf(r));
  const re = new Float32Array(SIZE);
  const im = new Float32Array(SIZE);
  let top = 1e-12;
  for (let c = 0; c < cols; c++) {
    const center = Math.floor((c + 0.5) * (end / cols));
    for (let i = 0; i < SIZE; i++) {
      const at = center - SIZE / 2 + i;
      re[i] = at >= 0 && at < L.length ? ((L[at] + R[at]) / 2) * HANN[i] : 0;
      im[i] = 0;
    }
    fft(re, im);
    for (let r = 0; r < rows; r++) {
      let m = 0;
      for (let b = edges[r]; b <= Math.max(edges[r], edges[r + 1] - 1); b++) m = Math.max(m, re[b] * re[b] + im[b] * im[b]);
      heat[(rows - 1 - r) * cols + c] = m;
      top = Math.max(top, m);
    }
  }
  // 66dB of range under the loudest cell, so quiet tails still show.
  for (let i = 0; i < heat.length; i++) heat[i] = Math.max(0, 1 + (10 * Math.log10(heat[i] / top + 1e-12)) / 66);
  return { heat, cols, rows, ms: Math.round((end / sr) * 1000), db: peak ? 20 * Math.log10(peak) : -Infinity, end: end / sr };
}

// Black, deep green, green, lime, white: designlang's own colours.
const STOPS = [[0, [10, 10, 10]], [0.3, [14, 38, 16]], [0.55, [52, 104, 24]], [0.8, [212, 245, 107]], [1, [255, 255, 255]]];
const LUT = Array.from({ length: 256 }, (_, i) => {
  const t = i / 255;
  const k = STOPS.findIndex(([at]) => at >= t);
  const [a, ca] = STOPS[Math.max(0, k - 1)];
  const [b, cb] = STOPS[Math.max(0, k)];
  const f = b === a ? 0 : (t - a) / (b - a);
  return ca.map((v, j) => Math.round(v + (cb[j] - v) * f));
});

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A sound you can press: its picture, whether it is playing, and how far in. */
function usePlayable(item, values, cols, rows) {
  const [shape, setShape] = useState(null);
  const [at, setAt] = useState(-1);
  const frame = useRef(0);
  const ear = useRef(null);
  const [want, setWant] = useState(false);
  const key = JSON.stringify(values);
  useEffect(() => {
    if (!want) return undefined;
    let live = true;
    bufferFor(item, values).then((b) => { if (live) setShape(shapeOf(b, cols, rows)); }).catch(() => {});
    return () => { live = false; };
  }, [want, item.id, key, cols, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const play = useCallback(async (rate = 1) => {
    setWant(true);
    const b = await bufferFor(item, values);
    if (!ear.current) ear.current = earFor();
    const length = playBuffer(b, rate, ear.current);
    if (!length) return 0;
    const s = shapeOf(b, cols, rows);
    setShape(s);
    cancelAnimationFrame(frame.current);
    if (reduced()) { setAt(1); setTimeout(() => setAt(-1), s.end * 1000 + 120); return s.end / rate; }
    const t0 = performance.now();
    const run = () => {
      const p = (performance.now() - t0) / ((s.end * 1000) / rate);
      if (p >= 1) { setAt(-1); return; }
      setAt(p);
      frame.current = requestAnimationFrame(run);
    };
    run();
    return s.end / rate;
  }, [item, key, cols, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  return { shape, at, play, ear, wake: () => setWant(true) };
}

// ---------------------------------------------------------------------------
// The spectrogram. Drawn small and scaled up with smoothing, so it reads as a
// soft heat map. While it plays, what is still to come is dimmed and a line
// marks where the sound is.

function Spectro({ shape, at, label }) {
  const canvas = useRef(null);
  const small = useMemo(() => {
    if (!shape || typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = shape.cols;
    c.height = shape.rows;
    const g = c.getContext('2d');
    const img = g.createImageData(shape.cols, shape.rows);
    for (let i = 0; i < shape.heat.length; i++) {
      const [r, gg, b] = LUT[Math.min(255, Math.round(shape.heat[i] ** 1.9 * 255))];
      img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }, [shape]);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(box.width * dpr));
    const h = Math.max(1, Math.round(box.height * dpr));
    if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    const g = el.getContext('2d');
    g.fillStyle = '#0a0a0a';
    g.fillRect(0, 0, w, h);
    if (!small) return;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(small, 0, 0, w, h);
    if (at >= 0 && at < 1) {
      const x = Math.round(at * w);
      g.fillStyle = 'rgba(10, 10, 10, 0.62)';
      g.fillRect(x, 0, w - x, h);
      g.fillStyle = '#ffffff';
      g.fillRect(x - Math.round(dpr), 0, Math.max(1, Math.round(1.5 * dpr)), h);
    }
  }, [small, at]);
  return <canvas ref={canvas} className={shape ? 'sd-spec' : 'sd-spec is-empty'} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}


// ---------------------------------------------------------------------------
// The blob: two soft shapes, one over the other, that breathe slowly while the
// card waits and swell, part and wobble with the sound while it plays. The
// lows feed the back shape, the highs the front one. Each sound has its own
// shapes (from its name) and its group's two colours. Drawn on a canvas only
// while it is on screen; still for people who ask for less motion.

const PALETTES = {
  'Taps and clicks': ['#f0a23b', '#ff5d6c'],
  'Toggles and controls': ['#d4f56b', '#2fc99a'],
  Feedback: ['#ffb547', '#ff4f7b'],
  Notifications: ['#4cc3f0', '#2fd6a9'],
  Transitions: ['#7fd8ff', '#d4f56b'],
  Moments: ['#ffd23f', '#ff6f4f'],
};
export const paletteOf = (group) => PALETTES[group] || PALETTES['Taps and clicks'];
// Where the shapes cross, the two colours multiplied, like inks laid one on the other.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const inked = (a, b) => `rgb(${rgb(a).map((v, i) => Math.round((v * rgb(b)[i]) / 255)).join(',')})`;

const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// A shape: eight points round a centre, each pushed in and out by a few slow waves.
function makeShape(seed) {
  const r = rng(seed);
  return Array.from({ length: 7 }, () => ({ base: 0.74 + r() * 0.42, waves: [0, 1, 2].map(() => ({ f: 0.2 + r() * 0.55, ph: r() * Math.PI * 2, a: 0.05 + r() * 0.09 })) }));
}

function drawShape(g, pts, cx, cy, R, t, wobble, spin) {
  const n = pts.length;
  const xy = pts.map((p, i) => {
    let k = p.base;
    for (const w of p.waves) k += Math.sin(t * w.f * 2 * Math.PI + w.ph) * w.a * wobble;
    const ang = (i / n) * Math.PI * 2 + spin;
    return [cx + Math.cos(ang) * R * k, cy + Math.sin(ang) * R * k];
  });
  g.beginPath();
  for (let i = 0; i < n; i++) {
    // Catmull-Rom through the points, as cubic curves: a closed, smooth outline.
    const p0 = xy[(i - 1 + n) % n], p1 = xy[i], p2 = xy[(i + 1) % n], p3 = xy[(i + 2) % n];
    if (i === 0) g.moveTo(p1[0], p1[1]);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  g.closePath();
}

function Blob({ id, group, ear, playing, big = false, label }) {
  const canvas = useRef(null);
  const live = useRef({ level: 0, low: 0, high: 0, t: 0, last: 0 });
  const playingRef = useRef(playing);
  playingRef.current = playing;
  useEffect(() => {
    const el = canvas.current;
    if (!el) return undefined;
    const [ca, cb] = paletteOf(group);
    const mix = inked(ca, cb);
    const seed = hash(id);
    const back = makeShape(seed);
    const front = makeShape(seed ^ 0x9e3779b9);
    const still = reduced();
    const time = new Uint8Array(512);
    const freq = new Uint8Array(256);
    let raf = 0;
    let seen = false;
    const draw = (now) => {
      const box = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(box.width * dpr));
      const h = Math.max(1, Math.round(box.height * dpr));
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      const s = live.current;
      const dt = s.last ? Math.min(0.05, (now - s.last) / 1000) : 0.016;
      s.last = now;
      // Hear: level from the waveform, lows and highs from the spectrum.
      let level = 0, low = 0, high = 0;
      const a = ear?.current;
      if (a && playingRef.current) {
        a.getByteTimeDomainData(time);
        let sum = 0;
        for (let i = 0; i < time.length; i++) { const v = (time[i] - 128) / 128; sum += v * v; }
        level = Math.min(1, Math.sqrt(sum / time.length) * 4.5);
        a.getByteFrequencyData(freq);
        const bin = a.context.sampleRate / a.fftSize;
        let lo = 0, nl = 0, hi = 0, nh = 0;
        for (let i = 1; i < freq.length; i++) { const f = i * bin; if (f < 400) { lo += freq[i]; nl++; } else if (f > 1500) { hi += freq[i]; nh++; } }
        low = nl ? lo / nl / 255 : 0;
        high = nh ? hi / nh / 255 : 0;
      }
      // Fast up, slower down, like a meter: the shapes jump on the strike and settle.
      const ease = (cur, to, up, down) => cur + (to - cur) * (1 - Math.exp(-dt / (to > cur ? up : down)));
      s.level = ease(s.level, level, 0.012, 0.16);
      s.low = ease(s.low, low, 0.015, 0.22);
      s.high = ease(s.high, high, 0.01, 0.14);
      s.t += dt * (0.35 + s.level * 2.4);
      const g = el.getContext('2d');
      g.clearRect(0, 0, w, h);
      const R = Math.min(w, h) * (big ? 0.28 : 0.26);
      const cx = w / 2, cy = h / 2;
      const part = R * (0.2 + s.level * 0.24);
      const backAt = [cx - part * 0.75, cy + part * 0.3, R * (1 + s.low * 0.42 + s.level * 0.1), s.t, 1 + s.low * 2.5, s.t * 0.08];
      const frontAt = [cx + part * 0.75, cy - part * 0.25, R * (0.9 + s.high * 0.36 + s.level * 0.12), s.t * 1.13 + 7, 1 + s.high * 3.2, -s.t * 0.06 + 1.3];
      g.save();
      if (s.level > 0.02) { g.shadowColor = ca; g.shadowBlur = R * 0.6 * s.level; }
      g.fillStyle = ca;
      drawShape(g, back, ...backAt);
      g.fill();
      g.restore();
      g.save();
      if (s.level > 0.02) { g.shadowColor = cb; g.shadowBlur = R * 0.6 * s.level; }
      g.fillStyle = cb;
      drawShape(g, front, ...frontAt);
      g.fill();
      g.restore();
      // The crossing, in the two colours multiplied.
      g.save();
      drawShape(g, back, ...backAt);
      g.clip();
      g.fillStyle = mix;
      drawShape(g, front, ...frontAt);
      g.fill();
      g.restore();
    };
    const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
    const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (!seen) return stop();
      if (still && !playingRef.current) { stop(); draw(performance.now()); return undefined; }
      return start();
    });
    io.observe(el);
    draw(performance.now());
    const wake = () => { if (seen) start(); };
    el.addEventListener('sd:wake', wake);
    return () => { stop(); io.disconnect(); el.removeEventListener('sd:wake', wake); };
  }, [id, group, big]); // eslint-disable-line react-hooks/exhaustive-deps
  // With reduced motion the blob only moves while its sound plays.
  useEffect(() => { if (playing) canvas.current?.dispatchEvent(new Event('sd:wake')); }, [playing]);
  return <canvas ref={canvas} className="sd-blob" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

const PlayIcon = ({ playing }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" /> : <path d="M4.5 2.8v10.4L13 8z" fill="currentColor" />}
  </svg>
);
const TuneIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M2 4h7M12 4h2M2 8h2M7 8h7M2 12h9M14 12h0" /><circle cx="10.5" cy="4" r="1.5" /><circle cx="5.5" cy="8" r="1.5" /><circle cx="12.5" cy="12" r="1.5" />
  </svg>
);

const shown = (v) => (Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2))));
const out = (c, v) => (c.prop === 'pitch' && v > 0 ? `+${v}` : shown(v));
const callOf = (item, values, defaults) => {
  const changed = Object.keys(values).filter((k) => values[k] !== defaults[k]);
  return `${item.play}(${changed.length ? `{ ${changed.map((k) => `${k}: ${shown(values[k])}`).join(', ')} }` : ''})`;
};

/** Settings that play the sound again once the hand has stopped moving. */
function useSettle(values, play) {
  const settle = useRef(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return undefined; }
    clearTimeout(settle.current);
    settle.current = setTimeout(() => play(), 160);
    return () => clearTimeout(settle.current);
  }, [values]); // eslint-disable-line react-hooks/exhaustive-deps
}

// ---------------------------------------------------------------------------
// A card in the gallery. The picture plays the sound; the tune button opens
// the sound's settings on the card itself, and every change is heard; the
// name is the link to the sound's page.

const CARD_KEYS = ['pitch', 'depth', 'tone', 'space', 'volume'];

export function SoundCard({ item, tag = null, isNew = false, plain = false }) {
  const defaults = item.defaults;
  const [values, setValues] = useState(defaults);
  const { shape, at, play, ear, wake } = usePlayable(item, values, 96, 40);
  const [tuning, setTuning] = useState(false);
  const [copied, setCopied] = useState(false);
  useSettle(values, play);
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { wake(); io.disconnect(); } }, { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Play all, from the bar above the gallery: it asks each card in turn.
  useEffect(() => {
    const on = (e) => { if (e.detail?.id === item.id) e.detail.reply(play()); };
    window.addEventListener('sd:play', on);
    return () => window.removeEventListener('sd:play', on);
  }, [item.id, play]);
  const controls = (item.controls || []).filter((c) => CARD_KEYS.includes(c.prop)).sort((a, b) => CARD_KEYS.indexOf(a.prop) - CARD_KEYS.indexOf(b.prop));
  const changed = Object.keys(values).some((k) => values[k] !== defaults[k]);
  const call = callOf(item, values, defaults);
  const copy = async () => { try { await navigator.clipboard.writeText(call); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard unavailable */ } };
  const playing = at >= 0;
  return (
    <li className={tuning ? 'lb-card sd-card is-tuning' : 'lb-card sd-card'} data-sound={item.id}>
      <div ref={box} className={`lb-thumb sd-thumb${playing ? ' is-playing' : ''}`}>
        <Blob id={item.id} group={item.group} ear={ear} playing={at >= 0} />
        <button type="button" className="sd-hit" onClick={() => play()} aria-label={`Play ${item.name}`}>
          <span className="sd-top"><span>{item.made || item.group}</span><span>{shape ? `${shape.ms} ms` : `${Math.round(item.length * 1000)} ms`}</span></span>
          <span className="sd-go"><PlayIcon playing={playing} /></span>
        </button>
        <button type="button" className={changed ? 'sd-tune is-set' : 'sd-tune'} aria-expanded={tuning} aria-label={`Tune ${item.name}`} title="Tune it" onClick={() => setTuning((t) => !t)}><TuneIcon /></button>
        {tuning ? (
          <div className="sd-panel" role="group" aria-label={`Settings for ${item.name}`}>
            {controls.map((c) => (
              <label key={c.prop} className={values[c.prop] !== defaults[c.prop] ? 'sd-row is-set' : 'sd-row'}>
                <span>{c.label.replace(', semitones', '')}</span>
                <input type="range" min={c.min} max={c.max} step={c.step} value={values[c.prop]} onChange={(e) => setValues((v) => ({ ...v, [c.prop]: Number(e.target.value) }))} />
                <output>{out(c, values[c.prop])}</output>
              </label>
            ))}
            <div className="sd-panel-foot">
              <code>{call}</code>
              <button type="button" onClick={copy}><span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span></button>
              <button type="button" onClick={() => setValues(defaults)} disabled={!changed}>Reset</button>
              <button type="button" className="sd-done" onClick={() => setTuning(false)}>Done</button>
            </div>
          </div>
        ) : null}
      </div>
      <h3><a href={`/library/${item.slug}`}>{item.name}</a>{isNew ? <span className="lb-new">New</span> : null}{tag ? <span className="lb-tag">{tag}</span> : null}</h3>
      {plain ? <p>{item.use}</p> : <p>{item.summary}</p>}
    </li>
  );
}

// ---------------------------------------------------------------------------
// The bar above the sound gallery: play every sound shown, one after another,
// and the volume of the previews.

export function SoundBar() {
  const [running, setRunning] = useState(false);
  const [now, setNow] = useState(null);
  const [volume, setVolume] = useState(1);
  const stop = useRef(false);
  useEffect(() => { setVolume(previewVolume()); }, []);
  useEffect(() => () => { stop.current = true; }, []);
  const playAll = async () => {
    if (running) { stop.current = true; return; }
    stop.current = false;
    setRunning(true);
    // The person scrolling takes the page back: the run stops. Only their own
    // wheel, touch or scroll keys count, not the run's own scrolling.
    const KEYS = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '];
    const yours = (e) => { if (e.type !== 'keydown' || (KEYS.includes(e.key) && !(e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName)))) stop.current = true; };
    const events = ['wheel', 'touchmove', 'keydown'];
    events.forEach((t) => window.addEventListener(t, yours, { passive: true }));
    const ids = [...document.querySelectorAll('.sd-card[data-sound]')].map((el) => el.getAttribute('data-sound'));
    for (const id of ids) {
      if (stop.current) break;
      const el = document.querySelector(`.sd-card[data-sound="${id}"]`);
      if (!el) continue;
      setNow(el.querySelector('h3 a')?.textContent || id);
      el.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
      const length = await new Promise((resolve) => {
        window.dispatchEvent(new CustomEvent('sd:play', { detail: { id, reply: (p) => Promise.resolve(p).then(resolve, () => resolve(0)) } }));
        setTimeout(() => resolve(0), 4000);
      });
      const until = performance.now() + Math.min(2600, Math.max(420, (length || 0) * 1000 + 260));
      while (!stop.current && performance.now() < until) await new Promise((r) => setTimeout(r, 50));
    }
    events.forEach((t) => window.removeEventListener(t, yours));
    setRunning(false);
    setNow(null);
  };
  const vol = (v) => { setVolume(v); setPreviewVolume(v); };
  return (
    <div className="sd-bar">
      <p>Press a sound to hear it. Each is made live in your browser, so it can be pitched, deepened and given room without a new file.</p>
      <div className="sd-bar-tools">
        <button type="button" className={running ? 'sd-all is-on' : 'sd-all'} onClick={playAll} aria-pressed={running}>
          <PlayIcon playing={running} />
          <span>{running ? 'Stop' : 'Play them in turn'}</span>
        </button>
        <span className="sd-now" aria-live="polite">{now ? `Now: ${now}` : ''}</span>
        <label className="sd-vol">
          <span>Volume</span>
          <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => vol(Number(e.target.value))} aria-valuetext={`${Math.round(volume * 100)}%`} />
          <output>{Math.round(volume * 100)}%</output>
        </label>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// A sound's page: the stage, a real control to try it on, the settings and
// the code.

export function SoundShowcase({ item, pair = null }) {
  const defaults = useMemo(() => Object.fromEntries(item.controls.map((c) => [c.prop, c.default])), [item]);
  const [values, setValues] = useState(defaults);
  const { shape, at, play, ear, wake } = usePlayable(item, values, 220, 72);
  useEffect(() => { wake(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useSettle(values, play);
  // Space plays the sound, unless the person is typing or on a control.
  useEffect(() => {
    const onKey = (e) => {
      const el = e.target;
      if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(el.tagName))) return;
      e.preventDefault();
      play();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [play]);

  const set = (prop, v) => setValues((old) => ({ ...old, [prop]: v }));
  const changed = item.controls.filter((c) => values[c.prop] !== defaults[c.prop]);
  const code = `import { ${item.play} } from "@/components/sounds/${item.id}"\n\n${callOf(item, values, defaults)}`;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard unavailable */ }
  };
  const download = async () => {
    const m = await load(item.bundle);
    const b = await bufferFor(item, values);
    const url = URL.createObjectURL(m.toWav(b));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.id}.wav`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const playing = at >= 0;
  return (
    <div className="sd-show">
      <div className="sd-stage">
        <div className="sd-stage-blob">
          <Blob id={item.id} group={item.group} ear={ear} playing={at >= 0} big label={`${item.name}: two shapes that move with the sound`} />
          <button type="button" className="sd-stage-hit" onClick={() => play()} aria-label={`Play ${item.name}`} />
        </div>
        <div className="sd-stage-spec">
          <Spectro shape={shape} at={at} label={shape ? `Spectrogram of ${item.name}: ${shape.ms} milliseconds, pitch from low at the bottom to high at the top` : undefined} />
          <span className="sd-axis" aria-hidden="true"><span>16k</span><span>1k</span><span>60 Hz</span></span>
        </div>
        <div className="sd-stage-bar">
          <button type="button" className={playing ? 'sd-big is-playing' : 'sd-big'} onClick={() => play()} aria-label={`Play ${item.name}`}>
            <PlayIcon playing={playing} />
          </button>
          <dl className="sd-read">
            <div><dt>Length</dt><dd>{shape ? `${shape.ms} ms` : '…'}</dd></div>
            <div><dt>Peak</dt><dd>{shape ? `${shape.db.toFixed(1)} dBFS` : '…'}</dd></div>
            <div><dt>Made of</dt><dd>{item.made || 'Web Audio'}</dd></div>
          </dl>
          <p className="sd-hint"><kbd>Space</kbd> plays it</p>
        </div>
      </div>

      <Demo item={item} pair={pair} values={values} />

      <form className="lb-ctl" aria-label={`Settings for ${item.name}`} onSubmit={(e) => e.preventDefault()}>
        <div className="lb-ctl-head">
          <h2>Tune it</h2>
          <span className="sd-ctl-tools">
            <button type="button" className="lb-ctl-reset" onClick={download}>Download .wav</button>
            <button type="button" className="lb-ctl-reset" onClick={() => setValues(defaults)} disabled={!changed.length}>Reset</button>
          </span>
        </div>
        <div className="lb-ctl-list">
          {item.controls.map((c) => {
            const id = `sd-ctl-${c.prop}`;
            const v = values[c.prop];
            return (
              <div key={c.prop} className={`lb-k lb-k-range${v !== defaults[c.prop] ? ' is-set' : ''}`} style={{ '--p': `${((v - c.min) / (c.max - c.min)) * 100}%` }}>
                <label htmlFor={id}>{c.label}</label><output htmlFor={id}>{out(c, v)}</output>
                <input id={id} type="range" min={c.min} max={c.max} step={c.step} value={v} onChange={(e) => set(c.prop, Number(e.target.value))} />
              </div>
            );
          })}
        </div>
        <div className="lb-ctl-foot">
          <pre tabIndex={0} aria-label="The call with these settings"><code>{code}</code></pre>
          <button type="button" className="lb-ctl-copy" onClick={copy}><span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span></button>
        </div>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Try it: the sound on the kind of control it was made for. These play with a
// little wander in pitch, as play() does in an app.

function useDemoSound(item, values) {
  const wander = item.id === 'key' ? 0.5 : 0.12;
  return useCallback(async (extra = {}, other = null) => {
    const target = other || item;
    const v = other ? { ...other.defaults, volume: values.volume } : { ...values, ...extra };
    const b = await bufferFor(target, v);
    playBuffer(b, 2 ** (((Math.random() * 2 - 1) * wander) / 12));
  }, [item, values, wander]);
}

const TOASTS = {
  Feedback: { success: 'Saved. Your changes are live.', error: 'That did not send. Check the address and try again.', warning: 'You have unsaved changes.', complete: 'Export finished: 24 files.', info: 'A new version is available.' },
  Notifications: { notification: 'Maya invited you to Harbor.', message: 'Maya: sounds good, see you at 3', sent: 'Message sent', mention: '@you, can you look at this?', reminder: 'Standup starts in 5 minutes' },
  Moments: { celebrate: 'Your first project is live.' },
};

function Demo({ item, pair, values }) {
  const sound = useDemoSound(item, values);
  const [on, setOn] = useState(item.id !== 'toggle-on');
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(5);
  const [done, setDone] = useState([false, true, false, false]);
  const [toasts, setToasts] = useState([]);
  const [hover, setHover] = useState(false);
  const press = (e) => { if (e.type === 'keydown' && (e.repeat || (e.key !== 'Enter' && e.key !== ' '))) return; sound(); };
  let body = null;
  let note = null;
  if (item.demo === 'button') {
    const label = { tap: 'Continue', click: 'Bold', press: 'Pay now', select: 'Choose this plan', pop: 'Add to cart', drop: 'Drop it here', unlock: 'Unlock', coin: 'Send a tip', shutter: 'Take a screenshot', copy: 'Copy link', trash: 'Delete draft' }[item.id] || 'Press';
    body = <button type="button" className={`sd-demo-btn${item.id === 'press' ? ' is-big' : ''}`} onPointerDown={press} onKeyDown={press}>{label}</button>;
    note = 'Plays on the press, not the release, so it lands with the finger.';
  } else if (item.demo === 'toggle') {
    const flip = () => {
      const next = !on;
      setOn(next);
      if (pair && ((item.id === 'toggle-on' && !next) || (item.id === 'toggle-off' && next))) sound({}, pair);
      else sound();
    };
    body = (
      <label className="sd-demo-switch">
        <input type="checkbox" role="switch" checked={on} onChange={flip} />
        <span>{item.id === 'latch' ? 'Arm the alarm' : 'Email me about replies'}</span>
      </label>
    );
    note = pair ? `Turning it ${item.id === 'toggle-on' ? 'off' : 'on'} plays ${pair.name}, its pair.` : null;
  } else if (item.demo === 'slider') {
    body = (
      <label className="sd-demo-slider">
        <span>Zoom <output>{step * 10}%</output></span>
        <input type="range" min="0" max="10" step="1" value={step} onChange={(e) => { const s = Number(e.target.value); setStep(s); sound({ value: s / 10 }); }} />
      </label>
    );
    note = 'Each step passes its place to value, so the tick climbs as the slider does.';
  } else if (item.demo === 'keyboard') {
    body = <input className="sd-demo-input" type="text" placeholder="Type something" autoComplete="off" spellCheck={false} onKeyDown={(e) => { if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') sound(); }} />;
    note = 'Each key wanders a little in pitch. It never plays in a password field.';
  } else if (item.demo === 'list') {
    const rows = ['Inbox', 'Drafts', 'Sent', 'Archive', 'Spam', 'Bin'];
    body = (
      <div className="sd-demo-list">
        <ul role="listbox" aria-label="Folders">
          {rows.map((r) => <li key={r} role="option" aria-selected="false" tabIndex={0} onFocus={() => sound()} onPointerEnter={() => hover && sound()}>{r}</li>)}
        </ul>
        <label className="sd-demo-check"><input type="checkbox" checked={hover} onChange={(e) => setHover(e.target.checked)} /> Also when pointed at</label>
      </div>
    );
    note = 'Tab or arrow through the list. Sound on pointing is off unless someone turns it on.';
  } else if (item.demo === 'check') {
    const tasks = ['Write the brief', 'Pick the type', 'Fit the colours', 'Ship it'];
    body = (
      <ul className="sd-demo-tasks">
        {tasks.map((t, i) => (
          <li key={t}><label><input type="checkbox" checked={done[i]} onChange={(e) => { const d = [...done]; d[i] = e.target.checked; setDone(d); if (e.target.checked) sound(); }} /> {t}</label></li>
        ))}
      </ul>
    );
    note = 'Plays on ticking only; unticking stays quiet, so the two are told apart.';
  } else if (item.demo === 'toast') {
    const text = TOASTS[item.group]?.[item.id] || 'Done.';
    const show = () => {
      const id = Math.random();
      setToasts((t) => [...t.slice(-2), { id, text }]);
      sound();
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
    };
    body = (
      <div className="sd-demo-toast">
        <button type="button" className="sd-demo-btn" onClick={show}>Show it</button>
        <ol aria-live="polite">{toasts.map((t) => <li key={t.id}>{t.text}</li>)}</ol>
      </div>
    );
    note = 'The words on screen carry the news; the sound only draws the eye to them.';
  } else if (item.demo === 'sheet') {
    const toggle = () => {
      const next = !open;
      setOpen(next);
      if (pair && ((item.id === 'open' && !next) || (item.id === 'close' && next))) sound({}, pair);
      else sound();
    };
    body = (
      <div className={open ? 'sd-demo-sheet is-open' : 'sd-demo-sheet'}>
        <button type="button" className="sd-demo-btn" onClick={toggle} aria-expanded={open}>{open ? 'Close' : 'Open'} the panel</button>
        <div className="sd-demo-panel" hidden={!open}><b>Filters</b><span>Colour, size, price</span></div>
      </div>
    );
    note = pair ? `${item.id === 'open' ? 'Closing' : 'Opening'} it plays ${pair.name}, its pair.` : null;
  }
  return (
    <section className="sd-demo" aria-labelledby="sd-demo-h">
      <div className="sd-demo-head"><h2 id="sd-demo-h">Try it</h2>{note ? <p>{note}</p> : null}</div>
      <div className="sd-demo-body">{body}</div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// One sound as a pad, for a page outside the library (the home page's library
// section): its blob, moving with the sound, and the whole pad presses to play.
// Nothing loads until the pad is near the screen.

export function SoundPad({ item, label = 'Press to hear it' }) {
  const { at, play, ear, wake } = usePlayable(item, item.defaults, 48, 20);
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { wake(); io.disconnect(); } }, { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const playing = at >= 0;
  return (
    <div ref={box} className={`sd-pad${playing ? ' is-playing' : ''}`}>
      <Blob id={item.id} group={item.group} ear={ear} playing={playing} />
      <button type="button" className="sd-pad-hit" onClick={() => play()} aria-label={`Play ${item.name}`}>
        <span className="sd-pad-tag">{item.name}<span aria-hidden="true"> · </span>{item.made}</span>
        <span className="sd-pad-go" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="14" height="14"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
        </span>
        <span className="sd-pad-hint">{label}</span>
      </button>
    </div>
  );
}
