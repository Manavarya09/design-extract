// Responsive tokens as DTCG with modes, and as a Tailwind responsive config.
// Pure: takes the per-device measurements and returns data or strings.
//
// DTCG has no modes in the core spec yet, so each token carries its desktop
// value in $value (the default mode) and the full set under
// $extensions["com.designlang.mode"], the same shape design tools use for
// light/dark. A token whose three values are equal is still written, so a
// consumer can rely on every mode being present.

export const MODE_ORDER = ['mobile', 'tablet', 'desktop'];
const DEFAULT_MODE = 'desktop';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const dim = (n) => `${Math.round(n * 10) / 10}px`;

function modeValues(measures, get, fmt) {
  const out = {};
  for (const m of MODE_ORDER) {
    const v = get(measures[m]);
    if (isNum(v)) out[m] = fmt(v);
  }
  return out;
}

function token(type, values, description) {
  const def = values[DEFAULT_MODE] ?? values.tablet ?? values.mobile;
  if (def === undefined) return null;
  return {
    $type: type,
    $value: def,
    ...(description && { $description: description }),
    $extensions: { 'com.designlang.mode': values },
  };
}

const put = (obj, path, tok) => {
  if (!tok) return;
  let o = obj;
  for (const k of path.slice(0, -1)) o = o[k] ??= {};
  o[path[path.length - 1]] = tok;
};

/**
 * @param measures  { mobile, tablet, desktop } from measureLayout()
 * @param opts      { widths, breakpoints: { tablet: 768, desktop: 1024 } }
 */
export function toResponsiveDtcg(measures = {}, { widths = { mobile: 390, tablet: 834, desktop: 1440 }, breakpoints = {} } = {}) {
  const tree = {};
  const px = (get) => modeValues(measures, get, dim);
  const num = (get) => modeValues(measures, get, (n) => n);

  for (const [name, label] of [['h1', 'h1'], ['h2', 'h2'], ['h3', 'h3'], ['body', 'body text']]) {
    put(tree, ['type', name, 'fontSize'], token('dimension', px((m) => m?.type?.[name]?.px), `${label} font size`));
    put(tree, ['type', name, 'lineHeight'], token('dimension', px((m) => m?.type?.[name]?.lineHeight), `${label} line height`));
  }
  put(tree, ['layout', 'columns'], token('number', num((m) => m?.layout?.columns), 'Columns in the widest content grid'));
  put(tree, ['layout', 'containerWidth'], token('dimension', px((m) => m?.layout?.containerWidth), 'Width of the centred content container'));
  put(tree, ['layout', 'gutter'], token('dimension', px((m) => m?.layout?.gutter), 'Space between the edge and the text'));
  put(tree, ['spacing', 'sectionPaddingY'], token('dimension', px((m) => m?.spacing?.sectionPaddingY), 'Vertical padding of page sections'));
  put(tree, ['spacing', 'gap'], token('dimension', px((m) => m?.spacing?.gap), 'Most common grid or flex gap'));

  const modes = {};
  for (const m of MODE_ORDER) if (measures[m]) modes[m] = { width: widths[m] };
  return {
    $description: 'Responsive tokens captured at 390, 834 and 1440 with real device emulation. $value is the desktop mode.',
    $extensions: {
      'com.designlang.modes': { default: DEFAULT_MODE, order: MODE_ORDER.filter((m) => modes[m]), modes, breakpoints },
    },
    responsive: tree,
  };
}

// ---- Tailwind --------------------------------------------------------

/**
 * Pick the min-width where tablet and desktop styles start, from the exact
 * boundaries the width scan found (largest narrow width + 1). Falls back to the
 * device widths when the scan found nothing in range.
 */
export function chooseScreens(boundaries = {}, widths = { mobile: 390, tablet: 834, desktop: 1440 }) {
  const pointsOf = (b) => (Array.isArray(b?.points) ? b.points : b ? [b] : []).filter((p) => isNum(p?.at) && !b.fluid);
  const all = Object.values(boundaries).flatMap(pointsOf).map((p) => p.at + 1);
  const pick = (lo, hi, fallback) => {
    const hits = all.filter((w) => w > lo && w <= hi);
    if (!hits.length) return { width: fallback, detected: false };
    const counts = new Map();
    for (const w of hits) counts.set(w, (counts.get(w) || 0) + 1);
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
    return { width: best, detected: true };
  };
  return {
    tablet: pick(widths.mobile, widths.tablet, widths.tablet),
    desktop: pick(widths.tablet, widths.desktop, widths.desktop),
  };
}

const valuesFor = (measures, get) => Object.fromEntries(MODE_ORDER.map((m) => [m, get(measures[m])]).filter(([, v]) => isNum(v)));

// Mobile-first class string with arbitrary values: "text-[32px] tablet:text-[36px] ...".
function responsiveClass(prefix, values) {
  const parts = [];
  let last;
  for (const m of MODE_ORDER) {
    const v = values[m];
    if (!isNum(v) || v === last) continue;
    const cls = `${prefix}-[${Math.round(v * 10) / 10}px]`;
    parts.push(m === 'mobile' ? cls : `${m}:${cls}`);
    last = v;
  }
  return parts.join(' ');
}

