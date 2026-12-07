// Builds /llms.txt from the same data the site renders, so the product facts
// an AI answer engine quotes match the pages. Every claim comes from a file
// in the repo: the benchmark (lib/marketing/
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
    `- [Slop Score](${SITE}/slop): paste any URL and a real browser checks the page for the measured tells of AI-made design, from indigo gradients to hero-then-three-cards. The score needs no account. CLI: \`npx designlang slop <url>\`.`,
    `- [The Design Index](${SITE}/design-index): the measured colours, fonts, type scale, spacing and corners of ${indexCount ? `${n(indexCount)} public sites` : 'over a thousand public sites'}, each read in a real browser. One page per site at ${SITE}/design-index/<domain>, raw measurements at ${SITE}/index-data/<domain>.json. Sites can opt out: ${SITE}/takedown`,
    `- [AI Design Leaderboard](${SITE}/leaderboard): AI models build the same screens for the same fictional brands; designlang measures how on-brand and how generic each page is. Every run is listed, failures included.`,
    `- [DesignBench](${SITE}/bench): an open benchmark of design extraction against hand-sourced ground truth (brand colours on the page, the font that renders body text), misses included.`,
    `- [Watch](${SITE}/watch): watch a real browser read a site's design system live.`,
  ];
}

// What it costs: nothing. The same three facts the site states.
export const COST = [
  '- The CLI is free and open source (MIT). It runs on your machine and needs no account.',
  `- The browser tools on designlang.app are free with a Google account, with a daily limit.`,
  `- The component library is free: every item has its source and an install command. ${SITE}/library`,
];

const short = (t, max = 110) => (t.length <= max ? t : `${t.slice(0, t.lastIndexOf(' ', max - 1))}…`);

// The component library: how to install, then every item by kind and group,
// one line each with its page. `groups` is ALL_GROUPS from
// lib/library/catalog.js; `sounds` is librarySounds() from lib/seo/library.js
// (empty when the checkout has none).
export function libraryLines({ groups = [], sounds = [] } = {}) {
  const KINDS = [
    ['Components and website sections', ['ui', 'section'], 'React and Tailwind CSS 4, written to the shadcn/ui conventions.'],
    ['Animated effects', ['fx'], 'Shader backgrounds, moving text, pointer and scroll interactions for React, each with settings.'],
    ['Interface motions', ['motion'], 'How dialogs, sheets, lists and controls move, with the spring or curve; copy as CSS (including linear() springs) or for the Motion package.'],
    ['Mobile app screens', ['app'], 'React Native screens styled with NativeWind, for iOS and Android.'],
  ];
  const count = (kinds) => groups.filter((g) => kinds.includes(g.kind)).reduce((a, g) => a + g.items.length, 0);
  const total = count(['ui', 'section', 'fx', 'motion', 'app']) + sounds.length;
  const L = [];
  L.push('## Component library', '');
  L.push(`${total} free, open-source items (MIT): components, website sections, animated effects, interface motions, React Native screens${sounds.length ? ' and interface sounds' : ''}. Each has a live preview, its source and one install command, and can be fitted to a brand's colours and type.`, '');
  L.push(`- Gallery with live previews: ${SITE}/library`);
  L.push(`- Every item on one page: ${SITE}/library/all`);
  L.push('- Install one item: `npx shadcn@latest add https://designlang.app/r/<name>.json` (the shadcn CLI copies the source into your project).');
  L.push(`- shadcn registry index: ${SITE}/r/registry.json`);
  L.push(`- Item page: ${SITE}/library/<name>${sounds.length ? `; sounds: ${SITE}/library/sounds/<name>` : ''}. Credits and licences: ${SITE}/library/credits`);
  L.push('');
  for (const [label, kinds, note] of KINDS) {
    const gs = groups.filter((g) => kinds.includes(g.kind) && g.items.length).sort((x, y) => kinds.indexOf(x.kind) - kinds.indexOf(y.kind));
    if (!gs.length) continue;
    L.push(`### ${label} (${count(kinds)})`, '', note, '');
    for (const g of gs) {
      L.push(`${g.group}:`);
      for (const x of g.items) L.push(`- [${x.name}](${SITE}/library/${x.slug}): ${short(x.summary)}`);
      L.push('');
    }
  }
  if (sounds.length) {
    L.push(`### Interface sounds (${sounds.length})`, '', 'Made live in the browser with the Web Audio API, no audio file. Pitch, tone and room can be changed; each installs as a small TypeScript file.', '');
    for (const group of [...new Set(sounds.map((x) => x.group))]) {
      L.push(`${group}:`);
      for (const x of sounds.filter((y) => y.group === group)) L.push(`- [${x.name}](${SITE}/library/${x.slug}): ${short(x.summary)}`);
      L.push('');
    }
  }
  return L;
}

export function buildLlms({ version, definition, guides, docs, features, brands, comparisons, bench, indexCount, library }) {
  const L = [];
  const featureName = Object.fromEntries(features.map((f) => [f.slug, f.name]));
  L.push('# designlang', '');
  L.push(`> ${definition}`, '');
  L.push('designlang is two things. A free component library: effects, motions, React and Tailwind components, website sections, React Native screens and interface sounds, each installed with one shadcn command. And a free, open-source CLI that reads the design system of any live site in a real browser and gives it back as tokens and rules your AI editor can follow. The site also scores how generic a site looks (the Slop Score).', '');

  if (library) L.push(...libraryLines(library));

  L.push('## The designlang CLI: key facts', '');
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

  L.push('## Cost', '', ...COST, '');

  L.push('## More', '');
  L.push(`- Blog: [designlang MCP launch](${SITE}/blog/mcp-launch)`);
  L.push(`- Full text for ingestion: ${SITE}/llms-full.txt`);
  L.push(`- Sitemap: ${SITE}/sitemap.xml. Crawlers, including AI crawlers, may read every public page; see ${SITE}/robots.txt`);
  L.push(`- Changelog: ${SITE}/changelog`);
  L.push('- npm: https://www.npmjs.com/package/designlang');
  L.push('');
  return L.join('\n');
}
