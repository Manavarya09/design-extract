// Exporters for a rebuilt system: DTCG (with modes), CSS variables, Tailwind v4
// @theme, Figma variables JSON, a plugin-ready Figma payload, and the
// plain-language explainer. All pure; every value that reaches a file is a hex
// colour, a number, or a font name that already passed a strict pattern.

import { resolveComponentRef } from './system.js';

const MODES = ['light', 'dark'];
const COLOR_GROUPS = ['brand', 'accent', 'neutral', 'success', 'warning', 'danger'];

const tok = (value, type, extensions) => ({ $value: value, $type: type, ...(extensions && { $extensions: extensions }) });
const num = (v) => parseFloat(String(v));

function fontStack(name) {
  return name === 'system-ui' ? 'system-ui, sans-serif' : `"${name}", system-ui, sans-serif`;
}

// ---- DTCG -----------------------------------------------------------------

function primitiveTree(system) {
  const p = system.primitives;
  const color = {};
  for (const g of COLOR_GROUPS) color[g] = Object.fromEntries(Object.entries(p.color[g]).map(([s, hex]) => [s, tok(hex, 'color')]));
  color.base = { white: tok(p.color.base.white, 'color') };
  return {
    color,
    space: Object.fromEntries(Object.entries(p.space).map(([k, v]) => [k, tok(v, 'dimension')])),
    fontSize: Object.fromEntries(Object.entries(p.fontSize).map(([k, v]) => [k, tok(v, 'dimension')])),
    lineHeight: Object.fromEntries(Object.entries(p.lineHeight).map(([k, v]) => [k, tok(v, 'number')])),
    fontWeight: Object.fromEntries(Object.entries(p.fontWeight).map(([k, v]) => [k, tok(v, 'fontWeight')])),
    fontFamily: Object.fromEntries(Object.entries(p.fontFamily).map(([k, v]) => [k, tok(v, 'fontFamily')])),
    radius: Object.fromEntries(Object.entries(p.radius).map(([k, v]) => [k, tok(v, 'dimension')])),
  };
}

function componentTree(system) {
  const walk = (node) => {
    if (node && node.ref && node.type) return tok(`{${node.ref.replace(/^semantic\./, 'semantic.color.')}}`, node.type);
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v)]));
  };
  return walk(system.components);
}

function meta(system) {
  const m = {
    generator: 'designlang rebuild',
    version: system.v,
    spec: 'https://design-tokens.github.io/community-group/format/',
  };
  if (system.source?.host) m.source = system.source.host;
  return m;
}

// One document, light as the default $value and both modes under
// $extensions.mode on every semantic colour (the convention Tokens Studio and
// Figma importers read).
export function toDtcg(system) {
  const semantic = { color: {} };
  for (const token of Object.keys(system.semantics.light)) {
    const aliases = Object.fromEntries(MODES.map((m) => [m, `{primitive.${system.semantics[m][token]}}`]));
    semantic.color[token] = tok(aliases.light, 'color', { mode: aliases });
  }
  return { $metadata: meta(system), primitive: primitiveTree(system), semantic, component: componentTree(system) };
}

// Two documents, one per mode, for tools that want a token set per theme.
export function toDtcgModes(system) {
  const out = {};
  for (const m of MODES) {
    const semantic = { color: {} };
    for (const token of Object.keys(system.semantics[m])) semantic.color[token] = tok(`{primitive.${system.semantics[m][token]}}`, 'color');
    out[m] = { $metadata: { ...meta(system), mode: m }, primitive: primitiveTree(system), semantic, component: componentTree(system) };
  }
  return out;
}

// ---- CSS ------------------------------------------------------------------

const cssName = (s) => s.replace(/\./g, '-');

function primitiveLines(system) {
  const p = system.primitives;
  const lines = [];
  for (const g of COLOR_GROUPS) for (const [s, hex] of Object.entries(p.color[g])) lines.push(`--color-${g}-${s}: ${hex};`);
  lines.push(`--color-white: ${p.color.base.white};`);
  for (const [k, v] of Object.entries(p.space)) lines.push(`--space-${k}: ${v};`);
  for (const [k, v] of Object.entries(p.fontSize)) lines.push(`--font-size-${k}: ${v};`);
  for (const [k, v] of Object.entries(p.lineHeight)) lines.push(`--line-height-${k}: ${v};`);
  for (const [k, v] of Object.entries(p.fontWeight)) lines.push(`--font-weight-${k}: ${v};`);
  for (const [k, v] of Object.entries(p.fontFamily)) lines.push(`--font-${k}: ${fontStack(v)};`);
  for (const [k, v] of Object.entries(p.radius)) lines.push(`--radius-${k}: ${v};`);
  return lines;
}

