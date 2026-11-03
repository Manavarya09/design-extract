// A week of confirmed changes for three competitors and your own site, for
// the ranking, citation, brief and rendering tests. Shaped like rows the
// worker loads (change + id + competitor), values like real captures.

const cap = (headline, dark) => ({ pages: { home: { headline, subhead: null, hero: { dark } } } });

export function weekFixture() {
  const linear = {
    id: 'comp-linear', url: 'https://linear.app', name: 'Linear', own: false,
    now: cap('The product development system for teams and agents', true),
    quarterAgo: cap('Linear is a purpose-built tool for planning and building products', false),
    changesWeek: [
      { id: 'ch-1', key: 'pricing.price.business', category: 'pricing', kind: 'price_changed', severity: 'high', confidence: 0.9, page: 'pricing', url: 'https://linear.app/pricing', from: '$14 per seat /mo', to: '$16 per seat /mo', facts: { tier: 'Business', from: '$14 per seat /mo', to: '$16 per seat /mo', change_pct: 14, direction: 'up' }, shots: { before: true, after: true } },
      { id: 'ch-2', key: 'home.hero', category: 'design', kind: 'new_hero', severity: 'high', confidence: 0.86, page: 'home', url: 'https://linear.app/', from: 'Linear is a purpose-built tool for planning and building products', to: 'The product development system for teams and agents', facts: { headline_before: 'Linear is a purpose-built tool for planning and building products', headline_after: 'The product development system for teams and agents', hero_before: 'light', hero_after: 'dark' }, shots: { before: true, after: true } },
      { id: 'ch-3', key: 'changelog.post./changelog/2026-10-30-loops', category: 'launch', kind: 'changelog_post', severity: 'medium', confidence: 0.92, page: 'changelog', facts: { title: 'Introducing Loops', path: '/changelog/2026-10-30-loops', page: 'changelog' } },
    ],
    changes90: [],
  };
  linear.changes90 = linear.changesWeek;
  const vercel = {
    id: 'comp-vercel', url: 'https://vercel.com', name: 'Vercel', own: false,
    now: cap('Agentic Infrastructure', true),
    quarterAgo: cap('Build and deploy on the AI Cloud', false),
    changesWeek: [
      { id: 'ch-4', key: 'nav.passport', category: 'content', kind: 'nav_added', severity: 'medium', confidence: 0.8, page: 'home', facts: { item: 'Passport', path: '/passport', badge: 'New' } },
      { id: 'ch-5', key: 'blog.post./blog/passport', category: 'launch', kind: 'blog_post', severity: 'low', confidence: 0.8, page: 'blog', facts: { title: 'Passport: sign in for agents', path: '/blog/passport', page: 'blog' } },
      { id: 'ch-6', key: 'stack.react', category: 'tech', kind: 'stack_changed', severity: 'low', confidence: 0.8, page: 'home', facts: { technology: 'React', before: '18.3.1', after: '19.2.0' } },
    ],
    changes90: [{ kind: 'headline_changed', page: 'home' }],
  };
  const notion = {
    id: 'comp-notion', url: 'https://www.notion.com', name: 'Notion', own: false,
    now: cap('Where teams and agents Think together.', false),
    quarterAgo: cap('Your AI workspace.', false),
    changesWeek: [
      { id: 'ch-7', key: 'pricing.tier.custom agents', category: 'pricing', kind: 'tier_added', severity: 'high', confidence: 0.85, page: 'pricing', facts: { tier: 'Custom Agents', price: '$10' }, shots: { after: true } },
    ],
    changes90: [{ kind: 'new_hero', page: 'home' }],
  };
  notion.changes90.push(...notion.changesWeek);
  const mine = {
    id: 'comp-mine', url: 'https://plane.test', name: 'Plane', own: true,
    now: cap('Plan and build products with your whole team', false), quarterAgo: null,
    changesWeek: [{ id: 'ch-8', key: 'home.cta', category: 'content', kind: 'cta_changed', severity: 'medium', confidence: 0.75, page: 'home', facts: { page: 'home', before: 'Start building', after: 'Start free' } }],
    changes90: [],
  };
  return { watchlist: { id: 'wl-1', name: 'Dev tools' }, competitors: [linear, vercel, notion, mine] };
}
