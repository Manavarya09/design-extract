// CSS custom properties mapped to semantic design roles.
//
// extractVariables() only buckets variables by name; this resolves them.
// It follows var() alias chains, understands bare shadcn-style HSL triplets
// ("222 47% 11%"), and maps the names a site (or a design system such as
// shadcn, Radix, Material, GOV.UK, Open Props) uses onto a fixed role
// vocabulary: background, foreground, surface, primary, ... Each role carries
// the winning variable, its resolved colour, the dark-mode value when one was
// captured, and a confidence reflecting how unambiguous the name match was.
//
// Idea taken from Dembrandt's palette `tokens` provenance (which custom
// property declares a given colour); the role map and dark pairing are ours.

import { parseColor, rgbToHex } from '../utils.js';

// Ordered: first match wins per variable. `exact` names are strongest.
const ROLES = [
  { role: 'primary-foreground', re: /(?:^|-)(primary|brand)-(foreground|fg|contrast|on|text)$|on-primary$/ },
  { role: 'secondary-foreground', re: /(?:^|-)secondary-(foreground|fg|contrast|text)$|on-secondary$/ },
  { role: 'accent-foreground', re: /(?:^|-)accent-(foreground|fg|contrast|text)$/ },
  { role: 'destructive-foreground', re: /(?:^|-)(destructive|danger|error)-(foreground|fg|contrast|text)$/ },
  { role: 'card-foreground', re: /(?:^|-)(card|surface)-(foreground|fg|text)$/ },
  { role: 'muted-foreground', re: /(?:^|-)muted-(foreground|fg|text)$|(?:^|-)(text|fg|foreground)-(muted|secondary|subtle|tertiary|dim)$/ },
  { role: 'primary', re: /(?:^|-)(primary|brand)(?:-(?:bg|background|color|default|base|main|500|600|solid))?$/ },
  { role: 'secondary', re: /(?:^|-)secondary(?:-(?:bg|background|color|default|base|main|500))?$/ },
  { role: 'accent', re: /(?:^|-)accent(?:-(?:bg|background|color|default|base|main|500))?$/ },
  { role: 'destructive', re: /(?:^|-)(destructive|danger|error|negative|critical)(?:-(?:bg|background|color|default|base|main|500|600))?$/ },
  { role: 'success', re: /(?:^|-)(success|positive|valid)(?:-(?:bg|background|color|default|base|main|500|600))?$/ },
  { role: 'warning', re: /(?:^|-)(warning|caution)(?:-(?:bg|background|color|default|base|main|500|600))?$/ },
  { role: 'info', re: /(?:^|-)(info|notice)(?:-(?:bg|background|color|default|base|main|500|600))?$/ },
  { role: 'link', re: /(?:^|-)(link|anchor)(?:-(?:color|default|base))?$/ },
  { role: 'ring', re: /(?:^|-)(ring|focus|focus-ring|outline)(?:-color)?$/ },
  { role: 'border', re: /(?:^|-)(border|divider|separator|stroke|hairline)(?:-(?:color|default|base|subtle))?$/ },
  { role: 'input', re: /(?:^|-)input(?:-(?:border|bg|background|color))?$/ },
  { role: 'muted', re: /(?:^|-)muted(?:-(?:bg|background|color))?$/ },
  { role: 'card', re: /(?:^|-)(card|surface|panel|elevated)(?:-(?:bg|background|color|default))?$/ },
  { role: 'popover', re: /(?:^|-)(popover|dropdown|overlay)(?:-(?:bg|background|color))?$/ },
  { role: 'background', re: /(?:^|-)(background|bg|canvas|page|body)(?:-(?:color|default|base|primary|page))?$/ },
  { role: 'foreground', re: /(?:^|-)(foreground|fg|text|ink|body-text|content)(?:-(?:color|default|base|primary))?$/ },
];

const COLOR_HINT = /color|colour|bg|background|foreground|fg|primary|secondary|accent|muted|border|ring|destructive|danger|card|popover|surface|text|brand|link|input|success|warning|error|info|canvas|ink/;

function stripPrefix(name) {
  let n = name.replace(/^--/, '').toLowerCase();
  // design-system namespace + "color": --hds-color-*, --ds-colors-*, --md-sys-color-*
  n = n.replace(/^(?:[a-z0-9]{1,8}-)?(?:sys-)?(?:color|colors|clr|colour)-+/, '');
  n = n.replace(/^(?:tw|theme|radix|chakra-colors|mantine-color|pf-global)-+/, '');
  // neutral tier words ("util-brand-600", "semantic-primary") do not change the role
  let prev;
  do { prev = n; n = n.replace(/^(?:util|utility|base|core|global|semantic|sys|system|ref|alias|token|tokens|default|main|app|site|ui)-+/, ''); } while (n !== prev);
  return n;
}

