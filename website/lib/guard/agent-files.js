// The brand as instructions for coding agents: the get_rules Markdown, and the
// files people drop into a repo (AGENTS.md, .cursor/rules/brand.mdc, a
// CLAUDE.md section). Templates over validated rule fields only.

import { varFor } from './rules.js';

const code = (s) => `\`${String(s).replace(/`/g, "'")}\``;
const MAX = 60_000;

export function renderRulesMarkdown(rules, { strictness = 'warn' } = {}) {
  const L = [];
  L.push(`# Brand rules${rules.source.host ? `: ${rules.source.host}` : ''}`, '');
  L.push('Build UI only from these values. Prefer the CSS variable over the literal. Do not invent colours, sizes or fonts.', '');
  if (rules.palette.length) {
    L.push('## Colours', '');
    rules.palette.forEach((c, i) => L.push(`- ${c.role ? `${c.role}: ` : ''}${code(`var(${varFor(c, i)})`)} = ${code(c.hex)}`));
    L.push('');
  }
  const fam = rules.typography.families;
  if (fam.length || rules.typography.sizes.length) {
    L.push('## Type', '');
    fam.forEach((f, i) => L.push(`- ${f.role ? `${f.role}: ` : ''}${code(f.family)} via ${code(`var(${f.cssVar || `--font-${f.role || i + 1}`})`)}`));
    if (rules.typography.sizes.length) L.push(`- Font sizes (px): ${rules.typography.sizes.map((e) => e.px).join(', ')}`);
    L.push('');
  }
  const scales = [['Spacing (px)', rules.spacing, 'px'], ['Radii (px)', rules.radii, 'px'], ['Durations (ms)', rules.durations, 'ms']].filter(([, a]) => a.length);
  if (scales.length) {
    L.push('## Scales', '', 'Use only these steps. Do not use values in between.', '');
    for (const [label, arr, key] of scales) L.push(`- ${label}: ${arr.map((e) => (e.cssVar ? `${e[key]} (${code(`var(${e.cssVar})`)})` : e[key])).join(', ')}`);
    L.push('');
  }
  if (rules.banned.length) {
    L.push('## Banned', '', 'Never use these, even if they look close to the brand:', '');
    for (const b of rules.banned) L.push(`- ${code(b.value)}${b.reason ? `: ${b.reason}` : ''}`);
    L.push('');
  }
  const logo = rules.logo;
  if (logo && (logo.clearSpace || logo.notes.length || logo.colors.length)) {
    L.push('## Logo', '');
    L.push(`- Minimum width: ${logo.minWidthPx}px`);
    if (logo.clearSpace) L.push(`- ${logo.clearSpace}`);
    if (logo.colors.length) L.push(`- Allowed logo colours: ${logo.colors.map(code).join(', ')}`);
    for (const n of logo.notes) L.push(`- ${n}`);
    L.push('');
  }
  L.push('## Checking', '');
  L.push(`- Pull requests are checked against these rules (${strictness === 'block' ? 'off-brand errors block the merge' : 'findings are warnings'}).`);
  L.push('- With the designlang MCP server connected, call `check_snippet` on UI code and apply its `fixedCode` before finishing.');
  return L.join('\n').slice(0, MAX);
}

export const AGENT_FILES = {
  agents: { filename: 'AGENTS.md', label: 'AGENTS.md (Codex, Copilot, most agents)' },
  cursor: { filename: 'brand.mdc', path: '.cursor/rules/brand.mdc', label: '.cursor/rules/brand.mdc (Cursor)' },
  claude: { filename: 'CLAUDE.md', label: 'CLAUDE.md section (Claude Code)' },
};

export function renderAgentFile(rules, kind, { strictness = 'warn', mcpUrl = '' } = {}) {
  const body = renderRulesMarkdown(rules, { strictness }).replace(/^# /, '## ').replace(/\n## /g, '\n### ');
  const mcp = mcpUrl ? `\nThe brand is also served live over MCP at ${mcpUrl} (tools: get_brand, get_tokens, check_snippet, suggest_component, get_rules). Prefer it when connected: it is always current.\n` : '';
  const begin = '<!-- designlang:brand-guard:start -->';
  const end = '<!-- designlang:brand-guard:end -->';
  if (kind === 'cursor') {
    return [
      '---',
      'description: Brand rules for UI code. Apply when writing or editing styles, components or markup.',
      'globs: ["**/*.{css,scss,less,html,jsx,tsx,vue,svelte,astro}"]',
      'alwaysApply: false',
      '---',
      '',
      body,
      mcp,
    ].join('\n');
  }
  // AGENTS.md and CLAUDE.md: a marked section, so it can be replaced on the next download.
  return [begin, body, mcp, end, ''].join('\n');
}
