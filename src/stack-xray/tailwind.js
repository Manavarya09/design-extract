// Tailwind CSS analyzer: version and config hints from class patterns and CSS.
//
// A banner comment gives an exact version and wins (see signatures.json). When
// there is none, the utilities themselves date the build: `size-4` only exists
// from 3.4, `shadow-xs` and `bg-linear-to-r` only from 4.0. That gives a floor
// ("3.4+"), never an invented exact number.

// Matched against CSS text by the crawler so the snippets reach detectStack().
export const TAILWIND_CSS_PROBES = [
  /\.dark\s+\.dark\\:/,
  /prefers-color-scheme:\s*dark\)\s*\{\s*\.dark\\:/,
  /:is\(\.dark \*\)/,
  /@custom-variant\s+dark/,
  /@layer\s+[a-z][a-z, \t-]*[;{]/,
  /\.prose\b/,
  /\.form-(?:input|select|checkbox)\b/,
  /@container\b/,
];

const DEFAULT_PALETTE = new Set([
  'slate', 'gray', 'zinc', 'neutral', 'stone', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald',
  'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose',
]);

const UTILITY = /^(?:flex|grid|block|inline|inline-flex|inline-block|hidden|relative|absolute|fixed|sticky|truncate|sr-only|container|items-(?:start|center|end|baseline|stretch)|justify-(?:start|center|end|between|around|evenly)|gap(?:-[xy])?-\d+(?:\.\d+)?|p[xytrblse]?-(?:\d+(?:\.\d+)?|px)|-?m[xytrblse]?-(?:\d+(?:\.\d+)?|auto|px)|space-[xy]-\d+|w-(?:\d+|full|screen|auto|fit|min|max|\d+\/\d+)|h-(?:\d+|full|screen|auto|fit|min|max)|size-\d+|min-h-\w+|max-w-\w+|text-(?:xs|sm|base|lg|xl|[2-9]xl)|font-(?:thin|light|normal|medium|semibold|bold|extrabold|black|sans|serif|mono)|leading-\w+|tracking-\w+|rounded(?:-[a-z0-9]+)*|border(?:-[a-z0-9]+)*|shadow(?:-[a-z0-9]+)?|bg-(?:[a-z]+-\d{2,3}|white|black|transparent|gradient-to-\w+)|text-(?:[a-z]+-\d{2,3}|white|black)|grid-cols-\d+|col-span-\d+|transition(?:-\w+)?|duration-\d+|ease-\w+|opacity-\d+|z-\d+|overflow-[a-z-]+|object-\w+|cursor-\w+|underline|uppercase|capitalize|antialiased)$/;

const SEMANTIC = /^(?:bg|text|border|ring|fill|stroke)-(background|foreground|primary|secondary|muted|accent|card|popover|border|input|ring|destructive)(?:-foreground)?(?:\/\d+)?$/;
const SHADED = /^(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|accent|divide|caret)-([a-z][a-z-]*?)-(?:50|100|200|300|400|500|600|700|800|900|950)(?:\/\d+)?$/;

// Utilities that date a build. Order: newest first.
const FEATURES = [
  { floor: '4.1', label: 'text-shadow / mask utilities (4.1)', re: /^(?:text-shadow-(?:2xs|xs|sm|md|lg)|mask-(?:linear|radial|conic|[trblxy])-)/ },
  { floor: '4.0', label: 'v4 utility names (bg-linear-*, shadow-xs, outline-hidden)', re: /^(?:bg-linear-|bg-radial|bg-conic|shadow-xs$|rounded-xs$|blur-xs$|drop-shadow-xs$|outline-hidden$|inset-shadow-|inset-ring-)/ },
  { floor: '4.0', label: 'v4 arbitrary-variable syntax (bg-(--x))', re: /^[a-z-]+-\(--[\w-]+\)$/ },
  { floor: '3.4', label: 'size-*, text-balance/pretty, dvh heights, has-[], subgrid (3.4)', re: /^(?:size-\d|text-balance$|text-pretty$|(?:min-|max-)?h-(?:dvh|svh|lvh)$|grid-cols-subgrid$|\*:)/ },
  { floor: '3.4', label: 'has-[...] variant (3.4)', re: /(?:^|:)has-\[/ },
  { floor: '3.3', label: 'logical padding/margin (ps-, me-, 3.3)', re: /^-?(?:ps|pe|ms|me)-\d/ },
  { floor: '3.2', label: 'group/peer names, supports-[], data-[], aria-[] (3.2)', re: /^(?:group\/|peer\/|supports-\[|min-\[|max-\[)|(?:^|:)(?:data|aria)-\[/ },
];

function variantsOf(token) {
  const parts = token.split(/:(?![^\[]*\])/);
  return parts.slice(0, -1);
}
function baseOf(token) {
  const parts = token.split(/:(?![^\[]*\])/);
  return parts[parts.length - 1].replace(/^!/, '');
}

function compareFloor(a, b) {
  const [a1, a2] = a.split('.').map(Number);
  const [b1, b2] = b.split('.').map(Number);
  return a1 - b1 || a2 - b2;
}

export function analyzeTailwind(sig) {
  const tokens = sig.tokens;
  const hits = [];
  const extras = {};
  if (!tokens.length && !sig.css) return { hits, version: null, extras };

  const utilities = [], variantCount = new Map();
  let arbitrary = 0;
  for (const t of tokens) {
    const base = baseOf(t);
    if (UTILITY.test(base)) utilities.push(t);
    for (const v of variantsOf(t)) variantCount.set(v, (variantCount.get(v) || 0) + 1);
    if (/-\[[^\]]+\]/.test(base)) arbitrary++;
  }
  const density = tokens.length ? utilities.length / tokens.length : 0;
  const variantNames = [...variantCount.keys()].filter((v) => /^(?:sm|md|lg|xl|2xl|dark|hover|focus|group-hover|focus-visible|disabled|first|last|odd|even|motion-reduce|print|peer-\w+|group-\w+)$/.test(v));

  if (utilities.length >= 12 && density >= 0.12) {
    const weight = variantNames.length >= 2 ? 0.85 : 0.7;
    hits.push({
      type: 'class',
      detail: `${utilities.length} Tailwind utility classes (${Math.round(density * 100)}% of ${tokens.length} class tokens), e.g. ${utilities.slice(0, 3).join(', ')}`,
      weight,
    });
  } else if (utilities.length >= 6 && variantNames.length >= 2) {
    // A handful of utility-shaped names is common in hand-written CSS (sm:flex-row,
    // ps-0). On its own it stays under the threshold; Tailwind's CSS (--tw-*
    // properties, its banner, its layers) is what confirms it.
    hits.push({ type: 'class', detail: `${utilities.length} utility-style classes with responsive/state variants`, weight: 0.4 });
  }
  if (!hits.length && !/--tw-|tailwind/i.test(sig.css)) return { hits, version: null, extras };

  // Version floor from features.
  let version = null;
  const evidenceFeatures = [];
  let floor = null;
  for (const f of FEATURES) {
    const found = tokens.find((t) => f.re.test(baseOf(t)) || f.re.test(t));
    if (!found) continue;
    evidenceFeatures.push(`${f.label}: ${found}`);
    if (!floor || compareFloor(f.floor, floor) > 0) floor = f.floor;
  }
  const hasV4Css = /@layer\s+theme\s*,|@property\s+--tw-/.test(sig.css);
  const hasV3Css = /\*,\s*::?before,\s*::?after\s*\{[^}]*--tw-/.test(sig.css);
  if (hasV4Css && (!floor || compareFloor(floor, '4.0') < 0)) floor = '4.0';
  if (floor) {
    version = { value: `${floor}+`, kind: 'floor', weight: 0.6 };
    for (const e of evidenceFeatures.slice(0, 2)) hits.push({ type: 'class', detail: e, weight: 0.05 });
  } else if (hasV3Css) {
    version = { value: '3.x', kind: 'major', weight: 0.5 };
  }

  // Config hints.
  const hints = {};
  const hasDarkVariant = variantCount.has('dark');
  if (hasDarkVariant) {
    if (/\.dark\s+\.dark\\:|:is\(\.dark \*\)|@custom-variant\s+dark/.test(sig.css)) hints.darkMode = 'class';
    else if (/prefers-color-scheme:\s*dark\)\s*\{\s*\.dark\\:/.test(sig.css)) hints.darkMode = 'media';
    else hints.darkMode = 'used';
  }
  const prefixed = tokens.filter((t) => /^tw-[a-z]/.test(t)).length;
  if (prefixed >= 5) hints.prefix = 'tw-';
  const custom = new Set();
  for (const t of tokens) {
    const m = SHADED.exec(baseOf(t));
    if (m && !DEFAULT_PALETTE.has(m[1])) custom.add(m[1]);
  }
  if (custom.size) hints.customColors = [...custom].slice(0, 8);
  const semantic = new Set();
  for (const t of tokens) {
    const m = SEMANTIC.exec(baseOf(t));
    if (m) semantic.add(m[1]);
  }
  if (semantic.size >= 3) hints.semanticColors = [...semantic].slice(0, 12);
  if (arbitrary) hints.arbitraryValues = arbitrary;
  const plugins = [];
  if (tokens.some((t) => t === 'prose' || t.startsWith('prose-')) && /\.prose\b/.test(sig.css || '.prose')) plugins.push('typography');
  if (/\.form-(?:input|select|checkbox)\b/.test(sig.css) || tokens.some((t) => /^form-(?:input|select|checkbox|textarea)$/.test(t))) plugins.push('forms');
  if (tokens.some((t) => t === '@container' || /^@(?:xs|sm|md|lg|xl)[:/]/.test(t)) || /@container\b/.test(sig.css)) plugins.push('container-queries');
  if (plugins.length) hints.plugins = plugins;
  const layer = /@layer\s+([a-z][a-z, \t-]*)\s*;/.exec(sig.css);
  if (layer) hints.layers = layer[1].split(',').map((s) => s.trim()).filter(Boolean);
  hints.utilityClasses = utilities.length;
  if (variantNames.length) hints.variants = variantNames.slice(0, 10);

  Object.assign(extras, { config: hints });
  return { hits, version, extras };
}