// shadcn stores "222.2 47.4% 11.2%" with no function wrapper.
function asColorValue(raw) {
  const v = String(raw || '').trim();
  if (/^[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/.test(v)) return `hsl(${v})`;
  return v;
}

export function resolveVar(value, vars, depth = 0) {
  const v = String(value ?? '').trim();
  const m = v.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/);
  if (m) {
    if (depth > 6) return null;
    if (vars[m[1]] !== undefined) return resolveVar(vars[m[1]], vars, depth + 1);
    return m[2] ? resolveVar(m[2], vars, depth + 1) : null;
  }
  // hsl(var(--x)) / hsl(var(--x) / 0.5) wrappers
  const wrap = v.match(/^(hsla?|rgba?|oklch|oklab)\(\s*var\(\s*(--[\w-]+)\s*\)\s*(\/\s*[\d.%]+)?\s*\)$/i);
  if (wrap && depth <= 6 && vars[wrap[2]] !== undefined) {
    const inner = resolveVar(vars[wrap[2]], vars, depth + 1);
    if (inner && !/^[a-z-]+\(/i.test(inner)) return `${wrap[1]}(${inner}${wrap[3] ? ` ${wrap[3]}` : ''})`;
    return inner;
  }
  return v;
}

function toHex(raw, vars) {
  const resolved = resolveVar(asColorValue(raw), vars);
  if (!resolved) return null;
  const parsed = parseColor(asColorValue(resolved));
  if (!parsed || parsed.a === 0) return null;
  return rgbToHex(parsed);
}

function matchRole(name) {
  const bare = stripPrefix(name);
  for (const r of ROLES) {
    const m = r.re.exec(bare);
    // The role must lead the name: --button-ui-bg is a button's background,
    // not the page background; --accent-charm-bg is not a generic "bg".
    if (m && m.index === 0) {
      // A name that IS the role (primary, border, ...) is unambiguous; a name
      // that merely ends in it (--chart-1-primary) is a weaker claim.
      const exact = m[0] === bare && !/-\d{3}$/.test(bare);
      return { role: r.role, exact };
    }
  }
  return null;
}

/**
 * @param {Record<string,string>} cssVariables light (default) variables
 * @param {{ dark?: Record<string,string> }} [opts] variables captured under dark mode
 */
export function extractSemanticVars(cssVariables = {}, { dark } = {}) {
  const roles = {};
  const unmapped = [];
  const darkVars = dark || {};

  for (const [name, raw] of Object.entries(cssVariables)) {
    if (!COLOR_HINT.test(name.toLowerCase())) continue;
    const hex = toHex(raw, cssVariables);
    if (!hex) continue;
    const hit = matchRole(name);
    if (!hit) { unmapped.push({ name, hex }); continue; }

    const aliasOf = (String(raw).match(/var\(\s*(--[\w-]+)/) || [])[1] || null;
    // Prefer an exact name, then a shorter (less specific) name; keep losers as alternates.
    const confidence = Math.round((hit.exact ? 0.9 : 0.55) * (aliasOf ? 1 : 1) * 100) / 100;
    const darkRaw = darkVars[name];
    const darkHex = darkRaw !== undefined ? toHex(darkRaw, { ...cssVariables, ...darkVars }) : null;
    const entry = { variable: name, hex, ...(aliasOf ? { aliasOf } : {}), ...(darkHex && darkHex !== hex ? { dark: darkHex } : {}), confidence };

    const cur = roles[hit.role];
    if (!cur) { roles[hit.role] = { ...entry, alternates: [] }; continue; }
    const better = confidence > cur.confidence
      || (confidence === cur.confidence && name.length < cur.variable.length);
    if (better) {
      const { alternates, ...prev } = cur;
      roles[hit.role] = { ...entry, alternates: [...alternates, { variable: prev.variable, hex: prev.hex }] };
    } else {
      cur.alternates.push({ variable: name, hex });
    }
  }

  for (const entry of Object.values(roles)) entry.alternates = entry.alternates.slice(0, 4);

  // Non-colour roles worth surfacing: radius and font families the site names.
  const scalars = {};
  for (const [name, raw] of Object.entries(cssVariables)) {
    const bare = stripPrefix(name);
    if (/^(radius|rounded|radius-(md|default|base))$/.test(bare)) scalars.radius = scalars.radius || { variable: name, value: String(raw).trim() };
    else if (/^(font-sans|font-body|font-family|font-base|font-primary)$/.test(bare)) scalars.fontSans = scalars.fontSans || { variable: name, value: String(raw).trim() };
    else if (/^(font-heading|font-display|font-serif-display)$/.test(bare)) scalars.fontHeading = scalars.fontHeading || { variable: name, value: String(raw).trim() };
    else if (/^(font-mono|font-code)$/.test(bare)) scalars.fontMono = scalars.fontMono || { variable: name, value: String(raw).trim() };
  }

  const found = Object.keys(roles);
  return {
    roles,
    scalars,
    unmapped: unmapped.slice(0, 30),
    coverage: {
      roles: found.length,
      hasDarkPairs: found.some((r) => roles[r].dark),
      // shadcn / Radix style systems define most of the core roles
      systemLike: ['background', 'foreground', 'primary', 'border'].every((r) => roles[r]),
    },
  };
}
