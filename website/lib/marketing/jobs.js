// The three paid jobs designlang.app sells. Plain data, read by the homepage,
// /features, pricing, onboarding, the dashboard, the nav, the footer and
// llms.txt, so the names and routes never drift apart.
//
// Each job lists its supporting depth: the existing /features/<slug> pages
// (by slug) and smaller tools that have no page of their own (by name).

export const JOB_ORDER = ['retheme', 'guard', 'intel'];

export const JOBS = {
  retheme: {
    key: 'retheme',
    name: 'Re-theme',
    title: 'Your app in any site’s design',
    href: '/retheme',
    setup: '/retheme',
    tone: 'purple',
    summary: 'Paste a URL and connect your repo. You get a pull request that re-themes your real app, with before and after screenshots and a brand-match score.',
    pitch: 'Paste a site’s address and connect a GitHub repo. designlang opens a pull request against your app that rewrites the tokens, the Tailwind config, the shadcn theme and the fonts to match, and attaches before and after screenshots of your own pages with a brand-match score. You review and merge it like any other PR.',
    outputs: ['Design tokens', 'Tailwind config', 'shadcn components', 'Fonts', 'Before and after screenshots', 'Brand-match score'],
    cta: 'Re-theme my app',
    onboard: { title: 'Put my app in a site’s design', blurb: 'Paste a site, connect a repo, get a pull request.' },
    features: ['verified-clone'],
    tools: [
      ['Token system rebuild', 'Primitive, semantic and component tokens, with dark mode generated from the light pair.'],
      ['Font intelligence', 'The real families, weights and files, with the closest free match when a face is licensed.'],
      ['Asset pack and logo kit', 'Logos, icons and favicons from the site, sized and named for your repo.'],
    ],
  },
  guard: {
    key: 'guard',
    name: 'Brand Guard',
    title: 'Your AI can’t go off-brand',
    href: '/guard',
    setup: '/guard',
    tone: 'lime',
    summary: 'Brand rules served to Cursor and Claude over MCP while they code, a check on every pull request with one-click fixes, and drift tracking on the live site.',
    pitch: 'Brand Guard hands your brand rules to Cursor and Claude over MCP while they write code, so the first draft already uses your tokens. Then every pull request is checked: off-brand colours, spacing and fonts are flagged on the line that adds them, with a one-click fix commit. A drift dashboard watches the live site as well.',
    outputs: ['MCP brand rules', 'Pull request checks', 'One-click fix commits', 'Drift dashboard'],
    cta: 'Guard my repo',
    onboard: { title: 'Keep my AI on-brand', blurb: 'Connect your editor and check every pull request.' },
    features: ['brand-context', 'design-debt'],
    tools: [
      ['Brand Check', 'Lints code against your tokens and names the token each hardcoded value should be.'],
      ['Hosted docs site', 'Your design system as a versioned docs site, with a password and a static export.'],
    ],
  },
  intel: {
    key: 'intel',
    name: 'Competitor intel',
    title: 'Know the moment a competitor changes',
    href: '/intel',
    setup: '/intel',
    tone: 'navy',
    summary: 'Watch competitors’ key pages and get an alert when pricing, branding or a launch changes, plus a weekly brief with before and after screenshots.',
    pitch: 'Add your competitors’ home, pricing and product pages. designlang reads them every day and alerts you when a price changes, a rebrand lands or a launch page goes up. Each Monday a design intelligence brief lists what changed, with before and after screenshots and a line on why it matters.',
    outputs: ['Pricing change alerts', 'Rebrand alerts', 'Launch alerts', 'Weekly brief'],
    cta: 'Watch my competitors',
    onboard: { title: 'Watch my competitors', blurb: 'Add their key pages and get the Monday brief.' },
    features: ['competitor-watch', 'monitoring', 'time-machine', 'deep-crawl', 'agency'],
    tools: [
      ['Stack X-ray', 'The framework, component library and versions a site runs, with the evidence for each.'],
    ],
  },
};

export function jobList() {
  return JOB_ORDER.map((k) => JOBS[k]);
}

export function getJob(key) {
  return JOBS[key] || null;
}

// Which job a /features/<slug> page sits under, or null.
export function jobForFeature(slug) {
  return jobList().find((j) => j.features.includes(slug)) || null;
}

// The depth that every report carries, whichever job it serves. Shown as one
// list rather than as headline features.
export const DEPTH = [
  ['Robustness', 'The page rendered under eight conditions, from 200% text and 320px reflow to RTL, dark mode and forced colours, each scored.'],
  ['Edge states', 'Hover, focus and open states captured from the live page, beside the resting one.'],
  ['Provenance', 'A token points back to the stylesheet and line that set it.'],
  ['Stack', 'The framework, CSS approach and component library behind the page, with the evidence.'],
  ['Fonts', 'Families and weights, a licence check, and a free alternative with metric overrides so the layout does not move.'],
  ['Assets', 'Logos, icons and favicons, kept with the report.'],
];