const semanticVar = (path) => {
  // 'color.neutral.50' -> var(--color-neutral-50); 'color.base.white' -> var(--color-white)
  if (path === 'color.base.white') return 'var(--color-white)';
  return `var(--${cssName(path)})`;
};

function semanticLines(system, mode) {
  return Object.entries(system.semantics[mode]).map(([t, path]) => `--${t}: ${semanticVar(path)};`);
}

function componentLines(system) {
  const lines = [];
  const walk = (node, path) => {
    if (node.ref && node.type) {
      const target = node.ref.startsWith('semantic.')
        ? `var(--${node.ref.slice('semantic.'.length)})`
        : `var(--${cssName(node.ref.slice('primitive.'.length).replace(/^fontSize\./, 'font-size.').replace(/^fontWeight\./, 'font-weight.'))})`;
      lines.push(`--${path.join('-')}: ${target};`);
      return;
    }
    for (const [k, v] of Object.entries(node)) walk(v, [...path, k]);
  };
  walk(system.components, []);
  return lines;
}

const block = (selector, lines, indent = '') =>
  `${indent}${selector} {\n${lines.map((l) => `${indent}  ${l}`).join('\n')}\n${indent}}`;

export function toCss(system) {
  const host = system.source?.host ? ` for ${system.source.host}` : '';
  const comps = componentLines(system);
  const sch = (m) => `color-scheme: ${m};`;
  return [
    `/* Design tokens${host}, generated by designlang rebuild.`,
    '   Tier 1: primitives. Tier 2: semantic tokens (light and dark). Tier 3: component tokens.',
    '   Light is the default. Dark follows prefers-color-scheme unless <html data-theme="light"> is set,',
    '   and <html data-theme="dark"> forces dark. Use var(--bg), var(--text), var(--primary) ... in your CSS. */',
    '',
    block(':root', primitiveLines(system)),
    '',
    block(':root, [data-theme="light"]', [sch('light'), ...semanticLines(system, 'light'), ...comps]),
    '',
    '@media (prefers-color-scheme: dark) {',
    block(':root:not([data-theme="light"])', [sch('dark'), ...semanticLines(system, 'dark'), ...comps], '  '),
    '}',
    '',
    block('[data-theme="dark"]', [sch('dark'), ...semanticLines(system, 'dark'), ...comps]),
    '',
  ].join('\n');
}

// ---- Tailwind v4 ----------------------------------------------------------

export function toTailwindV4(system) {
  const p = system.primitives;
  const theme = [];
  for (const g of COLOR_GROUPS) for (const [s, hex] of Object.entries(p.color[g])) theme.push(`--color-${g}-${s}: ${hex};`);
  theme.push(`--color-white: ${p.color.base.white};`);
  theme.push(`--spacing: ${p.space.xs};`);
  for (const [k, v] of Object.entries(p.space)) theme.push(`--spacing-${k}: ${v};`);
  for (const [k, v] of Object.entries(p.fontSize)) {
    const lh = p.lineHeight[lineHeightName(k)];
    theme.push(`--text-${k}: ${v};`, `--text-${k}--line-height: ${lh};`);
  }
  for (const [k, v] of Object.entries(p.fontWeight)) theme.push(`--font-weight-${k}: ${v};`);
  theme.push(`--font-sans: ${fontStack(p.fontFamily.body)};`, `--font-heading: ${fontStack(p.fontFamily.heading)};`);
  for (const [k, v] of Object.entries(p.radius)) theme.push(`--radius-${k}: ${v};`);

  const inline = Object.keys(system.semantics.light).map((t) => `--color-${t}: var(--${t});`);
  const host = system.source?.host ? ` for ${system.source.host}` : '';
  return [
    `/* Tailwind v4 theme${host}, generated by designlang rebuild.`,
    '   Put this where your main stylesheet is. Utilities such as bg-primary, text-text, border-border-strong',
    '   follow light and dark automatically (prefers-color-scheme, or data-theme on <html>). */',
    '@import "tailwindcss";',
    '',
    '@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));',
    '',
    block('@theme', theme),
    '',
    block(':root, [data-theme="light"]', ['color-scheme: light;', ...semanticLines(system, 'light')]),
    '',
    '@media (prefers-color-scheme: dark) {',
    block(':root:not([data-theme="light"])', ['color-scheme: dark;', ...semanticLines(system, 'dark')], '  '),
    '}',
    '',
    block('[data-theme="dark"]', ['color-scheme: dark;', ...semanticLines(system, 'dark')]),
    '',
    '/* Semantic colours become utilities. "inline" keeps them pointing at the live variables. */',
    block('@theme inline', inline),
    '',
  ].join('\n');
}

