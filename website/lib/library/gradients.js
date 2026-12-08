// The gradients: the part of the library you paint with. Mesh, aurora and
// glow, linear, conic and beams, grain and texture, and gradients for text and
// borders. Each is a recipe of plain CSS layers (no image, no script, no
// package): stacked radial "mesh" blobs, colour mixed in OKLCH so the middle
// never goes muddy, grain from an SVG noise tile to stop banding, and motion
// that stops for people who ask for less of it.
//
// One recipe gives three things, all from the same values: the CSS (a class
// with its colours as custom properties, so they can still be changed after
// copying), a Tailwind CSS 4 utility, and a React component, which is what the
// registry installs. This file is pure: the gallery and the studio import it in
// the browser, the registry and the pages on the server.
//
// The WebGL group is the exception: live shaders (lib/library/shaders.js) drawn
// on a canvas by a small runtime, with the same studio and a React component.
//
// Gradients are not in ALL_ITEMS (that list is for previews in frames, with
// measured contrast). They have their own tab, their own pages under
// /library/gradients/<id>, and their own registry items, gradient-<id>.

export const GRADIENT_GROUP_NAMES = ['WebGL', 'Fluid', 'Light streaks', 'Mesh', 'Aurora and glow', 'Linear', 'Conic and beams', 'Grain and texture', 'Text and borders'];

// How fast a moving gradient goes, against its recipe's own period.
export const GRADIENT_SPEEDS = { slow: 1.7, medium: 1, fast: 0.55 };
export const GRADIENT_SPACES = [
  ['oklch', 'OKLCH: vivid, even middles'],
  ['oklab', 'OKLab: softer middles'],
  ['srgb', 'sRGB: the old default'],
  ['oklch longer hue', 'OKLCH, the long way round the hue wheel'],
];

import { fragmentOf, fallbackOf, RUNTIME_TS } from './shaders.js';

// --- WebGL gradients ---------------------------------------------------------
// Live shaders: the picture is computed for every pixel, every frame, so it can
// fold like liquid or ripple like light, which CSS cannot. `shader` names the
// look (lib/library/shaders.js); scale, flow and seed are its own controls,
// with labels and ranges in `knobs` where a look reads them differently.
export const SHADER_SPEEDS = { slow: 0.55, medium: 1, fast: 1.8 };
const KNOBS = { scale: ['Zoom', 0.4, 2.5, 0.05], flow: ['Flow', 0, 2, 0.05] };
const shader = (o) => ({ render: 'webgl', motion: 'shader', grain: 0.14, use: 'surface', seed: 3, ...o, knobs: { ...KNOBS, ...o.knobs } });
const WEBGL = [
  shader({ id: 'liquid-ember', name: 'Liquid ember', shader: 'flow', summary: 'Molten orange folding through dark red like lava under glass. Live, it never repeats.', base: '#0b0403', colours: ['#ff6a2b', '#ffc48a', '#ffe7c4', '#6e1508'], scale: 1, flow: 1, seed: 4 }),
  shader({ id: 'ocean-ink', name: 'Ocean ink', shader: 'flow', summary: 'Teal and sea foam curling through deep water. Calm, and alive behind a hero.', base: '#031418', colours: ['#1fb5a8', '#7fe0cf', '#e9f1d8', '#0b4f6c'], scale: 1.1, flow: 1.1, seed: 12 }),
  shader({ id: 'mercury', name: 'Mercury', shader: 'flow', summary: 'Silver and graphite poured like mercury, with white highlights rolling through.', base: '#0e0f12', colours: ['#c9ced6', '#7c8491', '#ffffff', '#3a3f48'], scale: 0.9, flow: 1.2, seed: 27, grain: 0.1 }),
  shader({ id: 'lime-current', name: 'Lime current', shader: 'mesh', summary: 'Lime, emerald and pale mint drifting over black. designlang, moving.', base: '#040605', colours: ['#d4f56b', '#1f8a5b', '#0c3b2d', '#effcc4'], scale: 1, flow: 1, seed: 5 }),
  shader({ id: 'peach-current', name: 'Peach current', shader: 'mesh', summary: 'Peach, coral and a cool aqua wandering over cream. Light enough for dark text.', base: '#fff1e6', colours: ['#ff9a6b', '#ffd2a8', '#ff6f61', '#8fd3cc'], scale: 1.1, flow: 1, seed: 9, grain: 0.1 }),
  shader({ id: 'silk-ribbons', name: 'Silk ribbons', shader: 'waves', summary: 'Three ribbons of apricot, cream and coral rippling across midnight blue.', base: '#0a1230', colours: ['#f6a57c', '#f9e3c8', '#e05a4f', '#1f3a8f'], scale: 1, flow: 1, seed: 2 }),
  shader({ id: 'polar-lights', name: 'Polar lights', shader: 'aurora', summary: 'Green and teal curtains of light rising over a black sky, with rays running through.', base: '#02060a', colours: ['#3cf2a0', '#1aa7c9', '#d4f56b', '#0b3d5c'], scale: 1, flow: 1, seed: 6 }),
  shader({ id: 'lava-lamp', name: 'Lava lamp', shader: 'orbs', summary: 'Soft orbs of red, orange and gold that merge and part again. Warm and playful.', base: '#160405', colours: ['#ff4d2e', '#ff9a3c', '#ffd27a', '#c2183a'], scale: 1, flow: 0.6, seed: 3, knobs: { scale: ['Size', 0.5, 1.8, 0.05], flow: ['Softness', 0.1, 1.5, 0.05] } }),
].map((g) => ({ ...g, group: 'WebGL' }));

/** What the WebGL runtime draws with, from the studio's values. */
export const shaderSettings = (g, v) => ({ colors: v.colours, base: v.base, scale: v.scale, flow: v.flow, seed: v.seed, grain: v.grain, speed: v.motion === 'off' ? 0 : SHADER_SPEEDS[v.motion] || 1 });
export { fragmentOf, fallbackOf };

// A tile of grey noise, drawn by the browser from an SVG filter.
export const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

const mix = (c, pct, to = 'transparent') => `color-mix(in oklch, ${c} ${pct}%, ${to})`;

// Four soft blobs in the corners: the classic CSS mesh.
const corners = (spots) => ({ c, s }) => spots.map(([x, y], i) => `radial-gradient(at ${x}% ${y}%, ${c[i]} 0px, transparent ${s})`);


// --- Fluid and streak gradients ------------------------------------------
// The painterly kind: soft fields of colour that look photographed rather than
// drawn. Each is one SVG, written into the CSS as a data address (still no
// image file): ellipses of colour pushed out of shape by turbulence and then
// blurred far, and for streaks, long bars blurred along their length only, so
// they read as light caught moving. Grain goes on top as the other gradients'.
// `blobs` and `streaks` are laid out on a 1000 by 1000 canvas that is cropped
// to the element ("slice"), like background-size: cover.

/** The SVG of a fluid gradient. Self-contained, so the React component carries
 * a copy of it (see componentOf). o: { blur, warp, seed, angle, width, height }. */
export function svgMarkup(spec, colours, base, o) {
  const shape = (s, op) => `<ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="${colours[s.c]}" opacity="${s.o ?? op}"${s.r == null ? '' : ` transform="rotate(${s.r} ${s.cx} ${s.cy})"`}/>`;
  const blobs = (spec.blobs || []).map((b) => shape(b, 1)).join('');
  const streaks = (spec.streaks || []).map((t) => shape(streakShape(t), 0.85)).join('');
  const size = o.width ? ` width="${o.width}" height="${o.height}"` : '';
  const along = Math.round(o.blur * 2.4);
  const across = Math.max(6, Math.round(o.blur * 0.32));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"${size} preserveAspectRatio="${o.align || 'xMidYMid'} slice">`
    + `<filter id="w" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.0028" numOctaves="3" seed="${o.seed}"/><feDisplacementMap in="SourceGraphic" scale="${o.warp}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="${o.blur}"/></filter>`
    + (streaks ? `<filter id="s" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.02" numOctaves="2" seed="${o.seed + 1}"/><feDisplacementMap in="SourceGraphic" scale="${Math.round(o.warp * 0.5)}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="${along} ${across}"/></filter>` : '')
    + `<rect x="-200" y="-200" width="1400" height="1400" fill="${base}"/>`
    + `<g filter="url(#w)">${blobs}</g>`
    + (streaks ? `<g transform="rotate(${o.angle} 500 500)"><g filter="url(#s)">${streaks}</g></g>` : '')
    + '</svg>';
}

