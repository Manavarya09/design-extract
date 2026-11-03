// Pricing tables as structured plans, and the diff between two of them.
//
// The parser does not know any site. It looks for the element whose children
// each carry a price ("$10", "€8", "Free", "Contact sales", "2.9% + 30¢") and
// reads every child as a plan: a name, the price with its period and unit
// ("per user / month"), the billing note, a badge ("Most popular"), the call
// to action and the feature list. Works on fixtures parsed by tree.js and on
// the live tree the browser serializes, which only holds what is painted (so
// a monthly/yearly toggle reads as the price a visitor sees first).

import { isEl, lineOf, textOf, walk, HEADINGS } from './tree.js';
import { isNoiseRegion } from './noise.js';

const SYM = { '$': 'USD', 'US$': 'USD', 'C$': 'CAD', 'A$': 'AUD', '€': 'EUR', '£': 'GBP', '¥': 'JPY', '₹': 'INR', usd: 'USD', eur: 'EUR', gbp: 'GBP' };
const NUM = '(\\d{1,3}(?:[,.]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';
const PRICE_RE = new RegExp(`(US\\$|C\\$|A\\$|\\$|€|£|¥|₹)\\s?${NUM}|${NUM}\\s?(€|USD|EUR|GBP)\\b`, 'gi');
const USAGE_RE = /(\d+(?:\.\d+)?)\s?%\s*\+\s*(?:(\$|€|£)\s?(\d+(?:\.\d+)?)|(\d+)\s?(¢|c\b|p\b))/i;
const CUSTOM_RE = /\b(contact (sales|us)|custom( pricing| quote)?|let'?s talk|talk to (sales|us)|get a (quote|demo)|request (a )?(quote|pricing))\b/i;
const FREE_RE = /^\s*(free|free forever|\$0|0 ?€)\s*$/i;
const BADGE_RE = /^(most popular|popular|recommended|best value|best for teams|new|save \d+%|limited time)$/i;
const PERIOD_RE = /^\s*(?:usd|eur)?\s*(?:\/|per|a|each)?\s*(?:(user|seat|member|editor|agent|builder)s?\s*(?:\/|per|a)?\s*)?(month|mo|year|yr|annum|annually|monthly|yearly)?\b/i;
const BILLING_RE = /\bbilled\s+(annually|yearly|monthly|every month|every year)\b|\b(per year|annual billing|paid yearly|paid annually|paid monthly)\b/i;
const MAX_FEATURES = 24;

export function parseAmount(raw) {
  let s = String(raw).trim();
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) s = s.replace(/,/g, '');
  else if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const unitOf = (u) => (u ? 'seat' : null);
const periodOf = (p) => {
  if (!p) return null;
  return /^(month|mo|monthly)$/i.test(p) ? 'month' : 'year';
};

/** Every price in a piece of text, in order: [{ text, amount, currency, period, unit, index }]. */
export function pricesIn(text) {
  const out = [];
  const s = String(text || '');
  for (const m of s.matchAll(PRICE_RE)) {
    const sym = m[1] || m[4];
    const amount = parseAmount(m[2] || m[3]);
    if (amount == null) continue;
    // "$10M raised", "$1B in revenue": not a price.
    if (/^\s?(m|bn|b|k|million|billion)\b/i.test(s.slice(m.index + m[0].length, m.index + m[0].length + 9))) continue;
    const after = s.slice(m.index + m[0].length, m.index + m[0].length + 48).replace(/\n/g, ' ');
    const pm = PERIOD_RE.exec(after);
    out.push({
      text: m[0].replace(/\s+/g, ''),
      amount,
      currency: SYM[sym] || SYM[String(sym).toLowerCase()] || 'USD',
      period: periodOf(pm?.[2]),
      unit: unitOf(pm?.[1]),
      index: m.index,
    });
  }
  return out;
}

// What kind of price a card shows, or null. A card is at least two lines (a
// name and a price): a single feature line such as "$20 of included credit"
// or "Free custom domain" is not a plan.
function marker(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  if (USAGE_RE.test(text)) return 'usage';
  if (pricesIn(text).length) return 'flat';
  if (lines.some((l) => CUSTOM_RE.test(l) && l.length <= 40)) return 'custom';
  if (lines.some((l) => FREE_RE.test(l))) return 'free';
  return null;
}

const elementChildren = (n) => (n.children || []).filter((c) => isEl(c) && !isNoiseRegion(c));

// The element whose children are the plans: the most children carrying a
// price marker, at least two, at least half of its children; ties go to the
// one whose cards carry feature lists, then to the tightest wrapper.
function findPlanRow(root) {
  let best = null;
  for (const [n, parents] of walk(root)) {
    if (!isEl(n) || isNoiseRegion(n) || parents.some(isNoiseRegion)) continue;
    const kids = elementChildren(n);
    if (kids.length < 2 || kids.length > 8) continue;
    const texts = kids.map((k) => textOf(k));
    const marked = texts.map(marker);
    const m = marked.filter(Boolean).length;
    if (m < 2 || m / kids.length < 0.5) continue;
    // A plan card has a currency price or a custom marker; a row of "free" words alone is not a pricing table.
    if (!marked.some((x) => x === 'flat' || x === 'usage')) continue;
    // Each card is short: a whole-page wrapper is not a row.
    if (texts.some((t) => t.length > 2500)) continue;
    // Ranked by: more priced children; children that hold feature lists (cards,
    // not a comparison table's header row); then the tightest wrapper.
    const chars = texts.reduce((s, t) => s + t.length, 0);
    const listed = kids.filter((k, i) => marked[i] && [...walk(k)].some(([d]) => isEl(d) && d.tag === 'li')).length;
    const cand = { node: n, kids: kids.filter((k, i) => marked[i]), m, listed, chars };
    if (!best || m > best.m || (m === best.m && (listed > best.listed || (listed === best.listed && chars < best.chars)))) best = cand;
  }
  return best;
}

const normName = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim();

const BADGE_TAIL = /\s+(most popular|popular|recommended|best value|new)$/i;
const FOOTNOTE = /\s*[*†‡]+$/;   // 'Plus*' points at a footnote; the plan is 'Plus'

function planName(card, lines) {
  for (const [n] of walk(card)) {
    if (!isEl(n) || !HEADINGS.includes(n.tag)) continue;
    const t = lineOf(n).replace(BADGE_TAIL, '').replace(FOOTNOTE, '');
    if (t && t.length <= 40 && !marker(t) && !BADGE_RE.test(t)) return t;
    if (t && FREE_RE.test(t)) return t;
  }
  for (const l of lines) {
    if (l.length < 2 || l.length > 30 || BADGE_RE.test(l) || /^(monthly|yearly|annual|annually)$/i.test(l)) continue;
    if (pricesIn(l).length || USAGE_RE.test(l) || /\d/.test(l) && l.length < 6) continue;
    return l.replace(FOOTNOTE, '');
  }
  return null;
}

function readCard(card) {
  const text = textOf(card);
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const name = planName(card, lines);
  const prices = pricesIn(text);
  const usage = USAGE_RE.exec(text);
  let price;
  if (usage && (!prices.length || usage.index <= prices[0].index)) {
    price = { kind: 'usage', text: usage[0].replace(/\s+/g, ' '), amount: Number(usage[1]), currency: null, period: null, unit: 'transaction' };
  } else if (prices.length) {
    const p = prices[0];
    price = { kind: p.amount === 0 ? 'free' : 'flat', text: p.text, amount: p.amount, currency: p.currency, period: p.period, unit: p.unit };
  } else if (CUSTOM_RE.test(text)) {
    price = { kind: 'custom', text: /contact sales/i.test(text) ? 'Contact sales' : (CUSTOM_RE.exec(text)?.[0] || 'Custom'), amount: null, currency: null, period: null, unit: null };
  } else {
    price = { kind: 'free', text: 'Free', amount: 0, currency: null, period: null, unit: null };
  }
  // The period often sits on its own line under the number.
  if (price.kind === 'flat' && !price.period) {
    const m = /(per|\/)\s*(user|seat|member|editor)?\s*(\/|per)?\s*(month|mo|year|yr)\b/i.exec(text);
    if (m) { price.period = periodOf(m[4]); price.unit = price.unit || unitOf(m[2]); }
  }
  const billingM = BILLING_RE.exec(text);
  const billing = billingM ? (/month/i.test(billingM[0]) ? 'monthly' : 'yearly') : null;
  const badge = lines.find((l) => BADGE_RE.test(l)) || null;
  let cta = null;
  const features = [];
  for (const [n, parents] of walk(card)) {
    if (!isEl(n)) continue;
    if (!cta && (n.tag === 'a' || n.tag === 'button')) {
      const t = lineOf(n);
      if (t && t.length <= 32 && !pricesIn(t).length) cta = t;
    }
    if (n.tag === 'li' && !parents.some((p) => p.tag === 'li')) {
      const t = lineOf(n).replace(/^[✓✔•\-–]\s*/, '');
      if (t && t.length <= 160 && features.length < MAX_FEATURES) features.push(t);
    }
  }
  const alt = [...new Set(prices.slice(1).map((p) => p.amount))].filter((a) => a !== price.amount);
  return { name, key: normName(name), price, alt, billing, badge, cta, features, box: card.box || null };
}

const UTILITY = /^(flex|grid|block|inline|relative|absolute|hidden|w-|h-|min-|max-|p[xytrbl]?-|m[xytrbl]?-|gap-|items-|justify-|rounded|border|bg-|text-|col-|row-|shadow|overflow|group|container)/;
const signature = (n) => {
  const first = String(n.attrs?.class || '').trim().split(/\s+/)[0] || '';
  return first.length >= 6 && !first.includes(':') && !UTILITY.test(first) ? `${n.tag}.${first}` : null;
};

// Plans grouped into several rows ("Essentials" and "AI workspace" on one
// page): every card with the same tag and first class name as the chosen
// row's cards, in page order. Only for a specific class name, never a
// utility class such as "flex".
function siblingCards(root, row) {
  const counts = new Map();
  for (const k of row.kids) { const sg = signature(k); if (sg) counts.set(sg, (counts.get(sg) || 0) + 1); }
  const [sig, n] = [...counts].sort((a, b) => b[1] - a[1])[0] || [];
  if (!sig || n < 2) return row.kids;
  const all = [];
  for (const [n, parents] of walk(root)) {
    if (isEl(n) && signature(n) === sig && !parents.some(isNoiseRegion) && marker(textOf(n))) all.push(n);
  }
  return all.length > row.kids.length && all.length <= 12 ? all : row.kids;
}

/**
 * Plans on a page. Returns null when no pricing table is found, else
 * { plans: [...], currency, toggle, confidence }.
 */
export function extractPricing(root) {
  const row = findPlanRow(root);
  if (!row) return null;
  const plans = siblingCards(root, row).map(readCard).filter((p) => p.name);
  if (plans.length < 2) return null;
  // Same name twice (a mobile copy of the table): keep the first.
  const seen = new Set();
  const unique = plans.filter((p) => (seen.has(p.key) ? false : seen.add(p.key)));
  const currencies = [...new Set(unique.map((p) => p.price.currency).filter(Boolean))];
  const pageText = lineOf(root).slice(0, 20000);
  const toggle = /\b(monthly|billed monthly)\b/i.test(pageText) && /\b(yearly|annual|annually)\b/i.test(pageText);
  const priced = unique.filter((p) => p.price.kind === 'flat' || p.price.kind === 'usage').length;
  const confidence = Math.round(Math.min(0.95, 0.55 + 0.1 * priced + (currencies.length <= 1 ? 0.1 : 0)) * 100) / 100;
  return { plans: unique, currency: currencies[0] || null, toggle, confidence, box: row.node.box || null };
}

// ---- diff -----------------------------------------------------------------

export function priceLabel(p) {
  if (!p) return 'none';
  if (p.kind === 'custom') return 'Custom';
  if (p.kind === 'free') return 'Free';
  if (p.kind === 'usage') return p.text;
  const per = [p.unit === 'seat' ? 'per seat' : null, p.period ? `/${p.period === 'month' ? 'mo' : 'yr'}` : null].filter(Boolean).join(' ');
  return `${p.text}${per ? ` ${per}` : ''}`;
}

const samePrice = (a, b) => a.kind === b.kind && a.amount === b.amount && (a.currency || null) === (b.currency || null) && (a.period || null) === (b.period || null) && (a.unit || null) === (b.unit || null);

/**
 * Changes between two parsed pricing tables, diff-engine style:
 *   { key, kind, severity, from, to, facts }
 * kind: tier_added | tier_removed | tier_renamed | price_changed | price_model_changed | features_changed
 */
export function diffPricing(a, b) {
  if (!a?.plans?.length || !b?.plans?.length) return [];
  const out = [];
  const A = new Map(a.plans.map((p) => [p.key, p]));
  const B = new Map(b.plans.map((p) => [p.key, p]));
  const removed = a.plans.filter((p) => !B.has(p.key));
  const added = b.plans.filter((p) => !A.has(p.key));

  // A rename: one tier gone and one new at exactly the same price.
  for (const r of [...removed]) {
    const twin = added.find((x) => samePrice(x.price, r.price) && x.price.kind === 'flat');
    if (!twin) continue;
    removed.splice(removed.indexOf(r), 1);
    added.splice(added.indexOf(twin), 1);
    out.push({ key: `pricing.tier.${r.key}.renamed`, kind: 'tier_renamed', severity: 'medium', from: r.name, to: twin.name, facts: { tier: twin.name, from: r.name, to: twin.name, price: priceLabel(twin.price) } });
  }
  for (const p of removed) out.push({ key: `pricing.tier.${p.key}`, kind: 'tier_removed', severity: 'high', from: p.name, to: null, facts: { tier: p.name, price: priceLabel(p.price) } });
  for (const p of added) out.push({ key: `pricing.tier.${p.key}`, kind: 'tier_added', severity: 'high', from: null, to: p.name, facts: { tier: p.name, price: priceLabel(p.price) } });

  for (const [key, pa] of A) {
    const pb = B.get(key);
    if (!pb) continue;
    const x = pa.price, y = pb.price;
    if (!samePrice(x, y)) {
      // The visible toggle moved between monthly and yearly: same plan, other column.
      const toggled = (y.amount != null && pa.alt.includes(y.amount)) || (x.amount != null && pb.alt.includes(x.amount));
      if (!toggled) {
        const model = x.kind !== y.kind || (x.unit || null) !== (y.unit || null) || ((x.period && y.period) && x.period !== y.period);
        const facts = { tier: pb.name, from: priceLabel(x), to: priceLabel(y) };
        if (!model && x.amount != null && y.amount != null && x.amount > 0) {
          facts.change_pct = Math.round(((y.amount - x.amount) / x.amount) * 100);
          facts.direction = y.amount > x.amount ? 'up' : 'down';
        }
        out.push({ key: `pricing.price.${key}`, kind: model ? 'price_model_changed' : 'price_changed', severity: 'high', from: priceLabel(x), to: priceLabel(y), facts });
      }
    }
    const fa = new Set(pa.features.map(normName)), fb = new Set(pb.features.map(normName));
    const plus = pb.features.filter((f) => !fa.has(normName(f)));
    const minus = pa.features.filter((f) => !fb.has(normName(f)));
    if (plus.length + minus.length >= 2) {
      // "Unlimited charts" became "Charts": a limit was introduced, which buyers notice.
      const strip = (f) => normName(f).replace(/^unlimited /, '');
      const limited = plus.filter((f) => minus.some((m) => /^unlimited /.test(normName(m)) && strip(m) === normName(f)));
      out.push({
        key: `pricing.features.${key}`, kind: 'features_changed', severity: limited.length ? 'medium' : 'low', from: minus.slice(0, 5), to: plus.slice(0, 5),
        facts: {
          tier: pb.name, added: plus.length, removed: minus.length, added_items: plus.slice(0, 3), removed_items: minus.slice(0, 3),
          ...(limited.length && { limited: limited.length, limited_items: limited.slice(0, 3) }),
        },
      });
    }
  }
  return out.sort((p, q) => (p.key < q.key ? -1 : 1));
}
