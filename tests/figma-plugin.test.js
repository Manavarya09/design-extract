import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { buildPluginCode } from '../scripts/sync-figma-plugin.mjs';

const M = createRequire(import.meta.url)('../figma-plugin/mapping.cjs');

const dto = {
  kind: 'designlang.figma',
  modes: ['light', 'dark'],
  dark: { 'primitive.color.background.bg0': '#0a0a0a' },
  dtcg: {
    primitive: {
      color: {
        brand: { primary: { $value: '#635bff', $type: 'color' } },
        background: { bg0: { $value: '#ffffff', $type: 'color' } },
      },
      spacing: { s0: { $value: '4px', $type: 'dimension' } },
      radius: { r0: { $value: '0.5rem', $type: 'dimension' } },
      fontFamily: { f0: { $value: 'Inter', $type: 'fontFamily' } },
      shadow: { e1: { $value: [{ color: '#00000033', offsetX: '0px', offsetY: '4px', blur: '12px', spread: '0px' }, { color: '#000000', offsetX: '0px', offsetY: '1px', blur: '2px', spread: '1px', inset: true }], $type: 'shadow' } },
    },
    semantic: {
      color: {
        action: { primary: { $value: '{primitive.color.brand.primary}', $type: 'color' }, onPrimary: { $value: '#ffffff', $type: 'color' } },
        surface: { default: { $value: '{primitive.color.background.bg0}', $type: 'color' } },
      },
      typography: {
        body: { $value: { fontFamily: 'Inter', fontSize: '16px', fontWeight: 400, lineHeight: 1.5 }, $type: 'typography' },
        heading: { $value: { fontFamily: 'Inter', fontSize: '2rem', fontWeight: 700, lineHeight: '40px', letterSpacing: '-0.5px' }, $type: 'typography' },
      },
      shadow: { elevated: { $value: '{primitive.shadow.e1}', $type: 'shadow' } },
    },
  },
};

test('value helpers convert colours, lengths, durations and weights', () => {
  assert.deepEqual(M.hexToRgba('#ff8000'), { r: 1, g: 128 / 255, b: 0, a: 1 });
  assert.equal(M.hexToRgba('#00000080').a, 128 / 255);
  assert.equal(M.hexToRgba('red'), null);
  assert.equal(M.dimensionToNumber('0.5rem'), 8);
  assert.equal(M.dimensionToNumber('12px'), 12);
  assert.equal(M.dimensionToNumber('12'), null);
  assert.equal(M.durationToMs('0.3s'), 300);
  assert.equal(M.durationToMs('150ms'), 150);
  assert.equal(M.weightToStyle(700), 'Bold');
  assert.equal(M.weightToStyle(460), 'Medium');
  assert.equal(M.weightToStyle('x'), 'Regular');
  assert.deepEqual(M.lineHeightToFigma(1.5), { unit: 'PERCENT', value: 150 });
  assert.deepEqual(M.lineHeightToFigma('24px'), { unit: 'PIXELS', value: 24 });
  assert.deepEqual(M.lineHeightToFigma(undefined), { unit: 'AUTO' });
  assert.equal(M.variableName('primitive.color.brand.primary'), 'color/brand/primary');
  assert.equal(M.isContextKey(`dlk_${'a'.repeat(43)}`), true);
  assert.equal(M.isContextKey('dlk_short'), false);
});

test('the plan has a Primitives and a Semantic collection with the right names and types', () => {
  const plan = M.planFromDto(dto);
  assert.deepEqual(plan.modes, ['light', 'dark']);
  assert.deepEqual(plan.collections.map((c) => c.name), ['designlang Primitives', 'designlang Semantic']);
  const prim = plan.collections[0].variables;
  const byName = Object.fromEntries(prim.map((v) => [v.name, v]));
  assert.equal(byName['color/brand/primary'].type, 'COLOR');
  assert.equal(byName['spacing/s0'].type, 'FLOAT');
  assert.equal(byName['radius/r0'].values.light.value, 8, 'rem becomes pixels');
  assert.equal(byName['fontFamily/f0'].type, 'STRING');
  assert.ok(!byName['shadow/e1'], 'shadows become effect styles, not variables');
});

test('semantic variables alias the primitives in every mode, so they follow dark mode', () => {
  const plan = M.planFromDto(dto);
  const sem = Object.fromEntries(plan.collections[1].variables.map((v) => [v.name, v]));
  assert.deepEqual(sem['color/action/primary'].values.light, { kind: 'alias', path: 'primitive.color.brand.primary' });
  assert.deepEqual(sem['color/action/primary'].values.dark, { kind: 'alias', path: 'primitive.color.brand.primary' });
  assert.deepEqual(sem['color/surface/default'].values.dark, { kind: 'alias', path: 'primitive.color.background.bg0' });
  assert.equal(sem['color/action/onPrimary'].values.light.kind, 'value');
});

