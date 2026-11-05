import { publicRows, publicFaq, isPublicText } from './public-filter.js';
import { PLANS, FREE_RUNS } from '../plan.js';

const { pro: PRO, team: TEAM, agency: AGENCY } = PLANS;
// Comparison pages at /compare/<slug>. Every row is either from our own
// measurements (DesignBench at /bench) or from the rival's
// public page, named in `sources`. Where we could not check something, the
// row says so instead of guessing. Checked on CHECKED.

export const CHECKED = '3 November 2026';

export const BENCH = {
  date: '3 November 2026',
  sites: 8,
  designlang: { version: '13.3.2', primary: '7/8', font: '8/8', failed: 0, median: '10.3 s' },
  rival: { name: 'Dembrandt', version: '0.39.2', primary: '4/8', font: '8/8', failed: 0, median: '29.4 s' },
  siteList: 'stripe.com, linear.app, gov.uk, duolingo.com, hubspot.com, paypal.com, supabase.com, framer.com',
  method: 'A colour counts when it is within delta-E 10 (CIE76) of the brand colour on the site’s official brand page. A font counts when it names the body-text family. Default settings, darwin-arm64, Node 22, each run capped at 180 s.',
  // The site's own DesignBench page carries the method and every run.
  repo: 'https://designlang.app/bench',
};

export const COMPARE_ORDER = ['dembrandt', 'tokens-studio'];