function lineHeightName(step) {
  return ['3xl', '4xl', '5xl'].includes(step) ? 'tight' : ['xl', '2xl'].includes(step) ? 'snug' : 'normal';
}

// ---- Figma ----------------------------------------------------------------

// The shape the designlang Figma plugin's "Import JSON" reads: collections,
// each with modes, each mode a list of variables. Values are literal, because
// that import does not create aliases.
export function toFigmaVariables(system) {
  const p = system.primitives;
  const prim = [];
  for (const g of COLOR_GROUPS) for (const [s, hex] of Object.entries(p.color[g])) prim.push({ name: `color/${g}/${s}`, type: 'color', value: hex });
  prim.push({ name: 'color/base/white', type: 'color', value: p.color.base.white });
  for (const [k, v] of Object.entries(p.space)) prim.push({ name: `space/${k}`, type: 'number', value: num(v) });
  for (const [k, v] of Object.entries(p.fontSize)) prim.push({ name: `font-size/${k}`, type: 'number', value: num(v) });
  for (const [k, v] of Object.entries(p.radius)) prim.push({ name: `radius/${k}`, type: 'number', value: num(v) });

  const modeName = { light: 'Light', dark: 'Dark' };
  const semantic = MODES.map((m) => ({
    name: modeName[m],
    variables: Object.entries(system.resolved[m]).map(([t, hex]) => ({ name: `color/${t}`, type: 'color', value: hex })),
  }));
  const comp = (m) => {
    const out = [];
    const walk = (node, path) => {
      if (node.ref && node.type) {
        const v = resolveComponentRef(system, m, node);
        if (node.type === 'color') out.push({ name: path.join('/'), type: 'color', value: v });
        else if (node.type === 'dimension') out.push({ name: path.join('/'), type: 'number', value: num(v) });
        return;
      }
      for (const [k, c] of Object.entries(node)) walk(c, [...path, k]);
    };
    walk(system.components, []);
    return out;
  };
  return {
    collections: [
      { name: 'Primitives', modes: [{ name: 'Value', variables: prim }] },
      { name: 'Semantic', modes: semantic },
      { name: 'Components', modes: MODES.map((m) => ({ name: modeName[m], variables: comp(m) })) },
    ],
  };
}

// The payload the Figma plugin syncs (the same document the context endpoint
// serves for a snapshot): validated-looking DTCG for primitive and semantic,
// light values in the tree and dark overrides by path.
export function toFigmaDto(system, { snapshotId = null } = {}) {
  const prim = primitiveTree(system);
  delete prim.lineHeight;
  delete prim.fontWeight;
  const semantic = { color: {} };
  const dark = {};
  for (const t of Object.keys(system.resolved.light)) {
    semantic.color[t] = tok(system.resolved.light[t], 'color');
    if (system.resolved.dark[t] !== system.resolved.light[t]) dark[`semantic.color.${t}`] = system.resolved.dark[t];
  }
  return {
    kind: 'designlang.figma',
    v: 1,
    site: system.source?.host || null,
    capturedAt: null,
    snapshotId,
    modes: ['light', 'dark'],
    dtcg: { primitive: prim, semantic },
    dark,
    counts: { tokens: Object.keys(system.resolved.light).length, dropped: 0, darkOverrides: Object.keys(dark).length },
  };
}

// ---- Explainer ------------------------------------------------------------

