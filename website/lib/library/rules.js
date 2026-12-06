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
