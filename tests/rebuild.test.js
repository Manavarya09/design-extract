import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSystem, buildRamp, STEPS, contrast, hexToOklch, oklchToHex, normalizeParams,
  exportAll, toDtcg, toCss, toTailwindV4, toFigmaVariables, toFigmaDto, toExplainer,
  diffSystemAgainstSnapshot, rebuildFromJson, resolveComponentRef,
} from '../src/rebuild/index.js';
import { hueDistance } from '../src/rebuild/color.js';

const base = {
  v: 1,
  url: 'https://example.com/',
  roles: { primary: '#635bff', accent: '#00d4ff', fontHeading: 'Inter', fontBody: 'Inter', background: '#ffffff' },
  colors: [
    { hex: '#ffffff', share: 0.6 }, { hex: '#635bff', share: 0.05 }, { hex: '#0a2540', share: 0.1 },
    { hex: '#e5484d', share: 0.01 }, { hex: '#30a46c', share: 0.01 },
  ],
  sizes: [12, 14, 16, 20, 24, 32, 48],
  spacing: { base: 8, scale: [4, 8, 12, 16, 24, 32] },
  radii: [4, 8, 16],
  componentStyles: { buttons: { radius: 8 } },
};
const mono = { v: 1, url: 'https://mono.test/', roles: { background: '#ffffff' }, colors: [{ hex: '#ffffff', share: 0.7 }, { hex: '#111111', share: 0.2 }], sizes: [], spacing: {}, radii: [] };
const darkSite = { ...base, roles: { ...base.roles, primary: '#ffd60a', background: '#0b0b0f' }, colors: [{ hex: '#0b0b0f', share: 0.7 }, { hex: '#ffd60a', share: 0.04 }] };
const yellow = { ...base, roles: { ...base.roles, primary: '#ffeb3b' }, colors: [{ hex: '#ffeb3b', share: 0.2 }, { hex: '#ffffff', share: 0.5 }] };
const navy = { ...base, roles: { ...base.roles, primary: '#0a1a4d' }, colors: [{ hex: '#0a1a4d', share: 0.2 }, { hex: '#ffffff', share: 0.5 }] };
const FIXTURES = { base, mono, darkSite, yellow, navy };

// ---- ramps --------------------------------------------------------------

