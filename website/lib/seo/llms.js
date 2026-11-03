// Builds /llms.txt from the same data the site renders, so the product facts
// an AI answer engine quotes match the pages. Every claim comes from a file
// in the repo: the plan copy and allowances (lib/plan.js PLANS, JOB_LIMITS),
// the paid jobs (lib/marketing/jobs.js), the benchmark (lib/marketing/
// compare.js BENCH), the guides, docs, features and the measured brands.
// Run by scripts/gen-seo-files.mjs.

const SITE = 'https://designlang.app';

// Used only when lib/marketing/jobs.js is not in the checkout.
export const FALLBACK_JOBS = [
  { key: 'retheme', name: 'Re-theme', title: 'Your app in any site’s design', href: '/retheme', pitch: 'Paste a URL and connect your repo. You get a pull request that re-themes your real app in that site’s design.', features: [], tools: [] },
  { key: 'guard', name: 'Brand Guard', title: 'Your AI can’t go off-brand', href: '/guard', pitch: 'Brand rules served to Cursor and Claude over MCP while they code, a check on every pull request, and drift tracking on the live site.', features: [], tools: [] },
  { key: 'intel', name: 'Competitor intel', title: 'Know the moment a competitor changes', href: '/intel', pitch: 'Watch competitors’ key pages and get an alert when pricing, branding or a launch changes, plus a weekly design brief.', features: [], tools: [] },
];

const n = (v) => Number(v).toLocaleString('en-US');

// The monthly allowances of the three jobs, as one phrase.
export function allowance(l) {
  return `each month ${n(l.rethemes)} re-theme pull requests, ${n(l.prChecks)} pull request checks and ${n(l.competitors)} competitors watched`;
}

const INSTALL = [
  '```bash',
  'npx designlang stripe.com               # extract everything for stripe.com',
  'npx designlang stripe.com --framework shadcn   # add a shadcn/ui theme',
  'npx designlang brand stripe.com --pdf   # a brand-book PDF',
  'npx designlang mcp                      # stdio MCP server for Claude Code, Cursor and Windsurf',
  'npx designlang check src --tokens design-extract-output/stripe-com-design-tokens.json   # lint code against tokens',
  'npx designlang score stripe.com         # design system score',
  '```',
];

const DIFFERS = [
  '- vs **Style Dictionary / Tokens Studio**: designlang reads from a live URL. They read from hand-authored token sources or a Figma file.',
  '- vs **Subframe / v0 / Builder.io / Lovable**: those tools create UI. designlang extracts an existing system from a URL and feeds it to them.',
  '- vs **Supernova**: Supernova manages a system authored in Figma or Storybook (Pro $399/month per its pricing page, checked 3 November 2026). designlang reads a live site. See https://designlang.app/compare/supernova',
  '- vs **design-extractor.com**: both write DESIGN.md; designlang is MIT licensed, needs no signup and adds DTCG, Tailwind, shadcn, multi-platform emitters, an MCP server and a brand-book PDF. See https://designlang.app/vs/design-extractor',
];