/** The SVG as a CSS url(). */
export const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const fluid = (o) => ({ render: 'svg', motion: 'drift', period: 30, grain: 0.3, use: 'surface', ...o });
const FLUID = [
  fluid({ id: 'molten-dusk', name: 'Molten dusk', group: 'Fluid', summary: 'Burnt orange pouring into cobalt with a seam of green and a cream glow at the foot. Rich, warm and photographic.', base: '#0f1f4d', colours: ['#f2692e', '#1c3fa3', '#f6d3a6', '#2e7a4f'], blur: 70, warp: 260, seed: 7,
    blobs: [{ cx: 840, cy: 90, rx: 470, ry: 330, c: 0 }, { cx: 230, cy: 430, rx: 420, ry: 300, c: 1, r: -18 }, { cx: 720, cy: 640, rx: 360, ry: 200, c: 3, r: 12 }, { cx: 160, cy: 980, rx: 460, ry: 220, c: 2, o: 0.95 }, { cx: 930, cy: 980, rx: 320, ry: 220, c: 0, o: 0.9 }] }),
  fluid({ id: 'moss-glow', name: 'Moss glow', group: 'Fluid', summary: 'A dim olive light breathing out of near black. Quiet, expensive and very dark.', base: '#050704', colours: ['#55791f', '#1c2c0a', '#a3b85a'], blur: 90, warp: 220, seed: 3, grain: 0.26,
    blobs: [{ cx: 760, cy: 260, rx: 520, ry: 260, c: 0, o: 0.9, r: -20 }, { cx: 300, cy: 620, rx: 460, ry: 300, c: 1 }, { cx: 820, cy: 360, rx: 200, ry: 90, c: 2, o: 0.55, r: -20 }] }),
  fluid({ id: 'harbor-dusk', name: 'Harbor dusk', group: 'Fluid', summary: 'Cream sky, a navy band, a coral horizon and pale water. A whole evening in one background.', base: '#e9e3d7', colours: ['#13285c', '#f08a5d', '#9db8da', '#e9e3d7'], blur: 75, warp: 200, seed: 11,
    blobs: [{ cx: 500, cy: 70, rx: 760, ry: 200, c: 3 }, { cx: 420, cy: 360, rx: 720, ry: 150, c: 0, r: -4 }, { cx: 560, cy: 600, rx: 700, ry: 150, c: 1, r: 3 }, { cx: 500, cy: 900, rx: 760, ry: 200, c: 2 }] }),
  fluid({ id: 'red-horizon', name: 'Red horizon', group: 'Fluid', summary: 'Black, and the edge of a red planet rising at the bottom. Drama for a launch or a countdown.', base: '#020202', colours: ['#e3321f', '#6e1006', '#ff8a5c', '#1a0402'], blur: 36, warp: 50, seed: 5, grain: 0.26, align: 'xMidYMax',
    blobs: [{ cx: 500, cy: 1560, rx: 1150, ry: 860, c: 0 }, { cx: 500, cy: 1640, rx: 1120, ry: 860, c: 1 }, { cx: 500, cy: 1660, rx: 1060, ry: 840, c: 3, o: 0.85 }, { cx: 500, cy: 712, rx: 280, ry: 18, c: 2, o: 0.8 }] }),
  fluid({ id: 'blush-light', name: 'Blush light', group: 'Fluid', summary: 'White morning light warming into peach and coral. Soft enough to put any text on.', base: '#fbf4ef', colours: ['#f4bba1', '#ffffff', '#ea8a6f'], blur: 90, warp: 220, seed: 9, grain: 0.16,
    blobs: [{ cx: 260, cy: 160, rx: 480, ry: 240, c: 1 }, { cx: 620, cy: 640, rx: 620, ry: 300, c: 0, r: -12 }, { cx: 860, cy: 860, rx: 380, ry: 220, c: 2, o: 0.9 }, { cx: 120, cy: 760, rx: 260, ry: 160, c: 2, o: 0.45 }] }),
  fluid({ id: 'lime-fluid', name: 'Lime fluid', group: 'Fluid', summary: 'Electric lime folding into deep emerald and black. designlang in a background.', base: '#040605', colours: ['#d4f56b', '#1f8a5b', '#0c3b2d'], blur: 70, warp: 300, seed: 21,
    blobs: [{ cx: 260, cy: 200, rx: 360, ry: 240, c: 0, r: 25 }, { cx: 720, cy: 420, rx: 420, ry: 280, c: 1, r: -15 }, { cx: 380, cy: 820, rx: 520, ry: 260, c: 2 }, { cx: 880, cy: 900, rx: 240, ry: 160, c: 0, o: 0.6 }] }),
  fluid({ id: 'tide-pool', name: 'Tide pool', group: 'Fluid', summary: 'Aqua and sand swirling over deep teal, like light on a rock pool.', base: '#0a3a40', colours: ['#3fd2ca', '#f2d7a2', '#0d6e78', '#07222a'], blur: 75, warp: 320, seed: 14,
    blobs: [{ cx: 760, cy: 180, rx: 380, ry: 260, c: 0 }, { cx: 240, cy: 380, rx: 300, ry: 200, c: 1, o: 0.9, r: 30 }, { cx: 620, cy: 700, rx: 460, ry: 260, c: 2 }, { cx: 150, cy: 900, rx: 380, ry: 220, c: 3 }] }),
  fluid({ id: 'ember-fluid', name: 'Ember fluid', group: 'Fluid', summary: 'Molten orange and amber moving through dark red. A fire seen through frosted glass.', base: '#130403', colours: ['#ff5b1f', '#ffb347', '#7a0f0f'], blur: 70, warp: 280, seed: 17, grain: 0.24,
    blobs: [{ cx: 300, cy: 760, rx: 460, ry: 300, c: 0 }, { cx: 640, cy: 560, rx: 300, ry: 200, c: 1, o: 0.9, r: -25 }, { cx: 760, cy: 180, rx: 460, ry: 260, c: 2 }] }),

  fluid({ id: 'peach-drift', name: 'Peach drift', group: 'Light streaks', summary: 'Peach and burnt orange smeared across a cool grey blue, like a long exposure at sunset.', base: '#e8b18b', colours: ['#f08a52', '#9cc4c6', '#d24f27', '#38474f'], blur: 60, warp: 200, seed: 4, angle: -58,
    blobs: [{ cx: 700, cy: 120, rx: 420, ry: 260, c: 1 }, { cx: 300, cy: 520, rx: 420, ry: 300, c: 0 }, { cx: 820, cy: 860, rx: 320, ry: 220, c: 3, o: 0.8 }],
    streaks: [{ x: -300, y: 380, w: 1600, h: 70, c: 2, o: 0.8 }, { x: -200, y: 520, w: 1400, h: 40, c: 3, o: 0.55 }, { x: -300, y: 640, w: 1600, h: 90, c: 0, o: 0.7 }] }),
  fluid({ id: 'pearl-silk', name: 'Pearl silk', group: 'Light streaks', summary: 'Silver, steel and a touch of apricot drawn across in silky strokes. Quiet luxury.', base: '#c7ccd6', colours: ['#f1f3f7', '#8f99b0', '#e9b89e', '#555b6c'], blur: 60, warp: 160, seed: 8, angle: -38, grain: 0.18,
    blobs: [{ cx: 300, cy: 200, rx: 480, ry: 260, c: 0 }, { cx: 760, cy: 760, rx: 420, ry: 300, c: 1 }, { cx: 820, cy: 980, rx: 300, ry: 200, c: 3, o: 0.7 }],
    streaks: [{ x: -300, y: 300, w: 1600, h: 60, c: 0, o: 0.9 }, { x: -300, y: 470, w: 1600, h: 110, c: 2, o: 0.6 }, { x: -300, y: 650, w: 1600, h: 50, c: 0, o: 0.8 }, { x: -300, y: 760, w: 1600, h: 80, c: 3, o: 0.35 }] }),
  fluid({ id: 'solar-flare', name: 'Solar flare', group: 'Light streaks', summary: 'Vermilion burning down into cream, butter and a hint of lime, with light raking across.', base: '#f5a25d', colours: ['#ea4a1e', '#fde7c2', '#f7d36a', '#d6f09c'], blur: 60, warp: 180, seed: 12, angle: -50,
    blobs: [{ cx: 620, cy: 40, rx: 640, ry: 300, c: 0 }, { cx: 280, cy: 760, rx: 420, ry: 260, c: 2 }, { cx: 200, cy: 1000, rx: 380, ry: 200, c: 3 }],
    streaks: [{ x: -300, y: 330, w: 1600, h: 80, c: 1, o: 0.85 }, { x: -300, y: 480, w: 1600, h: 50, c: 1, o: 0.7 }, { x: -300, y: 610, w: 1600, h: 120, c: 2, o: 0.6 }, { x: -300, y: 230, w: 1600, h: 40, c: 0, o: 0.6 }] }),
  fluid({ id: 'cobalt-rush', name: 'Cobalt rush', group: 'Light streaks', summary: 'Deep cobalt with bright blue light rushing across it and a pale sky breaking in.', base: '#1b3fbd', colours: ['#0a2894', '#5c8bff', '#e1e9ff', '#081650'], blur: 55, warp: 180, seed: 6, angle: -32,
    blobs: [{ cx: 300, cy: 160, rx: 520, ry: 260, c: 1 }, { cx: 700, cy: 520, rx: 520, ry: 300, c: 0 }, { cx: 780, cy: 980, rx: 520, ry: 240, c: 2, o: 0.9 }, { cx: 120, cy: 700, rx: 300, ry: 240, c: 3 }],
    streaks: [{ x: -300, y: 340, w: 1600, h: 70, c: 2, o: 0.6 }, { x: -300, y: 470, w: 1600, h: 50, c: 3, o: 0.7 }, { x: -300, y: 580, w: 1600, h: 90, c: 1, o: 0.8 }, { x: -300, y: 720, w: 1600, h: 40, c: 2, o: 0.5 }] }),
  fluid({ id: 'ice-blade', name: 'Ice blade', group: 'Light streaks', summary: 'Clean white cut through with steel blue blades of light. Crisp, cold and clinical.', base: '#eaf1f8', colours: ['#2c6db6', '#ffffff', '#8db2dc'], blur: 50, warp: 140, seed: 10, angle: -62, grain: 0.16,
    blobs: [{ cx: 200, cy: 800, rx: 420, ry: 300, c: 2 }, { cx: 800, cy: 200, rx: 420, ry: 300, c: 1 }],
    streaks: [{ x: -300, y: 420, w: 1600, h: 80, c: 0, o: 0.85 }, { x: -300, y: 540, w: 1600, h: 40, c: 1, o: 0.9 }, { x: -300, y: 620, w: 1600, h: 60, c: 2, o: 0.8 }, { x: -300, y: 300, w: 1600, h: 30, c: 0, o: 0.5 }] }),
  fluid({ id: 'graphite-silk', name: 'Graphite silk', group: 'Light streaks', summary: 'Charcoal with a faint silver sheen drawn across it. A dark surface that still catches light.', base: '#121212', colours: ['#3b3b3d', '#77777c', '#050505'], blur: 60, warp: 120, seed: 2, angle: -20, grain: 0.2,
    blobs: [{ cx: 500, cy: 900, rx: 700, ry: 300, c: 2 }, { cx: 400, cy: 200, rx: 520, ry: 220, c: 0 }],
    streaks: [{ x: -300, y: 380, w: 1600, h: 70, c: 1, o: 0.45 }, { x: -300, y: 520, w: 1600, h: 40, c: 0, o: 0.6 }, { x: -300, y: 300, w: 1600, h: 30, c: 1, o: 0.3 }] }),
];