/**
 * Tailwind output: a v3-style config (mobile first), the matching v4 CSS, and
 * ready class strings for the type scale.
 */
export function toTailwindResponsive(measures = {}, { widths = { mobile: 390, tablet: 834, desktop: 1440 }, boundaries = {} } = {}) {
  const screens = chooseScreens(boundaries, widths);
  const tablet = screens.tablet.width;
  const desktop = screens.desktop.width;

  const fontSize = {};
  const classes = {};
  for (const name of ['h1', 'h2', 'h3', 'body']) {
    const size = valuesFor(measures, (m) => m?.type?.[name]?.px);
    const line = valuesFor(measures, (m) => m?.type?.[name]?.lineHeight);
    const base = size.mobile ?? size.tablet ?? size.desktop;
    if (!isNum(base)) continue;
    fontSize[name] = [dim(base), { lineHeight: dim(line.mobile ?? line.tablet ?? line.desktop ?? base * 1.3) }];
    classes[name] = responsiveClass('text', size);
  }
  const gutter = valuesFor(measures, (m) => m?.layout?.gutter);
  const container = valuesFor(measures, (m) => m?.layout?.containerWidth);
  const sectionY = valuesFor(measures, (m) => m?.spacing?.sectionPaddingY);
  const gap = valuesFor(measures, (m) => m?.spacing?.gap);
  if (Object.keys(sectionY).length) classes.sectionPaddingY = responsiveClass('py', sectionY);
  if (Object.keys(gap).length) classes.gap = responsiveClass('gap', gap);

  const q = (o) => JSON.stringify(o, null, 2).replace(/"([a-zA-Z_$][\w$]*)":/g, '$1:').replace(/"/g, "'").replace(/\n/g, '\n    ');
  const containerCfg = {
    center: true,
    padding: Object.fromEntries([
      ['DEFAULT', isNum(gutter.mobile) ? dim(gutter.mobile) : '1rem'],
      ...(isNum(gutter.tablet) ? [['tablet', dim(gutter.tablet)]] : []),
      ...(isNum(gutter.desktop) && gutter.desktop !== gutter.tablet ? [['desktop', dim(gutter.desktop)]] : []),
    ]),
    ...(isNum(container.desktop) && { screens: { desktop: dim(container.desktop) } }),
  };
  const config = [
    '// Tailwind responsive config, mobile first. Captured by designlang at 390, 834 and 1440.',
    `// Screens are min-widths: tablet ${tablet}px${screens.tablet.detected ? ' (found by scanning widths)' : ' (device width; no exact boundary found)'}, desktop ${desktop}px${screens.desktop.detected ? ' (found by scanning widths)' : ' (device width; no exact boundary found)'}.`,
    '/** @type {import(\'tailwindcss\').Config} */',
    'module.exports = {',
    '  theme: {',
    `    screens: { tablet: '${tablet}px', desktop: '${desktop}px' },`,
    `    container: ${q(containerCfg)},`,
    '    extend: {',
    `      fontSize: ${q(fontSize).replace(/\n    /g, '\n      ')},`,
    '    },',
    '  },',
    '};',
    '',
    '// Class strings for the type scale and spacing, mobile first:',
    ...Object.entries(classes).map(([k, v]) => `//   ${k}: ${v}`),
    '',
  ].join('\n');

  const cssVar = (name, vals) => {
    const lines = [];
    let last;
    for (const m of MODE_ORDER) {
      const v = vals[m];
      if (!isNum(v) || v === last) continue;
      lines.push({ m, line: `${name}: ${dim(v)};` });
      last = v;
    }
    return lines;
  };
  const vars = [
    ...['h1', 'h2', 'h3', 'body'].flatMap((n) => cssVar(`--dl-${n}`, valuesFor(measures, (m) => m?.type?.[n]?.px))),
    ...cssVar('--dl-gutter', gutter),
    ...cssVar('--dl-section-y', sectionY),
    ...cssVar('--dl-gap', gap),
  ];
  const at = (mode) => vars.filter((v) => v.m === mode).map((v) => `    ${v.line}`).join('\n');
  const css = [
    '/* Tailwind v4: breakpoints and responsive custom properties. */',
    '@theme {',
    `  --breakpoint-tablet: ${tablet}px;`,
    `  --breakpoint-desktop: ${desktop}px;`,
    '}',
    '',
    ':root {',
    at('mobile').replace(/^ {4}/gm, '  '),
    '}',
    ...(at('tablet') ? ['', `@media (min-width: ${tablet}px) {`, '  :root {', at('tablet'), '  }', '}'] : []),
    ...(at('desktop') ? ['', `@media (min-width: ${desktop}px) {`, '  :root {', at('desktop'), '  }', '}'] : []),
    '',
  ].join('\n');

  return { config, css, classes, screens: { tablet, desktop } };
}