test('dark values apply to the colours that differ; every other colour repeats its light value', () => {
  const plan = M.planFromDto(dto);
  const prim = Object.fromEntries(plan.collections[0].variables.map((v) => [v.name, v]));
  const bg = prim['color/background/bg0'];
  assert.deepEqual(bg.values.light.value, { r: 1, g: 1, b: 1, a: 1 });
  assert.ok(Math.abs(bg.values.dark.value.r - 10 / 255) < 1e-9);
  assert.deepEqual(prim['color/brand/primary'].values.dark, prim['color/brand/primary'].values.light);
});

test('without a dark capture there is a single light mode', () => {
  const plan = M.planFromDto({ ...dto, modes: ['light'], dark: undefined });
  assert.deepEqual(plan.modes, ['light']);
  assert.ok(plan.collections.every((c) => c.variables.every((v) => !('dark' in v.values))));
});

test('typography tokens become text styles', () => {
  const { textStyles } = M.planFromDto(dto);
  assert.deepEqual(textStyles.map((s) => s.name), ['designlang/typography/body', 'designlang/typography/heading']);
  const body = textStyles[0];
  assert.deepEqual([body.fontFamily, body.fontStyle, body.fontSize], ['Inter', 'Regular', 16]);
  assert.deepEqual(body.lineHeight, { unit: 'PERCENT', value: 150 });
  const heading = textStyles[1];
  assert.deepEqual([heading.fontStyle, heading.fontSize], ['Bold', 32]);
  assert.deepEqual(heading.lineHeight, { unit: 'PIXELS', value: 40 });
  assert.deepEqual(heading.letterSpacing, { unit: 'PIXELS', value: -0.5 });
});

test('shadow tokens become effect styles, aliases included', () => {
  const { effectStyles } = M.planFromDto(dto);
  assert.deepEqual(effectStyles.map((s) => s.name), ['designlang/shadow/e1', 'designlang/shadow/elevated']);
  const [drop, inner] = effectStyles[1].effects;
  assert.equal(drop.type, 'DROP_SHADOW');
  assert.deepEqual(drop.offset, { x: 0, y: 4 });
  assert.equal(drop.radius, 12);
  assert.equal(drop.color.a, 0.2);
  assert.equal(inner.type, 'INNER_SHADOW');
  assert.equal(inner.spread, 1);
});

test('unusable tokens are skipped with a warning, never thrown', () => {
  const plan = M.planFromDto({
    modes: ['light'],
    dtcg: {
      primitive: { color: { bad: { $value: 'rebeccapurple', $type: 'color' }, ok: { $value: '#112233', $type: 'color' } } },
      semantic: {
        typography: { x: { $value: { fontFamily: 'Inter', fontSize: 'huge' }, $type: 'typography' } },
        color: { dangling: { $value: '{primitive.color.nope}', $type: 'color' } },
      },
    },
  });
  assert.deepEqual(plan.collections[0].variables.map((v) => v.name), ['color/ok']);
  assert.equal(plan.textStyles.length, 0);
  assert.ok(plan.warnings.length >= 3);
  assert.equal(M.planFromDto(null).collections.length, 0);
});

test('re-sync helpers: stale names and the result summary', () => {
  assert.deepEqual(M.staleNames(['a', 'b', 'c'], ['b']), ['a', 'c']);
  assert.equal(M.summarize({ created: 3, updated: 2, removed: 1, textStyles: 2, effectStyles: 0, fontFallbacks: 1 }), '3 created, 2 updated, 1 removed, 2 text styles (1 font not installed, used Inter).');
  assert.equal(M.summarize({}), 'Nothing to change.');
});

test('figma-plugin/code.js is the generated build of mapping.cjs and main.src.js', () => {
  assert.equal(readFileSync(new URL('../figma-plugin/code.js', import.meta.url), 'utf8'), buildPluginCode(),
    'run: node scripts/sync-figma-plugin.mjs');
});

test('the plugin only talks to the designlang API and never logs the key', () => {
  const manifest = JSON.parse(readFileSync(new URL('../figma-plugin/manifest.json', import.meta.url), 'utf8'));
  assert.deepEqual(manifest.networkAccess.allowedDomains, ['https://api.designlang.app']);
  const ui = readFileSync(new URL('../figma-plugin/ui.html', import.meta.url), 'utf8');
  const code = readFileSync(new URL('../figma-plugin/code.js', import.meta.url), 'utf8');
  assert.ok(!/console\.\w+\(/.test(ui + code));
  assert.ok(!/innerHTML/.test(ui), 'server-supplied names are written as text');
});