// Every recipe. `colours` are the stops a person can change (var(--g1) on),
// `base` the colour under the layers (var(--gb); null when the layers cover it).
// `layers` gets the stops and settings as CSS text and returns the layers, top
// first. `motion` is 'drift' (the layers pan), 'spin' (the angle turns) or
// 'pan' (text), with `period` its length in seconds at medium speed.
const RECIPES = [
  // Mesh
  { id: 'harbor-mesh', name: 'Harbor mesh', group: 'Mesh', summary: 'Teal, ocean blue and a warm sand corner on deep navy. A calm, expensive backdrop for a hero.', base: '#0a1324', colours: ['#1fb6a6', '#3b82f6', '#f4c38a', '#0e7490'], soft: { value: 52, min: 25, max: 85, unit: '%', label: 'Spread' }, grain: 0.08, motion: 'drift', period: 26, layers: corners([[12, 18], [88, 10], [80, 88], [16, 94]]) },
  { id: 'peach-mesh', name: 'Peach mesh', group: 'Mesh', summary: 'Peach, coral, butter and mint on cream. Light and friendly, for consumer products and pricing pages.', base: '#fff4ea', colours: ['#ffb59a', '#ff7a7a', '#ffe28a', '#a8f0d1'], soft: { value: 55, min: 25, max: 85, unit: '%', label: 'Spread' }, grain: 0.06, motion: 'drift', period: 30, layers: corners([[8, 12], [92, 20], [70, 92], [10, 86]]) },
  { id: 'lime-mesh', name: 'Lime mesh', group: 'Mesh', summary: 'Electric lime, emerald and cyan breaking out of near black. Loud, confident and very now.', base: '#07090a', colours: ['#d4f56b', '#2bd99f', '#1fb5d6'], soft: { value: 46, min: 25, max: 85, unit: '%', label: 'Spread' }, grain: 0.1, motion: 'drift', period: 22, layers: corners([[18, 22], [86, 30], [52, 100]]) },
  { id: 'lagoon-mesh', name: 'Lagoon mesh', group: 'Mesh', summary: 'Aqua, sky and seafoam over deep teal, like light through shallow water.', base: '#022c33', colours: ['#5eead4', '#0ea5e9', '#99f6e4', '#134e4a'], soft: { value: 50, min: 25, max: 85, unit: '%', label: 'Spread' }, grain: 0.08, motion: 'drift', period: 28, layers: corners([[20, 10], [90, 40], [60, 90], [4, 70]]) },
  { id: 'ember-mesh', name: 'Ember mesh', group: 'Mesh', summary: 'Ember orange, crimson and amber glowing out of black. Heat for launches and dark landing pages.', base: '#0c0605', colours: ['#ff6a2b', '#e11d48', '#fbbf24'], soft: { value: 48, min: 25, max: 85, unit: '%', label: 'Spread' }, grain: 0.12, motion: 'drift', period: 24, layers: corners([[0, 100], [100, 80], [40, 70]]) },
  { id: 'paper-mesh', name: 'Paper mesh', group: 'Mesh', summary: 'The faintest sky, blush, lime and apricot on white. Barely there, so text sits on it easily.', base: '#fbfbf8', colours: ['#cfe8ff', '#ffd6e0', '#e7f7b8', '#ffe9c7'], soft: { value: 60, min: 25, max: 85, unit: '%', label: 'Spread' }, grain: 0.05, motion: 'drift', period: 34, layers: corners([[0, 0], [100, 0], [100, 100], [0, 100]]) },

  // Aurora and glow
  { id: 'aurora-veil', name: 'Aurora veil', group: 'Aurora and glow', summary: 'Curtains of teal, lime and cyan hanging from the top edge and fading into the dark.', base: '#04070b', colours: ['#2dd4bf', '#a3e635', '#22d3ee'], soft: { value: 70, min: 40, max: 100, unit: '%', label: 'Reach' }, grain: 0.1, motion: 'drift', period: 20,
    layers: ({ c, b, s }) => [`linear-gradient(to bottom, transparent 35%, ${b} 96%)`, `radial-gradient(ellipse 26% 85% at 18% 0%, ${mix(c[0], 80)}, transparent ${s})`, `radial-gradient(ellipse 20% 75% at 46% 0%, ${mix(c[1], 70)}, transparent ${s})`, `radial-gradient(ellipse 30% 90% at 78% 0%, ${mix(c[2], 75)}, transparent ${s})`] },
  { id: 'horizon-glow', name: 'Horizon glow', group: 'Aurora and glow', summary: 'A sunrise on the bottom edge: a bright core, amber spreading into coral, then night.', base: '#050506', colours: ['#ffb35c', '#ff5f6d', '#fff1d6'], soft: { value: 72, min: 40, max: 100, unit: '%', label: 'Reach' }, grain: 0.08,
    layers: ({ c, s, ip }) => [`radial-gradient(ellipse 55% 20% at 50% 100%, ${c[2]}, transparent 70%)`, `radial-gradient(ellipse 95% 60% at 50% 100%${ip}, ${c[0]}, ${mix(c[1], 70)} 35%, transparent ${s})`] },
  { id: 'spotlight-top', name: 'Top spotlight', group: 'Aurora and glow', summary: 'A cool cone of light from above the page, for a product shot or a headline to stand in.', base: '#08090b', colours: ['#e8fbff', '#5cc8ff'], soft: { value: 70, min: 40, max: 100, unit: '%', label: 'Reach' }, grain: 0.06,
    layers: ({ c, s }) => [`radial-gradient(ellipse 32% 60% at 50% -6%, ${mix(c[0], 60)}, transparent 70%)`, `radial-gradient(ellipse 70% 85% at 50% -12%, ${mix(c[1], 32)}, transparent ${s})`] },
  { id: 'eclipse-ring', name: 'Eclipse ring', group: 'Aurora and glow', summary: 'A dark disc with a burning corona. A striking stage for one number, one logo or one word.', base: '#030405', colours: ['#ffd27a', '#ff7b54'], soft: { value: 46, min: 30, max: 80, unit: '%', label: 'Corona' }, grain: 0.1,
    layers: ({ c, b, s }) => [`radial-gradient(circle at 50% 55%, ${b} 0 21%, ${c[0]} 22.5%, ${mix(c[1], 60)} 25%, transparent ${s})`] },
  { id: 'sunrise-bloom', name: 'Sunrise bloom', group: 'Aurora and glow', summary: 'Apricot and rose blooming from one corner, with a small answer of light across the page.', base: '#1a0f14', colours: ['#ff9f68', '#ff5e8a', '#ffd29d'], soft: { value: 70, min: 40, max: 100, unit: '%', label: 'Reach' }, grain: 0.1, motion: 'drift', period: 26,
    layers: ({ c, s, ip }) => [`radial-gradient(circle at 92% 8%, ${mix(c[2], 45)}, transparent 30%)`, `radial-gradient(ellipse 90% 90% at 0% 100%${ip}, ${c[0]}, ${mix(c[1], 75)} 32%, transparent ${s})`] },
  { id: 'northern-drift', name: 'Northern drift', group: 'Aurora and glow', summary: 'Diagonal bands of green, cyan and lime sliding slowly across the sky.', base: '#02060a', colours: ['#34d399', '#06b6d4', '#bef264'], angle: 115, grain: 0.1, motion: 'drift', period: 18,
    layers: ({ c, a }) => [`linear-gradient(${a}, transparent 18%, ${mix(c[0], 55)} 32%, transparent 46%)`, `linear-gradient(${a}, transparent 40%, ${mix(c[1], 50)} 54%, transparent 66%)`, `linear-gradient(${a}, transparent 62%, ${mix(c[2], 40)} 74%, transparent 86%)`] },

  // Linear
  { id: 'eased-dusk', name: 'Eased dusk', group: 'Linear', summary: 'Night blue into coral into gold, with eased stops so there is no hard band anywhere.', base: null, colours: ['#0b1d3a', '#e8616d', '#f9c86b'], angle: 180, grain: 0.05,
    layers: ({ c, a, ip }) => [`linear-gradient(${a}${ip}, ${c[0]} 0%, ${mix(c[0], 82, c[1])} 18%, ${mix(c[0], 50, c[1])} 33%, ${c[1]} 52%, ${mix(c[1], 50, c[2])} 74%, ${c[2]} 100%)`] },
  { id: 'sorbet', name: 'Sorbet', group: 'Linear', summary: 'Mango into pink, mixed in OKLCH so the middle stays juicy instead of grey.', base: null, colours: ['#ffb347', '#ff6f91'], angle: 135,
    layers: ({ c, a, ip }) => [`linear-gradient(${a}${ip}, ${c[0]}, ${c[1]})`] },
  { id: 'sea-glass', name: 'Sea glass', group: 'Linear', summary: 'Mint, sky and a pale lime, cool and clean. Good behind dark text and product screenshots.', base: null, colours: ['#b8f2e6', '#7ec8f2', '#e9f9c9'], angle: 160,
    layers: ({ c, a, ip }) => [`linear-gradient(${a}${ip}, ${c[0]}, ${c[1]} 55%, ${c[2]})`] },
  { id: 'graphite', name: 'Graphite', group: 'Linear', summary: 'Brushed dark steel with one soft sheen across it. Quiet luxury for cards and app chrome.', base: null, colours: ['#2a2d33', '#16181c', '#3a3e46'], angle: 180, grain: 0.06,
    layers: ({ c, a, ip }) => [`linear-gradient(105deg, transparent 38%, ${mix('#ffffff', 7)} 50%, transparent 62%)`, `linear-gradient(${a}${ip}, ${c[0]}, ${c[1]} 55%, ${c[2]})`] },
  { id: 'citrus', name: 'Citrus', group: 'Linear', summary: 'Lime, lemon and fresh green. Bright and optimistic for calls to action and banners.', base: null, colours: ['#d4f56b', '#ffe45c', '#7ee8a1'], angle: 120,
    layers: ({ c, a, ip }) => [`linear-gradient(${a}${ip}, ${c[0]}, ${c[1]} 50%, ${c[2]})`] },
  { id: 'deep-ocean', name: 'Deep ocean', group: 'Linear', summary: 'Teal at the surface sinking into navy and then black. A dark section that still has depth.', base: null, colours: ['#0d9488', '#0b3b5c', '#05101f'], angle: 180, grain: 0.06,
    layers: ({ c, a, ip }) => [`linear-gradient(${a}${ip}, ${c[0]}, ${c[1]} 45%, ${c[2]})`] },

  // Conic and beams
  { id: 'holo-foil', name: 'Holo foil', group: 'Conic and beams', summary: 'A pastel holographic foil that turns slowly, with a highlight like light on a card.', base: null, colours: ['#9be7ff', '#c6ffb0', '#ffe9a3', '#ffb8c9'], angle: 0, motion: 'spin', period: 16, grain: 0.06,
    layers: ({ c, a, ip }) => [`radial-gradient(circle at 28% 22%, ${mix('#ffffff', 55)}, transparent 42%)`, `conic-gradient(from ${a} at 50% 50%${ip}, ${c[0]}, ${c[1]}, ${c[2]}, ${c[3]}, ${c[0]})`] },
  { id: 'beam-sweep', name: 'Radar sweep', group: 'Conic and beams', summary: 'One bright beam sweeping round over faint rings. For live data, monitoring and search.', base: '#040608', colours: ['#7cf5c4'], angle: 0, motion: 'spin', period: 6,
    layers: ({ c, a }) => [`conic-gradient(from ${a} at 50% 50%, transparent 0deg 290deg, ${mix(c[0], 12)} 320deg, ${c[0]} 359deg, transparent 360deg)`, `repeating-radial-gradient(circle at 50% 50%, transparent 0 47px, ${mix(c[0], 18)} 48px 49px)`] },
  { id: 'chrome', name: 'Liquid chrome', group: 'Conic and beams', summary: 'Polished metal: bands of white, steel and near black folded round a point.', base: null, colours: ['#f2f4f7', '#8a929e', '#2b2f36', '#c9ced6'], angle: 20, motion: 'spin', period: 22, grain: 0.05,
    layers: ({ c, a }) => [`linear-gradient(160deg, ${mix('#ffffff', 22)}, transparent 40%)`, `conic-gradient(from ${a} at 50% 42%, ${c[0]}, ${c[1]} 12%, ${c[2]} 24%, ${c[3]} 38%, ${c[1]} 52%, ${c[0]} 64%, ${c[2]} 80%, ${c[3]} 92%, ${c[0]})`] },
  { id: 'sun-rays', name: 'Sun rays', group: 'Conic and beams', summary: 'Soft rays fanning down from a warm glow above the page. Turns, very slowly, if you let it.', base: '#fff3d6', colours: ['#ffc861', '#ff9f43'], angle: 0, motion: 'spin', period: 90,
    layers: ({ c, a }) => [`radial-gradient(ellipse 80% 60% at 50% 0%, ${mix(c[1], 55)}, transparent 70%)`, `repeating-conic-gradient(from ${a} at 50% -20%, ${mix(c[0], 45)} 0deg 5deg, transparent 5deg 11deg)`] },
  { id: 'vinyl', name: 'Vinyl', group: 'Conic and beams', summary: 'Record grooves with a lime label and two glints of light turning on the surface.', base: '#0a0a0b', colours: ['#d4f56b', '#1b1c1f'], angle: 0, motion: 'spin', period: 8,
    layers: ({ c, a }) => [`radial-gradient(circle at 50% 50%, ${c[0]} 0 9%, ${c[1]} 9.4% 10%, transparent 10.4%)`, `conic-gradient(from ${a} at 50% 50%, transparent 0deg, ${mix('#ffffff', 14)} 40deg, transparent 80deg 180deg, ${mix('#ffffff', 14)} 220deg, transparent 260deg)`, `repeating-radial-gradient(circle at 50% 50%, ${c[1]} 0 2px, ${mix(c[1], 55, '#000000')} 2px 3px)`] },

  // Grain and texture
  { id: 'film-sunset', name: 'Film sunset', group: 'Grain and texture', summary: 'Orange, rose and pale gold under heavy film grain. Warm, analogue and a little nostalgic.', base: '#1d0e0a', colours: ['#ff8a3d', '#ff3d6e', '#ffd58a'], soft: { value: 58, min: 25, max: 85, unit: '%', label: 'Spread' }, grain: 0.32, motion: 'drift', period: 30, layers: corners([[20, 100], [90, 70], [60, 0]]) },
  { id: 'risograph', name: 'Risograph', group: 'Grain and texture', summary: 'Overlapping circles of coral, teal and yellow, multiplied like riso ink on paper.', base: '#f4efe4', colours: ['#ff5a5f', '#1fa2a6', '#ffd23f'], grain: 0.28, blend: 'multiply',
    layers: ({ c }) => [`radial-gradient(circle at 36% 44%, ${mix(c[0], 85)} 0 27%, transparent 27.4%)`, `radial-gradient(circle at 62% 56%, ${mix(c[1], 80)} 0 25%, transparent 25.4%)`, `radial-gradient(circle at 50% 30%, ${mix(c[2], 85)} 0 16%, transparent 16.4%)`] },
  { id: 'dot-fade', name: 'Dot field', group: 'Grain and texture', summary: 'A fine grid of lime dots that fades out towards the edges. Technical, tidy and quiet.', base: '#070809', colours: ['#d4f56b'], soft: { value: 85, min: 50, max: 120, unit: '%', label: 'Fade' }, sizes: ['auto', '22px 22px'],
    layers: ({ c, b, s }) => [`radial-gradient(ellipse 70% 60% at 50% 42%, transparent 0%, ${b} ${s})`, `radial-gradient(circle, ${mix(c[0], 45)} 1px, transparent 1.6px)`] },
  { id: 'grid-glow', name: 'Grid glow', group: 'Grain and texture', summary: 'A blueprint grid lit from above by a soft teal and lime glow. A developer tool favourite.', base: '#050607', colours: ['#2dd4bf', '#d4f56b'], soft: { value: 80, min: 50, max: 120, unit: '%', label: 'Fade' }, sizes: ['auto', '48px 48px', '48px 48px', 'auto'],
    layers: ({ c, b, s }) => [`radial-gradient(ellipse 80% 70% at 50% 28%, transparent 25%, ${b} ${s})`, `linear-gradient(to right, ${mix(c[0], 18)} 1px, transparent 1px)`, `linear-gradient(to bottom, ${mix(c[0], 18)} 1px, transparent 1px)`, `radial-gradient(ellipse 50% 40% at 50% 18%, ${mix(c[1], 30)}, transparent 70%)`] },

  // Text and borders
  { id: 'headline-fill', name: 'Headline fill', group: 'Text and borders', use: 'text', summary: 'Lime, teal and sky running through a headline, sliding slowly so it catches the eye once.', base: null, colours: ['#d4f56b', '#5eead4', '#38bdf8'], angle: 90, motion: 'pan', period: 8,
    layers: ({ c, a, ip }) => [`linear-gradient(${a}${ip}, ${c[0]}, ${c[1]}, ${c[2]}, ${c[0]})`] },
  { id: 'spin-border', name: 'Spinning border', group: 'Text and borders', use: 'border', summary: 'A lime and teal light running round the edge of a card. For the plan you recommend.', base: '#0b0c0e', colours: ['#d4f56b', '#2dd4bf', '#1d2026'], angle: 0, motion: 'spin', period: 4, soft: { value: 2, min: 1, max: 6, unit: 'px', label: 'Edge' },
    layers: ({ c, a }) => [`conic-gradient(from ${a}, ${c[2]} 0deg 200deg, ${c[1]} 280deg, ${c[0]} 340deg, ${c[2]} 360deg)`] },
  { id: 'sheen-border', name: 'Sheen border', group: 'Text and borders', use: 'border', summary: 'A hairline edge that catches the light at the top and fades along the sides. Glass without the blur.', base: '#0b0c0e', colours: ['#ffffff', '#3a3f47'], angle: 170, soft: { value: 1, min: 1, max: 4, unit: 'px', label: 'Edge' },
    layers: ({ c, a }) => [`linear-gradient(${a}, ${mix(c[0], 75)}, ${c[1]} 35%, ${c[1]} 70%, ${mix(c[0], 30)})`] },
];