const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function toContrastMarkdown(system) {
  const out = ['# Contrast matrix', ''];
  out.push(`Text target ${system.params.contrast}:1 (WCAG AA is 4.5:1), UI components and focus indicators 3:1.`, '');
  for (const m of MODES) {
    const s = system.summary[m];
    out.push(`## ${m === 'light' ? 'Light' : 'Dark'} mode: ${s.pass} of ${s.total} pairs pass`, '');
    out.push('| Pair | Ratio | Needs | Result |', '| --- | --- | --- | --- |');
    for (const p of system.matrix[m]) {
      out.push(`| ${cell(p.fg)} on ${cell(p.bg)}${p.note ? ` (${cell(p.note)})` : ''} | ${p.ratio}:1 | ${p.required}:1 | ${p.pass ? `Pass (${p.level})` : 'FAIL'} |`);
    }
    out.push('');
  }
  return out.join('\n');
}

export function toExplainer(system) {
  const host = system.source?.host || 'this site';
  const out = [`# How the token system for ${host} was built`, ''];
  out.push(
    'Every choice below is a rule applied to what was extracted, not a guess. Run it again on the same page with the same settings and you get the same system.',
    '',
    `Settings: contrast target ${system.params.contrast}:1, lightness curve ${system.params.curve}, chroma x${system.params.chroma}, neutral tint x${system.params.neutralTint}`
      + `${system.params.hue != null ? `, brand hue ${Math.round(system.params.hue)} degrees` : ''}${system.params.brand ? `, brand ${system.params.brand}` : ''}.`,
    '',
    `Result: ${system.summary.light.pass} of ${system.summary.light.total} light pairs and ${system.summary.dark.pass} of ${system.summary.dark.total} dark pairs meet their target.`
      + (system.summary.allPass ? '' : ' See the contrast matrix for the pairs that do not.'),
    '',
  );
  const failing = [...system.matrix.light.map((p) => ['light', p]), ...system.matrix.dark.map((p) => ['dark', p])].filter(([, p]) => !p.pass);
  if (failing.length) {
    out.push('## Pairs that do not reach their target', '');
    for (const [m, p] of failing) out.push(`- ${m}: ${p.fg} on ${p.bg} is ${p.ratio}:1, needs ${p.required}:1.`);
    out.push('', 'These cannot be fixed by choosing another step of the same ramp. Lower the chroma, change the brand colour, or lower the target.', '');
  }
  const tiers = [
    ['primitive', 'Tier 1: primitives', 'Raw values with no meaning attached: colour ramps, spacing, type, radii.'],
    ['semantic', 'Tier 2: semantic tokens', 'What a value is for. Each one is an alias of a primitive, chosen separately for light and dark.'],
    ['component', 'Tier 3: component tokens', 'Button, input and card, built only from semantic and primitive tokens.'],
  ];
  for (const [tier, title, blurb] of tiers) {
    out.push(`## ${title}`, '', blurb, '');
    for (const d of system.decisions.filter((x) => x.tier === tier)) {
      const label = d.mode ? `${d.token} (${d.mode})` : d.token;
      out.push(`- **${label}**: ${d.decision}. ${d.why}`);
    }
    out.push('');
  }
  out.push('## Dark mode and hue', '');
  for (const h of system.checks.darkHue) {
    out.push(`- ${h.role}: ramp hue ${h.rampHue}, light ${h.lightHue}, dark ${h.darkHue} (shift ${h.delta} degrees)`);
  }
  out.push('');
  return out.join('\n');
}

// Everything, as { path: contents }.
export function exportAll(system, { snapshotId = null } = {}) {
  const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
  const modes = toDtcgModes(system);
  return {
    'tokens/system.dtcg.json': json(toDtcg(system)),
    'tokens/system.light.dtcg.json': json(modes.light),
    'tokens/system.dark.dtcg.json': json(modes.dark),
    'css/system.css': toCss(system),
    'tailwind/theme.css': toTailwindV4(system),
    'figma/variables.json': json(toFigmaVariables(system)),
    'figma/plugin-payload.json': json(toFigmaDto(system, { snapshotId })),
    'EXPLAIN.md': toExplainer(system),
    'CONTRAST.md': toContrastMarkdown(system),
    'system.json': json(system),
  };
}
