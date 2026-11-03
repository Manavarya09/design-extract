// Importance, the lead of the brief, and the market trend lines. Pure.

const SEVERITY_W = { high: 1, medium: 0.55, low: 0.25 };
export const KIND_W = {
  price_changed: 1, price_model_changed: 1, tier_added: 0.95, tier_removed: 0.9, rebrand: 1, new_hero: 0.9,
  launch_announcement: 0.85, brand_color: 0.8, type_change: 0.75, headline_changed: 0.7, nav_added: 0.65,
  tier_renamed: 0.6, value_prop_changed: 0.6, hero_theme: 0.6, cta_changed: 0.55, page_added: 0.55, site_theme: 0.55,
  changelog_post: 0.5, new_badge: 0.5, stack_added: 0.45, stack_removed: 0.45, stack_changed: 0.4, layout_change: 0.45,
  features_changed: 0.35, blog_post: 0.3, nav_removed: 0.3, page_removed: 0.25, shape_change: 0.25,
};
export const LEAD_MIN = 3;
export const LEAD_MAX = 5;
export const LEAD_FLOOR = 12;          // importance a change needs to lead, past the first three
export const PER_COMPETITOR_LEAD = 2;
export const INSTANT_KINDS = new Set(['price_changed', 'price_model_changed', 'tier_added', 'tier_removed', 'rebrand', 'launch_announcement', 'new_hero']);

/** 0-100. Severity x kind x confidence, discounted for the user's own site. */
export function importance(change, { own = false } = {}) {
  const s = SEVERITY_W[change.severity] ?? 0.2;
  const k = KIND_W[change.kind] ?? 0.3;
  const c = Math.max(0, Math.min(1, change.confidence ?? 0.5)) ** 0.8;
  return Math.round(100 * s * k * c * (own ? 0.6 : 1));
}

/** Worth an instant alert, not just a line in Monday's brief? */
export function isInstant(change) {
  return change.severity === 'high' && INSTANT_KINDS.has(change.kind) && (change.confidence ?? 0) >= 0.7;
}

/**
 * Order a week of changes and choose the lead.
 *   changes  [{ ...change, competitor_id, own }]
 * -> { ranked, lead }  lead: 3 to 5 changes, at most 2 from one competitor
 */
export function rankChanges(changes) {
  const ranked = (changes || [])
    .map((c) => ({ ...c, importance: c.importance ?? importance(c, { own: !!c.own }) }))
    .sort((a, b) => b.importance - a.importance || (b.confidence ?? 0) - (a.confidence ?? 0) || String(a.key).localeCompare(String(b.key)));
  const lead = [];
  const per = new Map();
  for (const c of ranked) {
    if (lead.length >= LEAD_MAX) break;
    if (lead.length >= LEAD_MIN && c.importance < LEAD_FLOOR) break;
    if ((per.get(c.competitor_id) || 0) >= PER_COMPETITOR_LEAD) continue;
    if (c.importance <= 3 || c.own) continue;   // your own site has its section, not a lead slot
    lead.push(c);
    per.set(c.competitor_id, (per.get(c.competitor_id) || 0) + 1);
  }
  return { ranked, lead };
}

// ---- trends -------------------------------------------------------------------

const STOP = new Set(['the', 'and', 'for', 'your', 'you', 'with', 'from', 'that', 'this', 'are', 'all', 'our', 'more', 'into', 'one', 'any', 'build', 'make', 'get', 'every', 'way', 'new', 'now', 'can', 'its', 'what', 'where', 'how', 'who', 'together', 'work', 'team', 'teams', 'company', 'product', 'products']);
export const stem = (w) => w.toLowerCase().replace(/[^a-z]/g, '').replace(/(ic|s)$/, '').replace(/(ing|ed)$/, '');

function plural(n, one, many = `${one}s`) { return n === 1 ? one : many; }

/**
 * Market trend lines, each with its own facts so the brief can cite them.
 *   competitors  [{ id, name, own, now: capture, quarterAgo: capture | null, changes90: [change], changesWeek: [change] }]
 * -> [{ id, kind, text, facts }]
 */
