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

// The rules a motion keeps. `src` is the motion's file (or the kit, or a demo
// with demo: true). A motion animates on purpose, so the line-by-line
// motion-reduce rule of the components does not apply; instead the file must
// handle reduced motion somewhere, and everything timed goes through the kit
// so that slow motion reaches it.
export function lintMotion(src, { demo = false, kit = false } = {}) {
  const problems = lintSource(src).filter((p) => !/^animates without|^runs an animation outside/.test(p));
  if (!demo && !src.startsWith('"use client"')) problems.push('must start with "use client"');
  if (!demo) {
    const head = src.split('\n').slice(0, 40).join('\n');
    const adapted = /Adapted from /.test(head);
    if (!adapted && !/no third-party code/.test(head)) problems.push('the header comment must say "no third-party code", or "Adapted from <library>" with its notice');
    if (adapted && !(/Copyright/.test(head) && (/Permission is hereby granted, free of charge/.test(head) || /Licensed under the Apache License/.test(head)))) problems.push('an adapted file must keep the copyright line and the licence notice in its header');
    if (adapted && !/Changes:/.test(head)) problems.push('an adapted file must say what was changed ("Changes: ...")');
    if (!kit && !/useReducedMotion|prefersReducedMotion|motion-reduce:|prefers-reduced-motion|animation-timeline|usePresence|useFlip|useSpring|createSpring|\bflip\(/.test(src)) problems.push('does nothing about reduced motion');
  }
  if (/react-?bits|aceternity|hover\.dev|21st\.dev|tailwind ?plus|catalyst|animate-ui|gsap|animate\.css|easings\.net/i.test(src)) problems.push('mentions a library nothing may be taken from');
  if (/\b(?:rgb|hsl|oklch|oklab)a?\(\s*[\d.]/.test(src)) problems.push('has a literal colour function; take colours from the theme');
  if (/\u2014/.test(src)) problems.push('has an em dash');
  const allowed = demo ? /^(?:react|@\/lib\/utils|\.\.\/[\w-]+|\.\/_\w+|\.\.\/\.\.\/preview\/photos|\.\.\/lib\/motion|\.\.\/\.\.\/preview\/motion-host)$/ : /^(?:react|@\/lib\/utils|\.\/lib\/motion)$/;
  for (const m of src.matchAll(/from "([^"]+)"/g)) if (!(kit ? m[1] === 'react' : allowed.test(m[1]))) problems.push(`imports ${m[1]}; a motion uses only react, @/lib/utils and ./lib/motion`);
  if (/\btransition-all\b|transition:\s*all\b/.test(src)) problems.push('transitions every property (transition-all); name the ones that move');
  if (!kit) {
    // Timed things go through the kit, or slow motion would not reach them.
    if (/\b(?:setTimeout|setInterval|requestAnimationFrame)\(/.test(src)) problems.push('starts its own timer or frame loop; use after(), every(), onFrame() or a spring from ./lib/motion');
    if (/\.animate\(/.test(src)) problems.push('calls element.animate() itself; use animate() from ./lib/motion');
  }
  if (/addEventListener\(/.test(src) && !/removeEventListener\(/.test(src)) problems.push('adds a listener and never removes it');
  if (/requestAnimationFrame\(/.test(src) && !/cancelAnimationFrame\(/.test(src)) problems.push('starts a frame loop and never cancels it');
  if (/autoFocus|\bautofocus\b/.test(src)) problems.push('uses autofocus; focus moves only when a person acts');
  return problems;
}