const ALL_COMPARISONS = {
  dembrandt: {
    slug: 'dembrandt',
    name: 'Dembrandt',
    title: 'designlang vs Dembrandt: an honest comparison',
    description: 'Both read a design system from a live URL and are MIT licensed. Here is where designlang is ahead, where Dembrandt is, and the benchmark behind the numbers.',
    h1: ['designlang vs ', 'Dembrandt', ', side by side'],
    lede: 'Dembrandt is the closest tool to designlang: open source, MIT, reads a live URL, has an MCP server and a drift gate. We benchmarked both on eight sites. Here is what we found, and what each is better at.',
    rivalFacts: 'Dembrandt v0.39.2 was read from a fresh clone and dembrandt.com on 3 November 2026. No Dembrandt code was copied into designlang.',
    verdict: {
      us: [
        'You want the most accurate primary colour on the sites we tested, and a faster run.',
        'You need native emitters (iOS, Android, Flutter, WordPress, Figma variables) or a brand-book PDF from the same run.',
        'You want a priced hosted layer: Vault, monitoring, Brand Context MCP.',
      ],
      them: [
        'You need interactive login or basic auth in the CLI today.',
        'You want a standalone DTCG validator or a colour-notation flag (hex, rgb, oklch).',
        'You need deeper logo extraction or framework version detection.',
      ],
    },
    rows: [
      ['Licence of the CLI', 'MIT', 'MIT', 'tie'],
      ['Primary colour correct (8-site bench)', '7/8', '4/8', 'us'],
      ['Body font correct (8-site bench)', '8/8', '8/8', 'tie'],
      ['Failed runs (8-site bench)', '0', '0', 'tie'],
      ['Median run time (8-site bench)', '10.3 s', '29.4 s', 'us'],
      ['Primary colour evidence and per-token confidence', 'Yes. Evidence for the elected primary and a confidence level per colour.', 'Yes. Elected and refused candidates are recorded.', 'tie'],
      ['Multi-page crawl', 'Yes. --pages, the site command, sitemap discovery, pooled extraction.', 'Yes. --crawl and --sitemap.', 'tie'],
      ['Dark mode', 'Yes. --dark, with dark values paired to semantic roles.', 'Yes. --dark-mode.', 'tie'],
      ['Authenticated pages in the CLI', '--cookie, --cookie-file and --header. Basic auth and interactive login are not built.', '--cookie, --cookie-file, --basic-auth and --login.', 'them'],
      ['Output formats', 'DTCG, DESIGN.md, Tailwind (v3 and v4), shadcn, HTML report, PDF brand book, plus iOS, Android, Flutter, Figma variables, Vue, Svelte, WordPress, Storybook and more.', 'DTCG, DESIGN.md, Tailwind v4, shadcn, HTML report, PDF brand guide.', 'us'],
      ['Standalone DTCG validator', 'No. Not built.', 'Yes.', 'them'],
      ['Colour notation flag (hex, rgb, oklch, lch)', 'Partial.', 'Yes.', 'them'],
      ['Logo extraction', 'Partial. Candidates, saved SVG or image, clear-space.', 'Deeper. Zone scoring and instances.', 'them'],
      ['Framework and icon-library versions', 'Partial. Fingerprints, without versions.', 'Yes.', 'them'],
      ['Bot-wall handling', 'None, on purpose. designlang does not ship evasion.', 'A --stealth option and a headed fallback.', 'them'],
      ['Drift gate in CI', 'Yes. drift, ci, a GitHub Action and Preview Gate.', 'Yes. --compare exits 1 on drift, plus a GitHub Action.', 'tie'],
      ['MCP server', 'Yes. Local server with extract and job tools, and a hosted Brand Context server.', 'Yes. About 21 tools including async jobs.', 'tie'],
      ['Hosted app', `designlang Cloud: Vault, diff, monitoring, Time Machine, teams. Public prices from ${PRO.price} a month, plus tax.`, 'A hosted app in beta with snapshot history and drift tracking. We found no public pricing.', 'us'],
    ],
    bench: true,
    sources: [
      ['DesignBench: method and results', BENCH.repo],
      ['Dembrandt on GitHub', 'https://github.com/dembrandt/dembrandt'],
      ['Dembrandt app', 'https://www.dembrandt.com/app'],
    ],
    faq: [
      ['Is designlang better than Dembrandt?', 'On our eight-site benchmark, designlang found the right primary colour on 7 sites against 4 and had a median run of 10.3 s against 29.4 s. Dembrandt is ahead on interactive login, a DTCG validator, logo depth and framework versions. Neither result is general: it is eight sites.'],
      ['Who ran the benchmark?', 'The designlang author, on one machine, with default settings for both tools. The ground truth and the script are in the repo, so you can re-run it with node bench/run.mjs.'],
      ['Why did both tools miss paypal.com?', 'The page serves variants, and the brand colour #002991 is hard to read from the live homepage. designlang returned #053782 and Dembrandt #60cdff. It remains our weakest row.'],
      ['Are they both free?', `Both CLIs are MIT licensed. designlang Cloud is a paid hosted layer from ${PRO.price} a month, plus tax. We found no public price for Dembrandt’s hosted app.`],
    ],
  },

  supernova: {
    slug: 'supernova',
    name: 'Supernova',
    title: 'designlang vs Supernova: reading a system versus managing one',
    description: 'Supernova manages a design system you author in Figma or Storybook. designlang reads one from a live website. A sourced comparison with prices checked on 3 November 2026.',
    h1: ['designlang vs ', 'Supernova', ': two different jobs'],
    lede: 'Supernova is a platform for maintaining and distributing a design system you already have. designlang starts from a live URL. They overlap in MCP access and code output, and you could reasonably use both.',
    rivalFacts: 'Supernova’s plans, prices and limits below are from supernova.io/pricing, read on 3 November 2026. We compare only what that page states. Where a feature is not on it, we say we did not verify.',
    verdict: {
      us: [
        'You are inheriting, auditing or tracking a site and have no Figma source of truth.',
        `You want a CLI you can run for free, and a ${PRO.price} hosted plan.`,
        'You want to know when a live site drifts, with alerts.',
      ],
      them: [
        'You author your system in Figma or Storybook and need it distributed to code.',
        'You want custom code exporters, many editors and workspace credits for an agent.',
        'You are buying for a larger team and need Enterprise terms.',
      ],
    },
    rows: [
      ['Where the system comes from', 'A live website URL, read by a headless browser.', 'Data sources. The pricing page lists Figma and Storybook sources and Figma variables import. A live-site reader is not on that page.', 'neutral'],
      ['Free entry point', `The CLI is free and MIT licensed. On designlang.app your first live read is free, and ${FREE_RUNS} more after you sign in.`, 'Starter is free: 3 editors, 1,000 workspace credits a month.', 'neutral'],
      ['Entry paid price', `Pro ${PRO.price} a month (${PRO.yearlyPrice} a year), ${PRO.credits} credits. Team ${TEAM.price} and Agency ${AGENCY.price}. Plus tax.`, 'Pro $399 a month, 10 editors, 10,000 workspace credits. Annual prices are not shown.', 'neutral'],
      ['MCP', 'Local MCP server in the CLI (free). Hosted Brand Context MCP per saved project, with revocable tokens.', 'MCP editing on all plans. Consumer MCP servers: 1 on Starter, 2 on Pro, unlimited on Enterprise.', 'neutral'],
      ['Code output', 'Fixed emitters: DTCG, Tailwind, CSS variables, Figma variables, shadcn, iOS, Android, Flutter, WordPress and more.', 'Custom code exporters on Pro and Enterprise. SDK access on all plans.', 'neutral'],
      ['Automation', 'GitHub Action, Preview Gate, drift CI, monitors and an API.', 'Automation pipelines: 1 on Starter, 5 on Pro, unlimited on Enterprise.', 'neutral'],
      ['Alerts when a live site changes', 'Yes. Monitors with confirmed-change email and Slack.', 'Not on the pricing page. We did not verify.', 'neutral'],
      ['Hosted documentation site for your system', 'No. designlang emits DESIGN.md and a brand book.', 'The pricing page mentions a custom documentation exporter on Enterprise. We did not verify further.', 'neutral'],
    ],
    sources: [
      ['Supernova pricing', 'https://www.supernova.io/pricing'],
      ['designlang pricing', 'https://designlang.app/pricing'],
    ],
    faq: [
      ['Can I use designlang and Supernova together?', 'Yes. designlang can read a live site into W3C DTCG tokens and DESIGN.md, which you can use as a starting point or an audit input. We have not built or tested an import into Supernova.'],
      ['Is Supernova more expensive?', `Its Pro plan is listed at $399 a month for 10 editors and 10,000 workspace credits, against designlang Pro at ${PRO.price} for ${PRO.credits} credits for one person. They are different products, so a price gap is not a like-for-like saving.`],
      ['Does designlang replace a design system platform?', 'No. designlang reads and watches. It does not host your documentation or manage contributions to a system you author.'],
      ['When was this checked?', 'On 3 November 2026. Prices and limits change, so check the linked pricing page.'],
    ],
  },

  'tokens-studio': {
    slug: 'tokens-studio',
    name: 'Tokens Studio',
    title: 'designlang vs Tokens Studio: extracting tokens versus authoring them',
    description: 'Tokens Studio is for authoring and syncing tokens in Figma. designlang reads tokens from a live site. A sourced comparison with prices checked on 3 November 2026.',
    h1: ['designlang vs ', 'Tokens Studio', ': read or author'],
    lede: 'Tokens Studio is where designers author, theme and sync tokens, mostly inside Figma. designlang goes the other way and reads what a site already uses. They are adjacent tools, not rivals, and this page says where they differ.',
    rivalFacts: 'Tokens Studio plans and prices are from tokens.studio/pricing, read on 3 November 2026. Anything not on that page is marked as not verified.',
    verdict: {
      us: [
        'You have a live site and need its tokens, with no token file to start from.',
        'You want drift alerts on production, or a read of a competitor.',
        'You want agent rules and an MCP server from the same run.',
      ],
      them: [
        'You author tokens in Figma and need Git sync and multi-dimensional theming.',
        'You need designers to edit tokens, with branches and viewer seats.',
        'You want on-canvas documentation in Figma.',
      ],
    },
    rows: [
      ['Direction', 'Reads tokens from a rendered website.', 'Authors and syncs tokens, mostly in the Figma plugin.', 'neutral'],
      ['Free plan', `CLI is free and MIT. On designlang.app your first live read is free, and ${FREE_RUNS} more after you sign in.`, 'Free: €0, 1 editor seat, unlimited viewers, 1 project with 1 branch.', 'neutral'],
      ['Entry paid plan', `Pro ${PRO.price} a month or ${PRO.yearlyPrice} a year, plus tax, ${PRO.credits} credits.`, 'Team €39 a month, billed annually, with 1 editor. Extra editors €39 a month each, up to 150.', 'neutral'],
      ['Higher plan', `Team ${TEAM.price} for ${TEAM.seats} seats. Agency ${AGENCY.price} for ${AGENCY.seats} seats.`, 'Organization €499 a month, billed annually, 5 editors, SSO and directory sync as add-ons.', 'neutral'],
      ['Git sync', 'Not the product’s job. designlang writes files you commit yourself.', 'Direct Git sync, listed with the paid Figma plugin features.', 'neutral'],
      ['Theming', 'Reads light and dark values from a live site and pairs them to roles.', 'Multi-dimensional theming in the Figma plugin on paid plans.', 'neutral'],
      ['Token format', 'W3C DTCG JSON, plus Tailwind, CSS variables, Figma variables and others.', 'Token JSON. We did not verify its DTCG export or import behaviour.', 'neutral'],
      ['Import of designlang output', 'Writes standard DTCG JSON.', 'We have not tested importing designlang output. Check their docs first.', 'neutral'],
    ],
    sources: [
      ['Tokens Studio pricing', 'https://tokens.studio/pricing'],
      ['designlang pricing', 'https://designlang.app/pricing'],
    ],
    faq: [
      ['Do designlang and Tokens Studio compete?', 'Only loosely. Tokens Studio helps you author and sync tokens you decided on. designlang tells you what a site actually paints. Many teams could use one to check the other.'],
      ['Can I import designlang tokens into Tokens Studio?', 'designlang writes W3C DTCG JSON. We have not tested importing it into Tokens Studio, so verify with their documentation before relying on it.'],
      ['Is designlang cheaper?', `The CLI is free and Cloud Pro is ${PRO.price} a month for one person. Tokens Studio Team is €39 a month billed annually per editor. They do different jobs, so that is not a like-for-like saving.`],
      ['When was this checked?', 'On 3 November 2026. Check the linked pricing page for current numbers.'],
    ],
  },
};

// The public site compares the free CLI only.
export const COMPARISONS = Object.fromEntries(Object.entries(ALL_COMPARISONS).map(([k, c]) => [k, {
  ...c,
  rows: publicRows(c.rows),
  faq: publicFaq(c.faq),
  verdict: c.verdict && { ...c.verdict, us: (c.verdict.us || []).filter(isPublicText) },
  sources: (c.sources || []).filter(([label]) => !/^designlang (pricing|plans)/i.test(label)),
}]));

export function compareList() {
  return COMPARE_ORDER.map((s) => COMPARISONS[s]);
}

export function getComparison(slug) {
  return COMPARISONS[slug] || null;
}