// The fluid ones first: they are the showpieces.
RECIPES.unshift(...WEBGL, ...FLUID);

const words = (id) => id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');

export const GRADIENTS = RECIPES.map((g) => ({
  ...g,
  slug: `gradients/${g.id}`,
  registryName: `gradient-${g.id}`,
  kind: 'gradient',
  use: g.use || 'surface',
  component: `${words(g.id)}Gradient`,
  file: `registry/gradients/${g.id}.tsx`,
}));
export const GRADIENT_GROUPS = GRADIENT_GROUP_NAMES.map((group) => ({ group, items: GRADIENTS.filter((g) => g.group === group) }));
export const GRADIENT_ITEMS = GRADIENT_GROUPS.flatMap((g) => g.items);
export const GRADIENT_COUNT = GRADIENT_ITEMS.length;
export const GRADIENT_FEATURED = 'molten-dusk';
export const getGradient = (id) => GRADIENT_ITEMS.find((g) => g.id === id) || null;

/** The values a recipe starts with: what the studio's controls hold. */
export function gradientDefaults(g) {
  return {
    colours: [...g.colours],
    base: g.base,
    angle: g.angle ?? null,
    soft: g.soft ? g.soft.value : null,
    grain: g.grain || 0,
    motion: g.motion ? 'medium' : 'off',
    space: 'oklch',
    ...(g.render === 'svg' ? { blur: g.blur, warp: g.warp, seed: g.seed } : {}),
    ...(g.render === 'webgl' ? { scale: g.scale, flow: g.flow, seed: g.seed } : {}),
  };
}