test('ramp: 11 steps, 50 to 950, light to dark, one hue', () => {
  const r = buildRamp({ hex: '#635bff' });
  assert.deepEqual(r.steps.map((s) => s.step), STEPS);
  assert.equal(STEPS.length, 11);
  for (let i = 1; i < r.steps.length; i++) assert.ok(r.steps[i].L < r.steps[i - 1].L, `L falls at step ${r.steps[i].step}`);
  for (const s of r.steps) {
    if (s.C > 0.03) assert.ok(hueDistance(s.h, r.hue) < 6, `hue holds at ${s.step} (${s.h} vs ${r.hue})`);
    assert.match(s.hex, /^#[0-9a-f]{6}$/);
  }
});

test('ramp: the source colour is kept exactly on its nearest step', () => {
  for (const hex of ['#635bff', '#e5484d', '#0a1a4d', '#ffeb3b', '#30a46c']) {
    const r = buildRamp({ hex });
    assert.equal(r.steps[r.anchor].hex, hex);
    const src = hexToOklch(hex);
    const nearest = r.steps.reduce((b, s) => (Math.abs(s.L - src.L) < Math.abs(b.L - src.L) ? s : b));
    assert.equal(nearest.hex, hex, `${hex} sits on its closest-lightness step`);
  }
});

test('ramp: hue override rotates every step and leaves the anchor lightness alone', () => {
  const r = buildRamp({ hex: '#635bff', h: 150 });
  assert.equal(r.hue, 150);
  for (const s of r.steps) if (s.C > 0.03) assert.ok(hueDistance(s.h, 150) < 6);
  const orig = buildRamp({ hex: '#635bff' });
  assert.ok(Math.abs(r.steps[r.anchor].L - orig.steps[orig.anchor].L) < 0.03);
});

test('ramp: curve changes the lightness path, chroma scale changes saturation', () => {
  const lin = buildRamp({ h: 250, c: 0.1, curve: 1 });
  const late = buildRamp({ h: 250, c: 0.1, curve: 1.6 });
  assert.ok(late.steps[5].L > lin.steps[5].L, 'a higher curve keeps mid steps lighter');
  assert.equal(late.steps[0].L, lin.steps[0].L);
  const vivid = buildRamp({ h: 250, c: 0.1, chromaScale: 1.4 });
  const dull = buildRamp({ h: 250, c: 0.1, chromaScale: 0.4 });
  assert.ok(vivid.steps[5].C > dull.steps[5].C);
});

test('oklch to hex keeps hue and lightness when chroma has to be clipped', () => {
  const hex = oklchToHex({ L: 0.9, C: 0.4, h: 140 });
  const back = hexToOklch(hex);
  assert.ok(Math.abs(back.L - 0.9) < 0.02);
  assert.ok(hueDistance(back.h, 140) < 4);
});

test('contrast matches the WCAG reference values', () => {
  assert.equal(contrast('#000000', '#ffffff').toFixed(2), '21.00');
  assert.equal(contrast('#777777', '#ffffff').toFixed(2), '4.48');
  assert.equal(contrast('#ffffff', '#ffffff').toFixed(2), '1.00');
});

// ---- contrast guarantees --------------------------------------------------

test('every text pair meets AA in both modes, for every fixture', () => {
  for (const [name, snap] of Object.entries(FIXTURES)) {
    const s = buildSystem(snap);
    for (const mode of ['light', 'dark']) {
      for (const p of s.matrix[mode]) {
        assert.equal(p.pass, p.ratio >= p.required, `${name} ${mode}: pass flag agrees with the ratio`);
        if (p.group === 'text' || p.group === 'component') {
          assert.ok(p.ratio >= 4.5, `${name} ${mode}: ${p.fg} on ${p.bg} is ${p.ratio}`);
        } else {
          assert.ok(p.ratio >= 3, `${name} ${mode}: ${p.fg} on ${p.bg} is ${p.ratio}`);
        }
      }
    }
    assert.equal(s.summary.allPass, true, name);
  }
});

test('the matrix ratios are real: recomputed from the resolved hex values', () => {
  const s = buildSystem(base);
  for (const mode of ['light', 'dark']) {
    for (const p of s.matrix[mode]) {
      assert.equal(p.ratio, Math.round(contrast(p.fgHex, p.bgHex) * 100) / 100);
    }
  }
});

test('contrast target is honoured across a sweep of brand colours and targets', () => {
  const hues = [0, 30, 60, 95, 140, 190, 230, 270, 310];
  for (const target of [3, 4.5, 6, 7]) {
    for (const h of hues) {
      for (const L of [0.35, 0.6, 0.85]) {
        const hex = oklchToHex({ L, C: 0.15, h });
        const snap = { ...base, roles: { ...base.roles, primary: hex }, colors: [{ hex, share: 0.3 }] };
        const s = buildSystem(snap, { contrast: target });
        for (const mode of ['light', 'dark']) {
          for (const p of s.matrix[mode].filter((x) => x.group === 'text')) {
            assert.ok(p.ratio >= target, `target ${target}, brand ${hex}, ${mode}: ${p.fg} on ${p.bg} is ${p.ratio}`);
          }
        }
      }
    }
  }
});

test('a pair that cannot reach its target is reported as failing, never passing', () => {
  // Contrast 7 against a mid-tone is not always reachable for a fill that
  // must also hold 3:1 against the page; whatever happens, flags stay honest.
  for (const snap of Object.values(FIXTURES)) {
    const s = buildSystem(snap, { contrast: 7, chroma: 1.6 });
    for (const mode of ['light', 'dark']) {
      for (const p of s.matrix[mode]) assert.equal(p.pass, p.ratio >= p.required);
    }
  }
});

test('component tokens only reference semantic and primitive tokens', () => {
  const s = buildSystem(base);
  const refs = [];
  const walk = (n) => { if (n.ref) refs.push(n.ref); else Object.values(n).forEach(walk); };
  walk(s.components);
  assert.ok(refs.length > 20);
  for (const r of refs) assert.match(r, /^(semantic|primitive)\./);
  for (const r of refs.filter((x) => x.startsWith('semantic.'))) {
    assert.ok(s.semantics.light[r.slice(9)], `${r} exists`);
  }
});

// ---- dark mode ----------------------------------------------------------

test('dark mode keeps the brand hue and uses different steps', () => {
  const s = buildSystem(base);
  for (const h of s.checks.darkHue) assert.ok(h.delta < 3, `${h.role} shifts ${h.delta} degrees`);
  assert.notEqual(s.resolved.light.bg, s.resolved.dark.bg);
  assert.notEqual(s.resolved.light.text, s.resolved.dark.text);
  const L = (hex) => hexToOklch(hex).L;
  assert.ok(L(s.resolved.dark.bg) < 0.3 && L(s.resolved.light.bg) > 0.9);
  assert.ok(L(s.resolved.dark.text) > L(s.resolved.dark.bg) + 0.5);
  // The dark primary is a step of the same brand ramp, not a new colour.
  assert.ok(Object.values(s.primitives.color.brand).includes(s.resolved.dark.primary));
});

test('dark mode holds on awkward brands (yellow, navy, grey, dark-first site)', () => {
  for (const name of ['yellow', 'navy', 'mono', 'darkSite']) {
    const s = buildSystem(FIXTURES[name]);
    assert.equal(s.summary.dark.pass, s.summary.dark.total, name);
    for (const h of s.checks.darkHue) assert.ok(h.delta < 6, `${name} ${h.role} ${h.delta}`);
  }
});

test('hue override moves the brand ramp and the dark mode with it', () => {
  const a = buildSystem(base);
  const b = buildSystem(base, { hue: 150 });
  assert.notEqual(a.resolved.dark.primary, b.resolved.dark.primary);
  const k = hexToOklch(b.resolved.dark.primary);
  assert.ok(hueDistance(k.h, 150) < 6, `${k.h}`);
  assert.equal(b.summary.allPass, true);
});

// ---- scales and mapping ---------------------------------------------------

test('scales: spacing unit, type ratio and radii come from the extraction', () => {
  const s = buildSystem(base);
  assert.equal(s.primitives.space.xs, '4px');
  assert.equal(s.primitives.space.lg, '16px');
  assert.equal(s.primitives.fontSize.base, '16px');
  const px = (k) => parseFloat(s.primitives.fontSize[k]);
  const order = ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl'];
  for (let i = 1; i < order.length; i++) assert.ok(px(order[i]) > px(order[i - 1]));
  assert.deepEqual(Object.keys(s.primitives.radius), ['sm', 'md', 'lg', 'xl', 'full']);
  assert.equal(s.primitives.radius.sm, '4px');
  assert.equal(s.primitives.radius.xl, '16px');
  assert.equal(s.components.button.primary.radius.ref, 'primitive.radius.md');
});

test('a monochrome site still gets a working brand ramp and says why', () => {
  const s = buildSystem(mono);
  assert.equal(s.summary.allPass, true);
  assert.ok(s.decisions.some((d) => /monochrome/.test(d.why)));
  assert.equal(s.primitives.fontSize.base, '16px');
});

test('status colours the site already uses become the anchors', () => {
  const s = buildSystem(base);
  assert.ok(Object.values(s.primitives.color.danger).includes('#e5484d'));
  assert.ok(Object.values(s.primitives.color.success).includes('#30a46c'));
});

test('params are clamped and bad input ignored', () => {
  const p = normalizeParams({ contrast: 99, curve: 0, hue: -30, brand: 'nope', chroma: 'x' });
  assert.equal(p.contrast, 7);
  assert.equal(p.curve, 0.6);
  assert.equal(p.hue, 330);
  assert.equal(p.brand, null);
  assert.equal(p.chroma, 1);
  assert.equal(normalizeParams({ brand: '635BFF' }).brand, '#635bff');
});

test('deterministic: the same input gives byte-identical output', () => {
  const a = JSON.stringify(exportAll(buildSystem(base)));
  const b = JSON.stringify(exportAll(buildSystem(JSON.parse(JSON.stringify(base)))));
  assert.equal(a, b);
});

test('font names that are not plain names never reach the output', () => {
  const evil = { ...base, roles: { ...base.roles, fontHeading: 'x"; } body{display:none} /*', fontBody: 'Inter' } };
  const s = buildSystem(evil);
  assert.equal(s.primitives.fontFamily.heading, 'Inter');
  const css = toCss(s);
  assert.ok(!css.includes('display:none'));
});

// ---- exports --------------------------------------------------------------

test('DTCG: three tiers, aliases resolve, both modes on every semantic colour', () => {
  const s = buildSystem(base);
  const d = toDtcg(s);
  assert.deepEqual(Object.keys(d).filter((k) => !k.startsWith('$')), ['primitive', 'semantic', 'component']);
  assert.equal(d.primitive.color.brand['500'].$value, '#635bff');
  const bg = d.semantic.color.bg;
  assert.equal(bg.$type, 'color');
  assert.equal(bg.$value, '{primitive.color.neutral.50}');
  assert.equal(bg.$extensions.mode.dark, '{primitive.color.neutral.950}');

  const lookup = (path) => path.split('.').reduce((o, k) => o?.[k], d);
  const check = (node) => {
    if (node && typeof node === 'object' && '$value' in node) {
      for (const v of [node.$value, ...Object.values(node.$extensions?.mode || {})]) {
        const m = typeof v === 'string' && /^\{(.+)\}$/.exec(v);
        if (m) assert.ok(lookup(m[1]) && '$value' in lookup(m[1]), `alias ${v} resolves`);
      }
    } else if (node && typeof node === 'object') Object.entries(node).forEach(([k, v]) => { if (!k.startsWith('$')) check(v); });
  };
  check(d.semantic);
  check(d.component);
  assert.equal(d.component.button.primary.bg.$value, '{semantic.color.primary}');
});

test('CSS: light default, prefers-color-scheme dark, data-theme override', () => {
  const css = toCss(buildSystem(base));
  assert.match(css, /:root, \[data-theme="light"\] \{/);
  assert.match(css, /@media \(prefers-color-scheme: dark\) \{\s+:root:not\(\[data-theme="light"\]\) \{/);
  assert.match(css, /\[data-theme="dark"\] \{/);
  assert.match(css, /--bg: var\(--color-neutral-50\);/);
  assert.match(css, /--button-primary-bg: var\(--primary\);/);
  assert.match(css, /--color-brand-500: #635bff;/);
  const dark = css.slice(css.indexOf('@media'));
  assert.match(dark, /--bg: var\(--color-neutral-950\);/);
  // Braces balance.
  assert.equal(css.split('{').length, css.split('}').length);
});

test('Tailwind v4: @theme, inline semantic colours, data-theme variant', () => {
  const css = toTailwindV4(buildSystem(base));
  assert.match(css, /@import "tailwindcss";/);
  assert.match(css, /@custom-variant dark/);
  assert.match(css, /@theme \{[\s\S]*--color-brand-500: #635bff;/);
  assert.match(css, /--text-base: 16px;/);
  assert.match(css, /--spacing: 4px;/);
  assert.match(css, /@theme inline \{[\s\S]*--color-primary: var\(--primary\);/);
  assert.equal(css.split('{').length, css.split('}').length);
});

test('Figma variables: collections with Light and Dark modes of resolved values', () => {
  const s = buildSystem(base);
  const f = toFigmaVariables(s);
  assert.deepEqual(f.collections.map((c) => c.name), ['Primitives', 'Semantic', 'Components']);
  const sem = f.collections[1];
  assert.deepEqual(sem.modes.map((m) => m.name), ['Light', 'Dark']);
  const get = (mode, name) => sem.modes.find((m) => m.name === mode).variables.find((v) => v.name === name).value;
  assert.equal(get('Light', 'color/bg'), s.resolved.light.bg);
  assert.equal(get('Dark', 'color/bg'), s.resolved.dark.bg);
  const dto = toFigmaDto(s, { snapshotId: '123e4567-e89b-42d3-a456-426614174000' });
  assert.equal(dto.kind, 'designlang.figma');
  assert.deepEqual(dto.modes, ['light', 'dark']);
  assert.equal(dto.dark['semantic.color.bg'], s.resolved.dark.bg);
  assert.equal(dto.dtcg.semantic.color.bg.$value, s.resolved.light.bg);
});

test('component values resolve per mode', () => {
  const s = buildSystem(base);
  assert.equal(resolveComponentRef(s, 'dark', s.components.button.primary.bg), s.resolved.dark.primary);
  assert.equal(resolveComponentRef(s, 'light', s.components.card.padding), '24px');
});

test('explainer covers every tier and every semantic mapping', () => {
  const s = buildSystem(base);
  const md = toExplainer(s);
  for (const h of ['Tier 1: primitives', 'Tier 2: semantic tokens', 'Tier 3: component tokens', 'Dark mode and hue']) assert.ok(md.includes(h), h);
  for (const t of Object.keys(s.semantics.light)) {
    assert.ok(s.decisions.some((d) => d.tier === 'semantic' && d.token === t && d.mode === 'light'), `light ${t} explained`);
    assert.ok(s.decisions.some((d) => d.tier === 'semantic' && d.token === t && d.mode === 'dark'), `dark ${t} explained`);
  }
});

test('exportAll returns every file', () => {
  const files = exportAll(buildSystem(base));
  for (const f of ['tokens/system.dtcg.json', 'css/system.css', 'tailwind/theme.css', 'figma/variables.json', 'EXPLAIN.md', 'CONTRAST.md', 'system.json']) assert.ok(files[f], f);
  for (const [name, text] of Object.entries(files)) if (name.endsWith('.json')) JSON.parse(text);
});

// ---- diff -----------------------------------------------------------------

test('diff: a site that matches its own system scores high; drift lowers it', () => {
  const s = buildSystem(base);
  const same = diffSystemAgainstSnapshot(s, base);
  assert.ok(same.score >= 70, `score ${same.score}`);
  assert.equal(same.brand.hueShift, 0);
  const drifted = { ...base, roles: { ...base.roles, primary: '#ff5a1f' }, colors: [{ hex: '#ff5a1f', share: 0.3 }, { hex: '#17c3b2', share: 0.2 }] };
  const d = diffSystemAgainstSnapshot(s, drifted);
  assert.ok(d.score < same.score);
  assert.ok(d.brand.hueShift > 20);
  assert.ok(d.colors.off.length >= 1);
});

test('rebuildFromJson accepts a snapshot', () => {
  assert.equal(rebuildFromJson(base).kind, 'designlang.system');
});
