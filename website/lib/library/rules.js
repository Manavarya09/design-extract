// The rules every component file in the library keeps, as one function, so
// the tests and scripts/check-ui.mjs apply the same ones.

export function lintSource(src) {
  const problems = [];
  if (/#[0-9a-fA-F]{3,8}\b(?!["a-z-])/.test(src)) problems.push('has a literal colour');
  if (/\b(?:bg|text|border|fill|stroke|outline|ring|shadow|from|to|via|decoration)-(?:white|black|(?:gray|slate|zinc|neutral|stone|red|orange|yellow|lime|emerald|teal|cyan|sky|blue|green|amber|violet|indigo|purple|pink|rose)-\d+)/.test(src)) problems.push('uses a fixed palette colour');
  // The accent is only ever a fill with its own ink on top: as text on the
  // page it fails contrast for brands such as PostHog.
  if (/\btext-primary(?!-foreground)/.test(src)) problems.push('sets text in the accent');
  if (/\bdark:/.test(src)) problems.push('has a dark: variant; the theme decides');
  // Colours the fitted themes do not carry.
  if (/\b(?:bg|text|border|ring|outline|fill|stroke)-(?:destructive|chart-\d|sidebar)/.test(src)) problems.push('uses a colour the fitted themes do not set (destructive, chart-n, sidebar)');
  for (const line of src.split('\n')) {
    if ((/\btransition-/.test(line) || /(^|[\s"'`])transition([\s"'`]|$)/.test(line)) && !/motion-reduce:transition-none/.test(line)) problems.push(`animates without motion-reduce:transition-none on the same line: ${line.trim().slice(0, 70)}`);
    for (const m of line.matchAll(/(\S*)animate-[a-z-]+/g)) if (!/motion-safe:$/.test(m[1])) problems.push(`runs an animation outside motion-safe: ${m[0]}`);
  }
  return problems;
}

// The extra rules an effect keeps. `src` is the effect's file.
export function lintEffect(src) {
  const problems = lintSource(src);
  if (!src.startsWith('"use client"')) problems.push('must start with "use client"');
  // Either ours alone, or adapted from an MIT library with its notice kept.
  const head = src.split('\n').slice(0, 40).join('\n');
  const adapted = /Adapted from /.test(head);
  if (!adapted && !/no third-party code/.test(head)) problems.push('the header comment must say "no third-party code", or "Adapted from <library>" with its MIT notice');
  if (adapted && !(/Copyright \(c\)/.test(head) && /Permission is hereby granted, free of charge/.test(head) && /THE SOFTWARE IS PROVIDED "AS IS"/.test(head))) problems.push('an adapted file must keep the copyright line and the full MIT permission notice in its header');
  if (adapted && !/Changes:/.test(head)) problems.push('an adapted file must say what was changed ("Changes: ...")');
  if (/react-?bits|aceternity|hover\.dev|21st\.dev|tailwind ?plus|catalyst/i.test(src)) problems.push('mentions a library nothing may be taken from');
  if (/\b(?:rgb|hsl|oklch|oklab)a?\(\s*[\d.]/.test(src)) problems.push('has a literal colour function; take colours from the theme');
  if (/<canvas\b/.test(src) && !/<canvas[^>]*aria-hidden="true"/s.test(src)) problems.push('a canvas must be aria-hidden="true"');
  for (const m of src.matchAll(/from "([^"]+)"/g)) if (!['react', '@/lib/utils', './lib/fx', 'motion/react'].includes(m[1])) problems.push(`imports ${m[1]}; only react, @/lib/utils, ./lib/fx and motion/react are allowed`);
  if (!/useReducedMotion|prefersReducedMotion|useCanvas|useShader|motion-safe:|motion-reduce:/.test(src)) problems.push('does nothing about reduced motion');
  if (/\bsetInterval\(/.test(src) && !/clearInterval\(/.test(src)) problems.push('starts an interval and never clears it');
  if (/addEventListener\(/.test(src) && !/removeEventListener\(/.test(src)) problems.push('adds a listener and never removes it');
  if (/requestAnimationFrame\(/.test(src) && !/cancelAnimationFrame\(/.test(src)) problems.push('starts a frame loop and never cancels it');
  return problems;
}