/** A fluid gradient's SVG at the given values, sized for export when w and h are given. */
export function svgOf(g, v, w, h) {
  return svgMarkup(g, v.colours, v.base, { blur: v.blur, warp: v.warp, seed: v.seed, angle: v.angle ?? 0, align: g.align, width: w, height: h });
}

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

// The parts of a gradient as CSS, before they are written out as plain CSS,
// a Tailwind utility or a component: the custom properties, the declarations,
// the grain layer's declarations and what goes at the top level.
function parts(g, v, name, image) {
  const c = g.colours.map((_, i) => `var(--g${i + 1})`);
  const b = 'var(--gb)';
  const ip = v.space && v.space !== 'srgb' ? ` in ${v.space}` : '';
  const moving = g.motion && v.motion && v.motion !== 'off';
  const spin = moving && g.motion === 'spin';
  const a = g.angle == null ? null : spin ? `calc(var(--g-angle) + ${v.angle}deg)` : `${v.angle}deg`;
  const s = g.soft ? `${v.soft}${g.soft.unit}` : null;
  const svg = g.render === 'svg';
  const layers = svg ? [image || svgUrl(svgOf(g, v))] : g.layers({ c, b, a, s, ip });
  const dur = moving ? round(g.period * (GRADIENT_SPEEDS[v.motion] || 1), 1) : 0;

  // A fluid gradient's colours are inside its SVG, so it has no colour properties.
  const vars = svg ? [] : [...v.colours.map((x, i) => [`--g${i + 1}`, x])];
  if (g.base && !svg) vars.push(['--gb', v.base]);
  if (g.use === 'surface' && v.grain > 0) vars.push(['--g-grain', String(round(v.grain))]);
  if (g.use === 'border') vars.push(['--g-edge', s]);

  const decls = [];
  const top = [];
  let after = null;
  const list = (xs) => `\n    ${xs.join(',\n    ')}`;
  if (g.use === 'text') {
    decls.push(['background-image', list(layers)]);
    if (moving) decls.push(['background-size', '200% 100%']);
    decls.push(['-webkit-background-clip', 'text'], ['background-clip', 'text'], ['color', 'transparent']);
  } else if (g.use === 'border') {
    decls.push(['border', 'var(--g-edge) solid transparent']);
    decls.push(['background', list([`linear-gradient(${b}, ${b}) padding-box`, ...layers.map((l) => `${l} border-box`)])]);
  } else {
    decls.push(['position', 'relative'], ['isolation', 'isolate']);
    decls.push(['background-color', svg ? v.base : g.base ? b : c[0]]);
    decls.push(['background-image', svg ? layers[0] : list(layers)]);
    if (svg) decls.push(['background-position', 'center']);
    if (g.sizes) decls.push(['background-size', g.sizes.join(', ')]);
    else if (svg && !(moving && g.motion === 'drift')) decls.push(['background-size', '100% 100%']);
    else if (moving && g.motion === 'drift') decls.push(['background-size', layers.map(() => '125% 125%').join(', ')]);
    if (g.blend) decls.push(['background-blend-mode', g.blend]);
    if (v.grain > 0) {
      after = [['content', '""'], ['position', 'absolute'], ['inset', '0'], ['z-index', '-1'], ['border-radius', 'inherit'], ['pointer-events', 'none'], ['background-image', NOISE], ['background-size', '180px'], ['opacity', 'var(--g-grain)'], ['mix-blend-mode', 'overlay']];
    }
  }
  if (moving) {
    if (spin) {
      top.push(`@property --g-angle {\n  syntax: "<angle>";\n  inherits: false;\n  initial-value: 0deg;\n}`);
      top.push(`@keyframes ${name}-spin {\n  to { --g-angle: 360deg; }\n}`);
      decls.push(['animation', `${name}-spin ${dur}s linear infinite`]);
    } else if (g.motion === 'pan') {
      top.push(`@keyframes ${name}-pan {\n  from { background-position: 0% 50%; }\n  to { background-position: 100% 50%; }\n}`);
      decls.push(['animation', `${name}-pan ${dur}s ease-in-out infinite alternate`]);
    } else {
      const P = ['0% 0%', '100% 0%', '100% 100%', '0% 100%', '50% 0%', '100% 50%'];
      const from = layers.map((_, i) => P[i % P.length]).join(', ');
      const to = layers.map((_, i) => P[(i + 2) % P.length]).join(', ');
      top.push(`@keyframes ${name}-drift {\n  from { background-position: ${from}; }\n  to { background-position: ${to}; }\n}`);
      decls.push(['animation', `${name}-drift ${dur}s ease-in-out infinite alternate`]);
    }
  }
  // Standing still, a drifting gradient goes back to its own size.
  const still = moving && g.motion === 'drift' && !g.sizes ? `animation: none; background-size: ${svg ? '100% 100%' : 'auto'};` : 'animation: none;';
  return { vars, decls, after, top, moving, still };
}

