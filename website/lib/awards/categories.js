// Categories: what kind of site it is, and its size league, so a small site
// competes with sites like it and can win its own league. Pure.

export const KINDS = [
  { id: 'saas', label: 'SaaS', plural: 'SaaS products' },
  { id: 'devtools', label: 'Developer tools', plural: 'developer tools' },
  { id: 'ai', label: 'AI products', plural: 'AI products' },
  { id: 'fintech', label: 'Fintech', plural: 'fintech sites' },
  { id: 'design', label: 'Design tools', plural: 'design tools' },
  { id: 'consumer', label: 'Consumer apps', plural: 'consumer apps' },
  { id: 'agency', label: 'Agencies', plural: 'agencies' },
  { id: 'portfolio', label: 'Portfolios', plural: 'portfolios' },
  { id: 'shop', label: 'Shops', plural: 'shops' },
  { id: 'restaurant', label: 'Restaurants', plural: 'restaurants' },
  { id: 'docs', label: 'Docs', plural: 'documentation sites' },
  { id: 'nonprofit', label: 'Nonprofits', plural: 'nonprofits' },
  { id: 'media', label: 'Media and blogs', plural: 'media sites' },
  { id: 'other', label: 'Other', plural: 'other sites' },
];
export const KIND_IDS = KINDS.map((k) => k.id);
export const kindById = (id) => KINDS.find((k) => k.id === id) || KINDS[KINDS.length - 1];

// The kind of each site read so far, set by hand. A kind is a fact about the
// business, not a measurement, so it is never guessed for a ranked site.
export const KNOWN_KINDS = {
  'airbnb.com': 'consumer', 'anthropic.com': 'ai', 'apple.com': 'consumer', 'arc.net': 'consumer',
  'cal.com': 'saas', 'clerk.com': 'devtools', 'coinbase.com': 'fintech', 'discord.com': 'consumer',
  'duolingo.com': 'consumer', 'figma.com': 'design', 'framer.com': 'design', 'github.com': 'devtools',
  'linear.app': 'saas', 'loom.com': 'saas', 'mintlify.com': 'devtools', 'netflix.com': 'consumer',
  'notion.so': 'saas', 'openai.com': 'ai', 'perplexity.ai': 'ai', 'planetscale.com': 'devtools',
  'posthog.com': 'devtools', 'postman.com': 'devtools', 'railway.app': 'devtools', 'ramp.com': 'fintech',
  'raycast.com': 'devtools', 'render.com': 'devtools', 'replit.com': 'devtools', 'resend.com': 'devtools',
  'retool.com': 'saas', 'sentry.io': 'devtools', 'spotify.com': 'consumer', 'stripe.com': 'fintech',
  'supabase.com': 'devtools', 'tailwindcss.com': 'devtools', 'v0.dev': 'ai', 'vercel.com': 'devtools',
  'webflow.com': 'design',
};

// A first suggestion for a site nobody has placed yet, from the page type the
// extractor reports. The owner confirms or corrects it when they claim.
const FROM_PAGE_TYPE = { docs: 'docs', documentation: 'docs', 'blog-post': 'media', blog: 'media', article: 'media', ecommerce: 'shop', product: 'shop', portfolio: 'portfolio' };
export function suggestKind(reading) {
  return FROM_PAGE_TYPE[reading?.measured?.pageType] || 'other';
}

export function kindOf(host, reading, declared) {
  const bare = String(host || '').replace(/^www\./, '');
  if (declared && KIND_IDS.includes(declared)) return declared;
  return KNOWN_KINDS[bare] || suggestKind(reading);
}

// Size is measured, not declared: the number of elements the extractor
// analysed on the page. It says how much there was to keep consistent.
export const LEAGUES = [
  { id: 'small', label: 'Small', range: 'under 1,500 elements', max: 1499 },
  { id: 'medium', label: 'Medium', range: '1,500 to 2,999 elements', max: 2999 },
  { id: 'large', label: 'Large', range: '3,000 elements or more', max: Infinity },
];
export const leagueById = (id) => LEAGUES.find((l) => l.id === id) || null;

export function leagueOf(reading) {
  const n = reading?.elements;
  if (!Number.isFinite(n) || n <= 0) return null;
  return LEAGUES.find((l) => n <= l.max).id;
}
