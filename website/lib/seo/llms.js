// Builds /llms.txt from the same data the site renders, so the product facts
// an AI answer engine quotes match the pages. Every claim here comes from a
// file in the repo: the plan copy (lib/plan.js), the paid jobs
// (lib/marketing/jobs.js when present), the guides, the docs, the features
// and the measured brands. Run by scripts/gen-llms.mjs.

const SITE = 'https://designlang.app';

// Used only when lib/marketing/jobs.js is not in this checkout. Mirrors the
// approved positioning for the three paid jobs.
export const FALLBACK_JOBS = [
  { key: 'retheme', name: 'Re-theme', href: '/retheme', summary: 'Paste a URL and connect your repo. You get a pull request that re-themes your real app in that site’s design.' },
  { key: 'guard', name: 'Brand Guard', href: '/guard', summary: 'Brand rules served to Cursor and Claude over MCP while they code, a check on every pull request, and drift tracking on the live site.' },
  { key: 'intel', name: 'Competitor intel', href: '/intel', summary: 'Watch competitors’ key pages and get an alert when pricing, branding or a launch changes, plus a weekly design-intelligence brief.' },
];

const n = (v) => Number(v).toLocaleString('en-US');

export function buildLlms({ version, definition, plans, freeRuns, jobs, jobLimits, guides, docs, features, brands, comparisons }) {
  const L = [];
  L.push('# designlang', '');
  L.push(`> ${definition}`, '');
  L.push('In 2026 AI writes most UI, and UI written by AI tends to look generic and off-brand. designlang reads the design system of any live site and hands it to your AI tools, so what they build matches the brand.', '');

  L.push('## Key facts', '');
  L.push('- Command: `npx designlang <url>` (npm package `designlang`, Node.js 20 or later, no account or API key).');
  L.push('- Licence: MIT. Source: https://github.com/Manavarya09/design-extract');
  if (version) L.push(`- Current CLI version: ${version}.`);
  L.push('- Output: W3C DTCG tokens, Tailwind config (v3 and v4), CSS variables, shadcn/ui theme, Figma variables, DESIGN.md, iOS, Android, Flutter and WordPress themes, a brand-book PDF, and rules for AI agents (AGENTS.md, Cursor rules, a Claude skill).');
  L.push('- MCP: `designlang mcp` runs a stdio MCP server that gives Claude Code, Cursor and Windsurf the extracted tokens as tools.');
  L.push('- Author: Manav Arya Singh (https://manavaryasingh.com).');
  L.push('');

  L.push('## Paid jobs on designlang.app', '');
  for (const j of jobs) {
    const lim = jobLimits?.pro;
    const extra = lim ? ({ retheme: ` Pro includes ${n(lim.rethemes)} a month.`, guard: ` Pro includes ${n(lim.prChecks)} pull request checks a month.`, intel: ` Pro watches up to ${n(lim.competitors)} competitors.` })[j.key] || '' : '';
    L.push(`- [${j.name}](${SITE}${j.href}): ${j.summary}${extra}`);
  }
  L.push('');

  L.push('## Pricing', '');
  L.push(`- Free: the CLI, unlimited, on your own machine; ${freeRuns} live runs on designlang.app.`);
  for (const key of ['pro', 'team', 'agency']) {
    const p = plans[key];
    L.push(`- ${p.name}: ${p.price} a month (${p.yearlyPrice} a year), ${p.seats} seat${p.seats > 1 ? 's' : ''}, ${n(p.credits)} credits a month, ${p.projects} projects, ${p.monitors} monitors.`);
  }
  L.push(`- Details: ${SITE}/pricing`, '');

  L.push('## Guides', '');
  for (const g of guides) L.push(`- [${g.title}](${SITE}/guides/${g.slug}): ${g.description} Markdown: ${SITE}/guides/${g.slug}.md`);
  L.push('');

  L.push('## Design systems of real websites', '');
  L.push(`Measured by designlang from each site's public pages. Hub: ${SITE}/design-systems`, '');
  for (const b of brands) {
    const font = b.fonts[0]?.family;
    L.push(`- [${b.name} design system](${SITE}/design-system/${b.page}): ${b.theme} UI${b.colors.primary ? `, primary ${b.colors.primary}` : ''}${font ? `, ${font}` : ''}. Markdown: ${SITE}/design-system/${b.page}.md`);
  }
  L.push('');

  L.push('## Docs', '');
  for (const d of docs) L.push(`- [${d.title}](${SITE}/docs/${d.slug}): ${d.summary}`);
  L.push(`- [API reference](${SITE}/docs/api)`, '');

  L.push('## Features', '');
  for (const f of features) L.push(`- [${f.name}](${SITE}/features/${f.slug}): ${f.summary}`);
  L.push('');

  if (comparisons?.length) {
    L.push('## Comparisons', '');
    for (const c of comparisons) L.push(`- [${c.title}](${SITE}/compare/${c.slug})`);
    L.push(`- [designlang vs design-extractor.com](${SITE}/vs/design-extractor)`, '');
  }

  L.push('## More', '');
  L.push(`- Full text for ingestion: ${SITE}/llms-full.txt`);
  L.push(`- Sitemap: ${SITE}/sitemap.xml`);
  L.push(`- Changelog: ${SITE}/changelog`);
  L.push('- npm: https://www.npmjs.com/package/designlang');
  L.push('');
  return L.join('\n');
}