const block = (pairs, pad = '  ') => pairs.map(([k, val]) => `${pad}${k}:${String(val).startsWith('\n') ? '' : ' '}${val};`).join('\n');

/** The gradient as plain CSS, on the class `name`. */
export function cssOf(g, v, name = g.id, image) {
  if (g.render === 'webgl') return `/* ${g.name} is a WebGL shader: copy the React component. This is its CSS stand-in. */\n.${name} {\n  position: relative;\n  isolation: isolate;\n  background: ${fallbackOf(v.colours, v.base)};\n}`;
  const { vars, decls, after, top, moving, still } = parts(g, v, name, image);
  const out = [`.${name} {\n${block([...vars, ...decls])}\n}`];
  if (after) out.push(`.${name}::after {\n${block(after)}\n}`);
  out.push(...top);
  if (moving) out.push(`@media (prefers-reduced-motion: reduce) {\n  .${name} { ${still} }\n}`);
  return out.join('\n\n');
}

/** The gradient as a Tailwind CSS 4 utility, gradient-<id>. */
export function tailwindOf(g, v) {
  if (g.render === 'webgl') return `/* ${g.name} is a WebGL shader: install the React component. This is its CSS stand-in. */\n@utility gradient-${g.id} {\n  position: relative;\n  isolation: isolate;\n  background: ${fallbackOf(v.colours, v.base)};\n}`;
  const name = `gradient-${g.id}`;
  const { vars, decls, after, top, moving, still } = parts(g, v, name);
  const inner = [block([...vars, ...decls])];
  if (after) inner.push(`  &::after {\n${block(after, '    ')}\n  }`);
  if (moving) inner.push(`  @media (prefers-reduced-motion: reduce) {\n    ${still.split('; ').join(';\n    ')}\n  }`);
  return [`/* In your global CSS, after @import "tailwindcss". Then: class="${name}" */`, `@utility ${name} {\n${inner.join('\n')}\n}`, ...top].join('\n\n');
}

