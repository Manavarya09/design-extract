// Turns a fitBrand() result into a complete theme for the Website pack: the
// shadcn/ui colour variables, corners, heading size, weight and letter
// spacing, small-heading weight, body size and borders. The output is a
// shadcn registry theme item and a plain CSS block; both carry the same
// values. Every colour is checked against the reading it came from, and every
// pair of colours the sections put together is measured.

import { contrast, readColours } from './fit.js';

const rem = (px) => `${Math.round((px / 16) * 10000) / 10000}rem`;
const r1 = (n) => Math.round(n * 100) / 100;

// Free faces the pack can name. The site's own face when it is free to use,
// otherwise a stand-in of the same kind (fit.fontNote says which).
export const FONTS = {
  inter: { family: "'Inter Variable', 'Inter', ui-sans-serif, system-ui, sans-serif", google: 'Inter', pkg: '@fontsource-variable/inter' },
  plex: { family: "'IBM Plex Sans', ui-sans-serif, system-ui, sans-serif", google: 'IBM Plex Sans', pkg: '@fontsource/ibm-plex-sans' },
  system: { family: 'ui-sans-serif, system-ui, sans-serif', google: null, pkg: null },
};

// Which pairs the sections draw, and the ratio each must reach. Text pairs
// follow WCAG 2 AA (4.5:1); the field edge and the focus ring are non-text
// (3:1). The section sources are checked to use only these pairs.
export const PAIRS = [
  ['Text on the page', 'foreground', 'background', 4.5],
  ['Text on a panel', 'card-foreground', 'card', 4.5],
  ['Small text on the page', 'muted-foreground', 'background', 4.5],
  ['Small text on a panel', 'muted-foreground', 'card', 4.5],
  ['Button label', 'primary-foreground', 'primary', 4.5],
  ['Text on an inverted band', 'background', 'foreground', 4.5],
  ['Form field edge', 'input', 'background', 3],
  ['Focus ring', 'ring', 'background', 3],
];

export function themeFor(fit, brand) {
  const c = fit.colours;
  const p = fit.parts;
  const colours = {
    background: c.page, foreground: c.text,
    card: c.panel, 'card-foreground': c.text,
    popover: c.panel, 'popover-foreground': c.text,
    primary: c.accent, 'primary-foreground': p.onAccentRead,
    secondary: c.panel, 'secondary-foreground': c.text,
    muted: c.panel, 'muted-foreground': p.mutedText,
    accent: c.panel, 'accent-foreground': c.text,
    border: p.border, input: p.field, ring: p.ring,
  };
  const seen = readColours(brand);
  for (const [name, hex] of Object.entries(colours)) {
    if (!seen.has(String(hex).toLowerCase())) throw new Error(`${fit.key}: ${name} ${hex} is not in the reading`);
  }
  const checks = PAIRS.map(([label, fg, bg, min]) => {
    const ratio = r1(contrast(colours[fg], colours[bg]));
    return { label, fg: colours[fg], bg: colours[bg], ratio, min, pass: ratio >= min };
  });
  const failed = checks.filter((k) => !k.pass);
  if (failed.length) throw new Error(`${fit.key}: ${failed.map((k) => `${k.label} ${k.ratio}:1 (needs ${k.min}:1)`).join('; ')}`);

  const shape = {
    radius: rem(fit.radii.card),
    'button-radius': `${fit.radii.button}px`,
    'card-radius': `${fit.radii.card}px`,
    'heading-size': rem(Math.min(fit.heading.px, 72)),
    'heading-weight': String(fit.heading.weight),
    'heading-tracking': `${fit.heading.tracking}em`,
    'subheading-weight': String(fit.subheading.weight),
    'body-size': rem(Math.min(fit.bodyPx, 17)),
  };
  const font = FONTS[fit.font] || FONTS.system;
  return { key: fit.key, name: fit.name, host: fit.host, readAt: fit.readAt, font, fontNote: fit.fontNote, colours, shape, vars: { ...colours, ...shape }, checks };
}

// The theme as a shadcn registry item. A fitting has one colour scheme, the
// site's own, so the same values go to :root and .dark; the brand does not
// half-revert when a project toggles dark mode.
export function themeItem(theme) {
  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: `theme-${theme.key}`,
    type: 'registry:theme',
    title: `${theme.name} fitting`,
    description: `Website pack theme read from ${theme.host}: colours, corners, heading and body type, borders.`,
    cssVars: { theme: { 'font-sans': theme.font.family }, light: theme.vars, dark: theme.vars },
    docs: `Fitted to ${theme.host}. Font: ${theme.fontNote}.${theme.font.pkg ? ` Load it yourself, for example with next/font or ${theme.font.pkg}.` : ''}`,
    meta: { host: theme.host, readAt: theme.readAt, checks: theme.checks },
  };
}

// The same theme as CSS, under any selector.
export function themeCss(theme, selector = ':root') {
  const lines = Object.entries(theme.vars).map(([k, v]) => `  --${k}: ${v};`);
  return `${selector} {\n${lines.join('\n')}\n  --font-sans: ${theme.font.family};\n}`;
}

// The type and corner tokens every section uses, as Tailwind theme variables.
// The two weights carry "pack" in their names because shadcn/ui's own theme
// already defines --font-heading as a font family, and font-heading would
// resolve to that instead.
// Each falls back to the stock shadcn look, so a section installed without a
// fitting still renders; a fitting only sets the variables on the right.
export const PACK_TOKENS = {
  'text-display': 'clamp(2.25rem, 1.35rem + 4.2vw, var(--heading-size, 3rem))',
  'text-display--line-height': '1.05',
  'text-title': 'clamp(1.75rem, 1.3rem + 1.9vw, calc(var(--heading-size, 3rem) * 0.62))',
  'text-title--line-height': '1.12',
  'text-body': 'var(--body-size, 1rem)',
  'text-body--line-height': '1.6',
  'font-weight-pack-display': 'var(--heading-weight, 700)',
  'font-weight-pack-heading': 'var(--subheading-weight, 600)',
  'tracking-display': 'var(--heading-tracking, -0.025em)',
  'radius-button': 'var(--button-radius, calc(var(--radius) - 2px))',
  'radius-card': 'var(--card-radius, var(--radius))',
  // Motion. Sections only ever use these behind motion-safe:, so nothing
  // moves for people who ask for reduced motion.
  'animate-pack-rise': 'pack-rise 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both',
  'animate-pack-marquee': 'pack-marquee var(--marquee-duration, 40s) linear infinite',
  'animate-pack-marquee-y': 'pack-marquee-y var(--marquee-duration, 40s) linear infinite',
  'animate-pack-grow': 'pack-grow 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) both',
};

// The keyframes those animations name, in the shape shadcn's registry `css`
// field takes. A marquee track holds its items twice and moves by one copy.
export const PACK_KEYFRAMES = {
  '@keyframes pack-rise': { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
  '@keyframes pack-marquee': { to: { transform: 'translateX(calc(-100% - var(--marquee-gap, 2rem)))' } },
  '@keyframes pack-marquee-y': { to: { transform: 'translateY(calc(-100% - var(--marquee-gap, 1rem)))' } },
  '@keyframes pack-grow': { from: { transform: 'scaleY(0)' }, to: { transform: 'scaleY(1)' } },
};

export const keyframesCss = (frames = PACK_KEYFRAMES) =>
  Object.entries(frames).map(([name, steps]) => `${name} { ${Object.entries(steps).map(([at, props]) => `${at} { ${Object.entries(props).map(([k, v]) => `${k}: ${v};`).join(' ')} }`).join(' ')} }`).join('\n');
