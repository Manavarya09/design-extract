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
  '- vs **design-extractor.com**: both write DESIGN.md; designlang is MIT licensed, needs no signup and adds DTCG, Tailwind, shadcn, multi-platform emitters, an MCP server and a brand-book PDF. See https://designlang.app/vs/design-extractor',
];

// The free measuring tools on designlang.app, in the words of their pages.
export function toolLines({ indexCount } = {}) {
  return [
    `- [Slop Score](${SITE}/slop): paste any URL and a real browser checks the page for the measured tells of AI-made design, from indigo gradients to hero-then-three-cards. The score is free; the full report with fixes is part of Pro. CLI: \`npx designlang slop <url>\`.`,
    `- [The Design Index](${SITE}/design-index): the measured colours, fonts, type scale, spacing and corners of ${indexCount ? `${n(indexCount)} public sites` : 'over a thousand public sites'}, each read in a real browser. One page per site at ${SITE}/design-index/<domain>, raw measurements at ${SITE}/index-data/<domain>.json. Sites can opt out: ${SITE}/takedown`,
    `- [AI Design Leaderboard](${SITE}/leaderboard): AI models build the same screens for the same fictional brands; designlang measures how on-brand and how generic each page is. Every run is listed, failures included.`,
    `- [DesignBench](${SITE}/bench): an open benchmark of design extraction against hand-sourced ground truth (brand colours on the page, the font that renders body text), misses included.`,
    `- [Watch](${SITE}/watch): watch a real browser read a site's design system live.`,
  ];
}

// The paid plans, from lib/plan.js PLANS (the same copy as /pricing).
export function planLines(plans) {
  if (!plans) return [];
  const out = [];
  for (const key of ['pro', 'team', 'agency']) {
    const p = plans[key];
    if (!p) continue;
    out.push(`- ${p.name}: ${p.from ? 'from ' : ''}${p.price} a month${p.perks?.length ? `. ${p.perks.slice(0, 3).join('; ')}.` : '.'}`);
  }
  return out;
}

export function buildLlms({ version, definition, plans, freeRuns, jobs, jobLimits, guides, docs, features, brands, comparisons, bench, indexCount }) {
  const L = [];
  const featureName = Object.fromEntries(features.map((f) => [f.slug, f.name]));
  L.push('# designlang', '');
  L.push(`> ${definition}`, '');
  L.push('designlang reads the design system of any live site in a real browser and gives it back as tokens and rules your AI editor can follow. It also scores how generic a site looks (the Slop Score) and checks AI-built screens against a brand. The CLI is free and open source.', '');

  L.push('## Key facts', '');
  L.push('- Command: `npx designlang <url>` (npm package `designlang`, Node.js 20 or later, no account or API key).');
  L.push('- Licence: MIT. Source: https://github.com/Manavarya09/design-extract');
  if (version) L.push(`- Current CLI version: ${version}.`);
  L.push('- Output: W3C DTCG tokens, Tailwind config (v3 and v4), CSS variables, shadcn/ui theme, Figma variables, DESIGN.md, React, Vue and Svelte themes, SwiftUI, Jetpack Compose, Flutter and WordPress themes, a brand-book PDF, and rules for AI agents (AGENTS.md, Cursor rules, a Claude skill).');
  L.push('- MCP: `designlang mcp` runs a stdio MCP server that gives Claude Code, Cursor and Windsurf the extracted tokens as tools.');
  if (bench) L.push(`- Accuracy: on an ${bench.sites}-site benchmark run by the author on ${bench.date}, designlang ${bench.designlang.version} found the brand's primary colour on ${bench.designlang.primary} sites against ${bench.rival.primary} for ${bench.rival.name} ${bench.rival.version}, with a median run of ${bench.designlang.median} against ${bench.rival.median}. Method and results: ${bench.repo}`);
  L.push('- Author: Manav Arya Singh (https://manavaryasingh.com). The DESIGN.md spec is CC BY 4.0.');
  L.push('- Company page: https://www.linkedin.com/company/designlang');
  L.push('');


  L.push('## Free tools on designlang.app', '', ...toolLines({ indexCount }), '');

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
  L.push('');


  L.push('## How it differs from comparable tools', '', ...DIFFERS);
  for (const c of comparisons || []) L.push(`- [${c.title}](${SITE}/compare/${c.slug})`);
  L.push('');

  const paid = planLines(plans);
  if (paid.length) {
    L.push('## Plans', '');
    L.push(`The CLI, its MCP server and every measuring tool on the site are free. The hosted app at https://app.designlang.app checks AI-built screens against a confirmed brand. Details: ${SITE}/pricing`, '');
    L.push(...paid, '');
  }

  L.push('## More', '');
  L.push(`- Blog: [designlang MCP launch](${SITE}/blog/mcp-launch)`);
  L.push(`- Full text for ingestion: ${SITE}/llms-full.txt`);
  L.push(`- Sitemap: ${SITE}/sitemap.xml. Crawlers, including AI crawlers, may read every public page; see ${SITE}/robots.txt`);
  L.push(`- Changelog: ${SITE}/changelog`);
  L.push('- npm: https://www.npmjs.com/package/designlang');
  L.push('');
  return L.join('\n');
}