// A fluid gradient's component draws its SVG from props, with this function:
// the same drawing as svgMarkup, in TypeScript. The tests check the two agree.
const PAINT_TS = `type Shape = { cx: number; cy: number; rx: number; ry: number; r?: number; c: number; o?: number }

function paint(colors: string[], base: string, blur: number, warp: number, seed: number, angle: number): string {
  const shape = (s: Shape, o: number) => \`<ellipse cx="\${s.cx}" cy="\${s.cy}" rx="\${s.rx}" ry="\${s.ry}" fill="\${colors[s.c]}" opacity="\${s.o ?? o}"\${s.r == null ? "" : \` transform="rotate(\${s.r} \${s.cx} \${s.cy})"\`}/>\`
  const blobs = BLOBS.map((s) => shape(s, 1)).join("")
  const streaks = STREAKS.map((s) => shape(s, 0.85)).join("")
  const along = Math.round(blur * 2.4)
  const across = Math.max(6, Math.round(blur * 0.32))
  return \`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="\${ALIGN} slice">\`
    + \`<filter id="w" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.0028" numOctaves="3" seed="\${seed}"/><feDisplacementMap in="SourceGraphic" scale="\${warp}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="\${blur}"/></filter>\`
    + (streaks ? \`<filter id="s" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.02" numOctaves="2" seed="\${seed + 1}"/><feDisplacementMap in="SourceGraphic" scale="\${Math.round(warp * 0.5)}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="\${along} \${across}"/></filter>\` : "")
    + \`<rect x="-200" y="-200" width="1400" height="1400" fill="\${base}"/>\`
    + \`<g filter="url(#w)">\${blobs}</g>\`
    + (streaks ? \`<g transform="rotate(\${angle} 500 500)"><g filter="url(#s)">\${streaks}</g></g>\` : "")
    + "</svg>"
}`;

// A streak as the ellipse it is drawn as.
const streakShape = (t) => ({ cx: t.x + t.w / 2, cy: t.y + t.h / 2, rx: t.w / 2, ry: t.h / 2, c: t.c, ...(t.o == null ? {} : { o: t.o }) });