export function marketTrends(competitors) {
  const rivals = (competitors || []).filter((c) => !c.own && c.now);
  const n = rivals.length;
  const out = [];
  if (n < 2) return out;

  // Dark heroes.
  const darkNow = rivals.filter((c) => c.now.pages?.home?.hero?.dark === true);
  const movedDark = rivals.filter((c) => c.quarterAgo?.pages?.home?.hero?.dark === false && c.now.pages?.home?.hero?.dark === true);
  if (movedDark.length >= 2 || (movedDark.length >= 1 && n <= 3)) {
    out.push({ id: 'trend.dark_hero', kind: 'dark_hero', text: `${movedDark.length} of ${n} competitors moved to dark hero sections this quarter.`, facts: { count: movedDark.length, total: n, names: movedDark.map((c) => c.name) } });
  } else if (darkNow.length >= Math.ceil(n * 0.6) && darkNow.length >= 2) {
    out.push({ id: 'trend.dark_hero', kind: 'dark_hero', text: `${darkNow.length} of ${n} competitors use a dark hero section.`, facts: { count: darkNow.length, total: n, names: darkNow.map((c) => c.name) } });
  }

  // Prices.
  const raised = rivals.filter((c) => (c.changes90 || []).some((x) => x.kind === 'price_changed' && x.facts?.direction === 'up'));
  const cut = rivals.filter((c) => (c.changes90 || []).some((x) => x.kind === 'price_changed' && x.facts?.direction === 'down'));
  if (raised.length) out.push({ id: 'trend.prices_up', kind: 'prices', text: `${raised.length} of ${n} competitors raised a price this quarter.`, facts: { count: raised.length, total: n, names: raised.map((c) => c.name) } });
  if (cut.length) out.push({ id: 'trend.prices_down', kind: 'prices', text: `${cut.length} of ${n} competitors cut a price this quarter.`, facts: { count: cut.length, total: n, names: cut.map((c) => c.name) } });

  // Positioning: a word most homepage headlines now share.
  const words = new Map();
  for (const c of rivals) {
    const text = `${c.now.pages?.home?.headline || ''} ${c.now.pages?.home?.subhead || ''}`;
    const seen = new Set();
    for (const raw of text.split(/[^A-Za-z]+/)) {
      if (raw.length < 3 || STOP.has(raw.toLowerCase())) continue;
      const s = stem(raw);
      if (s.length < 2 || STOP.has(s) || seen.has(s)) continue;
      seen.add(s);
      if (!words.has(s)) words.set(s, { names: [], forms: new Map() });
      const w = words.get(s);
      w.names.push(c.name);
      w.forms.set(raw.toLowerCase(), (w.forms.get(raw.toLowerCase()) || 0) + 1);
    }
  }
  const shared = [...words].filter(([, w]) => w.names.length >= 2 && w.names.length >= Math.ceil(n * 0.6))
    .sort((a, b) => b[1].names.length - a[1].names.length || a[0].localeCompare(b[0]))[0];
  if (shared) {
    const [, w] = shared;
    const word = [...w.forms].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0];
    out.push({ id: 'trend.positioning', kind: 'positioning', text: `${w.names.length} of ${n} competitors lead with "${word}" on their homepage.`, facts: { count: w.names.length, total: n, word, names: w.names } });
  }

  // Headline rewrites.
  const rewrote = rivals.filter((c) => (c.changes90 || []).some((x) => ['headline_changed', 'new_hero'].includes(x.kind) && x.page === 'home'));
  if (rewrote.length >= 2) out.push({ id: 'trend.rewrites', kind: 'rewrites', text: `${rewrote.length} of ${n} competitors rewrote their homepage headline this quarter.`, facts: { count: rewrote.length, total: n, names: rewrote.map((c) => c.name) } });

  // Shipping cadence this week.
  const posts = rivals.map((c) => ({ name: c.name, count: (c.changesWeek || []).filter((x) => x.kind === 'changelog_post').reduce((n, x) => n + (x.facts?.count || 1), 0) })).filter((x) => x.count > 0).sort((a, b) => b.count - a.count);
  if (posts.length) {
    const top = posts[0];
    out.push({ id: 'trend.cadence', kind: 'cadence', text: `${top.name} shipped the most this week: ${top.count} changelog ${plural(top.count, 'post')}.`, facts: { name: top.name, count: top.count, total_posts: posts.reduce((s, x) => s + x.count, 0) } });
  }
  return out;
}