export function buildLlms({ version, definition, plans, freeRuns, jobs, jobLimits, guides, docs, features, brands, comparisons, bench }) {
  const L = [];
  const featureName = Object.fromEntries(features.map((f) => [f.slug, f.name]));
  L.push('# designlang', '');
  L.push(`> ${definition}`, '');
  L.push('In 2026 AI writes most UI, and UI written by AI tends to look generic and off-brand. designlang reads the design system of any live site and makes your AI build on-brand. The open-source CLI that does the reading is free. designlang.app sells three jobs on top of it.', '');

  L.push('## Key facts', '');
  L.push('- Command: `npx designlang <url>` (npm package `designlang`, Node.js 20 or later, no account or API key).');
  L.push('- Licence: MIT. Source: https://github.com/Manavarya09/design-extract');
  if (version) L.push(`- Current CLI version: ${version}.`);
  L.push('- Output: W3C DTCG tokens, Tailwind config (v3 and v4), CSS variables, shadcn/ui theme, Figma variables, DESIGN.md, React, Vue and Svelte themes, SwiftUI, Jetpack Compose, Flutter and WordPress themes, a brand-book PDF, and rules for AI agents (AGENTS.md, Cursor rules, a Claude skill).');
  L.push('- MCP: `designlang mcp` runs a stdio MCP server that gives Claude Code, Cursor and Windsurf the extracted tokens as tools.');
  if (bench) L.push(`- Accuracy: on an ${bench.sites}-site benchmark run by the author on ${bench.date}, designlang ${bench.designlang.version} found the brand's primary colour on ${bench.designlang.primary} sites against ${bench.rival.primary} for ${bench.rival.name} ${bench.rival.version}, with a median run of ${bench.designlang.median} against ${bench.rival.median}. Method and results: ${bench.repo}`);
  L.push('- Author: Manav Arya Singh (https://manavaryasingh.com). The DESIGN.md spec is CC BY 4.0.');
  L.push('');

  L.push('## designlang.app: the three paid jobs', '');
  for (const j of jobs) {
    const depth = (j.features || []).map((s) => `[${featureName[s] || s}](${SITE}/features/${s})`).concat((j.tools || []).map(([name]) => name));
    L.push(`- [${j.name}](${SITE}${j.href}): ${j.title}. ${j.pitch}${depth.length ? ` Supporting depth: ${depth.join(', ')}.` : ''}`);
  }
  L.push('');

  L.push('## Pricing', '');
  L.push(`- Free: the CLI, unlimited, on your own machine; ${freeRuns} live runs on designlang.app.`);
  for (const key of ['pro', 'team', 'agency']) {
    const p = plans[key];
    const jobsLine = jobLimits?.[key] ? ` Includes ${allowance(jobLimits[key])};` : '';
    L.push(`- ${p.name}: ${p.price} a month (${p.yearlyPrice} a year).${jobsLine} ${p.seats} seat${p.seats > 1 ? 's' : ''}, ${n(p.credits)} credits a month for one-off reads, ${p.projects} projects, ${p.monitors} monitors.`);
  }
  L.push(`- Enterprise on request. Details: ${SITE}/pricing`, '');

  L.push('## Quick install', '', ...INSTALL, '', 'Requires Node.js 20 or later. No account, no API key.', '');

  L.push('## Guides', '');
  for (const g of guides) L.push(`- [${g.title}](${SITE}/guides/${g.slug}): ${g.description} Markdown: ${SITE}/guides/${g.slug}.md`);
  L.push('');

  L.push('## Design systems of real websites', '');
  L.push(`Measured by designlang from each site's public pages; downloadable as DTCG, Tailwind and CSS. Hub: ${SITE}/design-systems`, '');
  for (const b of brands) {
    const font = b.fonts[0]?.family;
    L.push(`- [${b.name} design system](${SITE}/design-system/${b.page}): ${b.theme} UI${b.colors.primary ? `, primary ${b.colors.primary}` : ''}${font ? `, ${font}` : ''}. Markdown: ${SITE}/design-system/${b.page}.md`);
  }
  L.push('');

  L.push('## Docs', '');
  for (const d of docs) L.push(`- [${d.title}](${SITE}/docs/${d.slug}): ${d.summary}`);
  L.push(`- [API reference](${SITE}/docs/api)`, '');

  L.push('## Feature pages', '');
  for (const f of features) L.push(`- [${f.name}](${SITE}/features/${f.slug}): ${f.summary}`);
  L.push('');

  L.push('## How it differs from comparable tools', '', ...DIFFERS);
  for (const c of comparisons || []) L.push(`- [${c.title}](${SITE}/compare/${c.slug})`);
  L.push('');

  L.push('## More', '');
  L.push(`- Full text for ingestion: ${SITE}/llms-full.txt`);
  L.push(`- Sitemap: ${SITE}/sitemap.xml. Crawlers, including AI crawlers, may read every public page; see ${SITE}/robots.txt`);
  L.push(`- Changelog: ${SITE}/changelog`);
  L.push('- npm: https://www.npmjs.com/package/designlang');
  L.push('');
  return L.join('\n');
}