function fluidComponentOf(g, v) {
  const cls = `dl-gradient-${g.id}`;
  const css = cssOf(g, v, cls, 'var(--g-image)').replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  const hasAngle = g.angle != null;
  const grain = v.grain > 0;
  const shapes = (xs) => (xs.length ? `[\n${xs.map((x) => `  ${JSON.stringify(x).replace(/,"/g, ', "').replace(/"(\w+)":/g, '$1: ').replace(/^\{/, '{ ').replace(/\}$/, ' }')}`).join(',\n')},\n]` : '[]');
  const props = [
    `  /** The colours of the shapes, in order (${v.colours.length}). Hex or any CSS colour. */\n  colors?: string[]`,
    '  /** The colour under the shapes. */\n  base?: string',
    '  /** How soft the edges are: the blur, about 16 to 140. */\n  softness?: number',
    '  /** How far the shapes are pushed into swirls, 0 to about 420. */\n  flow?: number',
    '  /** Pick another shape for the swirls: any whole number from 1 to 999. */\n  variation?: number',
    ...(hasAngle ? ['  /** The angle of the light streaks, in degrees. */\n  angle?: number'] : []),
    ...(grain ? ['  /** How much film grain, 0 to 1. */\n  grain?: number'] : []),
    '  /** Let it drift. It always stays still for people who ask for less motion. */\n  animate?: boolean',
  ];
  const args = [`colors = ${JSON.stringify(v.colours)}`, `base = ${JSON.stringify(v.base)}`, `softness = ${v.blur}`, `flow = ${v.warp}`, `variation = ${v.seed}`, ...(hasAngle ? [`angle = ${v.angle}`] : []), ...(grain ? [`grain = ${round(v.grain)}`] : []), `animate = ${v.motion !== 'off'}`];
  const deps = ['colors.join()', 'base', 'softness', 'flow', 'variation', ...(hasAngle ? ['angle'] : [])];
  const varsLine = ['"--g-image": image', ...(grain ? ['"--g-grain": grain'] : []), '...(animate ? {} : { animation: "none", backgroundSize: "100% 100%" })'];
  return `import * as React from "react"
import { cn } from "@/lib/utils"

// designlang gradient: ${g.name}. ${g.summary}
// It is a background: put content inside it, or use it as a section. The
// picture is an SVG drawn from the props (blurred, swirled shapes), so no
// image file and no package; change the colours, softness, flow or variation.
// From https://designlang.app/library/gradients/${g.id} (MIT).

const ALIGN = "${g.align || 'xMidYMid'}"
const BLOBS: Shape[] = ${shapes(g.blobs || [])}
const STREAKS: Shape[] = ${shapes((g.streaks || []).map(streakShape))}

${PAINT_TS}

const CSS = \`
${css}
\`

export type ${g.component}Props = React.HTMLAttributes<HTMLDivElement> & {
${props.join('\n')}
}

export function ${g.component}({ ${args.join(', ')}, className, style, children, ...props }: ${g.component}Props) {
  const image = React.useMemo(() => \`url("data:image/svg+xml,\${encodeURIComponent(paint(colors, base, softness, flow, variation, ${hasAngle ? 'angle' : '0'}))}")\`, [${deps.join(', ')}])
  const vars = { ${varsLine.join(', ')} } as React.CSSProperties
  return (
    <>
      <style href="${cls}" precedence="default">{CSS}</style>
      <div className={cn("${cls}", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
`;
}

function shaderComponentOf(g, v) {
  const [scaleLabel] = g.knobs.scale;
  const [flowLabel] = g.knobs.flow;
  const speed = v.motion === 'off' ? 'medium' : v.motion;
  return `"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

// designlang gradient: ${g.name}. ${g.summary}
// A background drawn live by a WebGL shader: put content inside it, or use it
// as a section. No package. It stops when it is off screen, draws one still
// frame for people who ask for less motion, and shows a CSS gradient where
// there is no WebGL.
// From https://designlang.app/library/gradients/${g.id} (MIT).

const FRAGMENT = \`${fragmentOf(g.shader)}\`

${RUNTIME_TS}

const SPEEDS = { slow: ${SHADER_SPEEDS.slow}, medium: 1, fast: ${SHADER_SPEEDS.fast} }

export type ${g.component}Props = React.HTMLAttributes<HTMLDivElement> & {
  /** The four colours, in order. Hex, like "#ff6a2b". */
  colors?: string[]
  /** The colour under them, also hex. */
  base?: string
  /** ${scaleLabel}: about ${g.knobs.scale[1]} to ${g.knobs.scale[2]}. */
  scale?: number
  /** ${flowLabel}: about ${g.knobs.flow[1]} to ${g.knobs.flow[2]}. */
  flow?: number
  /** Another variation of the same look: any whole number from 1 to 999. */
  variation?: number
  /** How much film grain, 0 to about 0.6. */
  grain?: number
  /** How fast it moves. */
  speed?: keyof typeof SPEEDS
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function ${g.component}({ colors = ${JSON.stringify(v.colours)}, base = ${JSON.stringify(v.base)}, scale = ${v.scale}, flow = ${v.flow}, variation = ${v.seed}, grain = ${round(v.grain)}, speed = ${JSON.stringify(speed)}, animate = ${v.motion !== 'off'}, className, style, children, ...props }: ${g.component}Props) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const shader = React.useRef<ReturnType<typeof mountShader>>(null)
  const settings: ShaderSettings = { colors, base, scale, flow, seed: variation, grain, speed: animate ? SPEEDS[speed] : 0 }
  const latest = React.useRef(settings)
  latest.current = settings
  const key = JSON.stringify(settings)
  React.useEffect(() => {
    if (!canvas.current) return
    shader.current = mountShader(canvas.current, FRAGMENT, latest.current)
    return () => {
      shader.current?.destroy()
      shader.current = null
    }
  }, [])
  React.useEffect(() => {
    shader.current?.update(latest.current)
  }, [key])
  const fallback = [
    \`radial-gradient(at 20% 25%, \${colors[0]} 0px, transparent 55%)\`,
    \`radial-gradient(at 80% 20%, \${colors[1]} 0px, transparent 55%)\`,
    \`radial-gradient(at 70% 85%, \${colors[2]} 0px, transparent 55%)\`,
    \`radial-gradient(at 15% 90%, \${colors[3] || colors[0]} 0px, transparent 55%)\`,
    base,
  ].join(", ")
  return (
    <div className={cn("relative isolate overflow-hidden", className)} style={{ background: fallback, ...style }} {...props}>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 block h-full w-full" />
      {children}
    </div>
  )
}
`;
}

/** The gradient as a React component file: what the registry installs. */
export function componentOf(g, v = gradientDefaults(g)) {
  if (g.render === 'webgl') return shaderComponentOf(g, v);
  if (g.render === 'svg') return fluidComponentOf(g, v);
  const cls = `dl-gradient-${g.id}`;
  const css = cssOf(g, v, cls).replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  const tag = g.use === 'text' ? 'span' : 'div';
  const el = g.use === 'text' ? 'HTMLSpanElement' : 'HTMLDivElement';
  const props = [
    `  /** The colour stops, in order (${v.colours.length}). Any CSS colour. */\n  colors?: string[]`,
    ...(g.base ? ['  /** The colour under the layers. */\n  base?: string'] : []),
    ...(g.use === 'surface' && v.grain > 0 ? ['  /** How much film grain, 0 to 1. */\n  grain?: number'] : []),
    ...(g.motion ? ['  /** Let it move. It always stays still for people who ask for less motion. */\n  animate?: boolean'] : []),
  ];
  const args = [`colors = ${JSON.stringify(v.colours)}`, ...(g.base ? [`base = ${JSON.stringify(v.base)}`] : []), ...(g.use === 'surface' && v.grain > 0 ? [`grain = ${round(v.grain)}`] : []), ...(g.motion ? [`animate = ${v.motion !== 'off'}`] : [])];
  const varsLine = [`...Object.fromEntries(colors.map((c, i) => [\`--g\${i + 1}\`, c]))`, ...(g.base ? ['"--gb": base'] : []), ...(g.use === 'surface' && v.grain > 0 ? ['"--g-grain": grain'] : []), ...(g.motion ? [`...(animate ? {} : { animation: "none"${g.motion === 'drift' && !g.sizes ? ', backgroundSize: "auto"' : ''} })`] : [])];
  const what = { surface: 'a background: put content inside it, or use it as a section', text: 'a fill for text: wrap a headline in it', border: 'a card with a gradient edge: put its content inside it' }[g.use];
  return `// designlang gradient: ${g.name}. ${g.summary}
// It is ${what}. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/${g.id} (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = \`
${css}
\`

export type ${g.component}Props = React.HTMLAttributes<${el}> & {
${props.join('\n')}
}

export function ${g.component}({ ${args.join(', ')}, className, style, children, ...props }: ${g.component}Props) {
  const vars = { ${varsLine.join(', ')} } as React.CSSProperties
  return (
    <>
      <style href="${cls}" precedence="default">{CSS}</style>
      <${tag} className={cn("${cls}", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </${tag}>
    </>
  )
}
`;
}

/** How to use the component, in a few lines. */
export function usageOf(g) {
  const inner = {
    surface: `<${g.component} className="min-h-[520px] rounded-3xl p-12">\n      <h1 className="text-5xl font-semibold">Ship faster</h1>\n    </${g.component}>`,
    text: `<h1 className="text-6xl font-semibold">\n      Design that <${g.component}>feels expensive</${g.component}>\n    </h1>`,
    border: `<${g.component} className="rounded-2xl p-8">\n      <h3>Pro</h3>\n    </${g.component}>`,
  }[g.use];
  return `import { ${g.component} } from "@/components/gradients/${g.id}"\n\nexport function Hero() {\n  return (\n    ${inner}\n  )\n}`;
}

// Colour helpers for brand fitting and shuffling.
const hexRgb = (h) => { const x = String(h).replace('#', ''); const f = x.length === 3 ? x.split('').map((ch) => ch + ch).join('') : x.slice(0, 6); return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0); };
const rgbHex = (rgb) => `#${rgb.map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('')}`;
function toHsl(h) {
  const [r, g, b] = hexRgb(h).map((n) => n / 255);
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min; const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, s, l];
}
function fromHsl([h, s, l]) {
  const k = (n) => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbHex([f(0), f(8), f(4)].map((x) => x * 255));
}
export const luminance = (h) => { const [r, g, b] = hexRgb(h).map((n) => { const x = n / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const turn = (h, deg, dl = 0, ds = 0) => { const [hh, s, l] = toHsl(h); return fromHsl([(hh + deg + 360) % 360, Math.max(0, Math.min(1, s + ds)), Math.max(0.04, Math.min(0.96, l + dl))]); };

// Indigo into purple: the hues the Slop Score reads as a default, unchosen look.
const SLOP_HUES = [235, 300];
const sloppy = (c) => { const [h, s] = toHsl(c); return s > 0.25 && h >= SLOP_HUES[0] && h <= SLOP_HUES[1]; };

/** The same gradient with every colour turned round the hue wheel. A random
 * turn never lands the main colours in indigo and purple. */
export function shuffled(v, deg) {
  const at = (d) => ({ ...v, colours: v.colours.map((c) => turn(c, d)), base: v.base ? turn(v.base, d) : v.base });
  if (deg != null) return at(deg);
  let best = null;
  for (let i = 0; i < 24; i += 1) {
    const next = at(40 + Math.random() * 280);
    const bad = next.colours.filter(sloppy).length;
    if (!best || bad < best.bad) best = { next, bad };
    if (bad === 0) break;
  }
  return best.next;
}

/** The gradient in a brand's colours: its accent and neighbours of it, over
 * a base that keeps the recipe's light or dark. `brand` is a fitted brand
 * (lib/library/yours.js), whose colours hold primary and background. */
export function inBrand(g, v, brand) {
  const accent = brand?.colours?.primary;
  if (!accent) return v;
  const steps = [[0, 0, 0], [32, 0.04, -0.05], [-28, -0.04, 0.05], [60, 0.12, -0.1], [-58, -0.1, 0]];
  const dark = g.base ? luminance(g.base) < 0.2 : luminance(g.colours[0]) < 0.2;
  const colours = v.colours.map((c, i) => {
    const [deg, dl, ds] = steps[i % steps.length];
    // Recipes that use a dark colour as a stop (chrome, vinyl, borders) keep it dark.
    if (luminance(c) < 0.03) return turn(accent, deg, -0.42, -0.3);
    return turn(accent, deg, dl, ds);
  });
  let base = v.base;
  if (g.base) {
    const page = brand.colours.background;
    if (dark) base = page && luminance(page) < 0.06 ? page : turn(accent, 0, -0.44, -0.35);
    else base = page && luminance(page) > 0.75 ? page : turn(accent, 0, 0.42, -0.2);
  }
  return { ...v, colours, base };
}
