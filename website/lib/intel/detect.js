// Market Intel change detection: two captures of one competitor in, a list
// of typed changes out. Pure and deterministic.
//
// A capture (capture.js builds it, the worker stores it):
//   { v: 1, at, origin,
//     pages:  { home: pageModel, pricing: pageModel, ... }   (extract.js)
//     design: slim design snapshot of the home page (src/snapshot fields)
//     sitemap: { count, added: [path], removed: [path] } }   (vs. the previous read)
//
// A change:
//   { key, category, kind, severity, confidence, page, url, from, to, facts, region }
//   category  design | content | pricing | tech | launch
//   severity  high | medium | low
//   facts     the measured values the brief may state (the citation validator
//             only allows values that are in here), flat strings and numbers
//   region    { page, box: [x, y, w, h] } to crop the before/after screenshots
//
// Design changes come from the Vault diff engine (src/snapshot diffSnapshots,
// with its thresholds and volatile-key suppression); stack changes from
// Stack X-ray's diffStack. Everything else is read from the page models.

import { diffSnapshots } from '../../../src/snapshot/diff.js';
import { diffStack } from '../../../src/stack-xray/snapshot.js';
import { getSignatures, nameOf } from '../../../src/stack-xray/engine.js';
import { diffPricing } from './pricing.js';
import { LAUNCH_RE } from './extract.js';
import { MINOR_EDIT, normalizeText, textDistance } from './noise.js';

export const SEVERITIES = ['high', 'medium', 'low'];
const STRONG_LAUNCH = /\b(introducing|announcing|now available|is here|just launched|launch(ed|es)?|public beta|generally available|\bGA\b)/i;
const MAX_POSTS = 4;

const round2 = (n) => Math.round(n * 100) / 100;
const conf = (n) => round2(Math.max(0.05, Math.min(0.98, n)));
const host = (origin) => { try { return new URL(origin).hostname.replace(/^www\./, ''); } catch { return String(origin || ''); } };

function mk(base) {
  return {
    key: base.key, category: base.category, kind: base.kind, severity: base.severity,
    confidence: conf(base.confidence ?? 0.7),
    page: base.page || null, url: base.url || null,
    from: base.from ?? null, to: base.to ?? null,
    facts: base.facts || {},
    region: base.region || null,
  };
}

// ---- content ------------------------------------------------------------------

function heroChanges(kind, a, b) {
  const out = [];
  if (!a || !b) return out;
  const pageW = kind === 'home' ? 1 : 0.6;
  const region = { page: kind, box: b.hero?.box || b.hero?.headlineBox || null };
  const hDist = a.headline && b.headline ? textDistance(a.headline, b.headline) : 0;
  const sDist = a.subhead && b.subhead ? textDistance(a.subhead, b.subhead) : 0;
  const ctaA = a.ctas?.[0] || null, ctaB = b.ctas?.[0] || null;
  const ctaChanged = !!ctaA && !!ctaB && normalizeText(ctaA) !== normalizeText(ctaB);
  const themeFlip = a.hero?.dark != null && b.hero?.dark != null && a.hero.dark !== b.hero.dark;

  // A new hero: the headline is rewritten and something else in the hero moved with it.
  if (kind === 'home' && hDist >= 0.5 && (sDist >= 0.35 || ctaChanged || themeFlip)) {
    out.push(mk({
      key: `${kind}.hero`, category: 'design', kind: 'new_hero', severity: 'high', page: kind, url: b.url, region,
      confidence: 0.7 + 0.2 * Math.min(1, hDist),
      from: a.headline, to: b.headline,
      facts: {
        headline_before: a.headline, headline_after: b.headline,
        ...(sDist >= 0.35 && { subhead_before: a.subhead, subhead_after: b.subhead }),
        ...(ctaChanged && { cta_before: ctaA, cta_after: ctaB }),
        ...(themeFlip && { hero_before: a.hero.dark ? 'dark' : 'light', hero_after: b.hero.dark ? 'dark' : 'light' }),
      },
    }));
    return out;
  }
  if (hDist >= MINOR_EDIT) {
    out.push(mk({
      key: `${kind}.headline`, category: 'content', kind: 'headline_changed', severity: kind === 'home' ? 'medium' : 'low',
      page: kind, url: b.url, region: { page: kind, box: b.hero?.headlineBox || region.box },
      confidence: (0.6 + 0.3 * Math.min(1, hDist)) * (kind === 'home' ? 1 : 0.95),
      from: a.headline, to: b.headline, facts: { page: kind, before: a.headline, after: b.headline },
    }));
  }
  if (sDist >= 0.35) {
    out.push(mk({
      key: `${kind}.subhead`, category: 'content', kind: 'value_prop_changed', severity: kind === 'home' ? 'medium' : 'low',
      page: kind, url: b.url, region, confidence: 0.55 + 0.3 * Math.min(1, sDist) * pageW,
      from: a.subhead, to: b.subhead, facts: { page: kind, before: a.subhead, after: b.subhead },
    }));
  }
  if (ctaChanged && kind === 'home') {
    out.push(mk({
      key: `${kind}.cta`, category: 'content', kind: 'cta_changed', severity: 'medium', page: kind, url: b.url, region,
      confidence: 0.75, from: ctaA, to: ctaB, facts: { page: kind, before: ctaA, after: ctaB },
    }));
  }
  if (themeFlip) {
    out.push(mk({
      key: `${kind}.hero.theme`, category: 'design', kind: 'hero_theme', severity: kind === 'home' ? 'medium' : 'low',
      page: kind, url: b.url, region, confidence: 0.8,
      from: a.hero.dark ? 'dark' : 'light', to: b.hero.dark ? 'dark' : 'light',
      facts: { page: kind, before: a.hero.dark ? 'dark' : 'light', after: b.hero.dark ? 'dark' : 'light', ...(b.hero.bg && { background: b.hero.bg }) },
    }));
  }
  return out;
}

function navChanges(a, b) {
  if (!a?.nav?.length || !b?.nav?.length) return [];
  const la = new Map(a.nav.map((n) => [normalizeText(n.label), n]));
  const lb = new Map(b.nav.map((n) => [normalizeText(n.label), n]));
  const added = [...lb].filter(([k]) => !la.has(k)).map(([, n]) => n);
  const removed = [...la].filter(([k]) => !lb.has(k)).map(([, n]) => n);
  // Most of the menu different at once: the menu failed to render, or a
  // logged-in variant. Not a positioning change.
  const churn = (added.length + removed.length) / Math.max(la.size, lb.size);
  if (churn > 0.6) return [];
  const region = { page: 'home', box: b.navBox || null };
  const out = [];
  for (const n of added) {
    out.push(mk({
      key: `nav.${normalizeText(n.label)}`, category: 'content', kind: 'nav_added', severity: 'medium', page: 'home', url: b.url, region,
      confidence: n.badge ? 0.85 : 0.8, from: null, to: n.label, facts: { item: n.label, ...(n.href && { path: n.href }), ...(n.badge && { badge: n.badge }) },
    }));
  }
  for (const n of removed) {
    out.push(mk({
      key: `nav.${normalizeText(n.label)}`, category: 'content', kind: 'nav_removed', severity: 'low', page: 'home', url: b.url, region,
      confidence: 0.7, from: n.label, to: null, facts: { item: n.label },
    }));
  }
  // A badge appearing on an item that was already there ("Agents" gets "New").
  for (const [k, n] of lb) {
    const before = la.get(k);
    if (before && n.badge && !before.badge) {
      out.push(mk({
        key: `nav.${k}.badge`, category: 'launch', kind: 'new_badge', severity: 'medium', page: 'home', url: b.url, region,
        confidence: 0.85, from: null, to: `${n.label}: ${n.badge}`, facts: { item: n.label, badge: n.badge },
      }));
    }
  }
  return out;
}

function badgeChanges(kind, a, b) {
  if (!a || !b) return [];
  const key = (x) => `${normalizeText(x.text)}|${normalizeText(x.context)}`;
  const had = new Set((a.badges || []).map(key));
  const navCtx = new Set((b.nav || []).filter((n) => n.badge).map((n) => normalizeText(n.label)));
  return (b.badges || [])
    .filter((x) => !had.has(key(x)) && !navCtx.has(normalizeText(x.context)))
    .slice(0, 3)
    .map((x) => mk({
      key: `${kind}.badge.${normalizeText(x.context).slice(0, 40)}`, category: 'launch', kind: 'new_badge', severity: 'low',
      page: kind, url: b.url, confidence: 0.7, from: null, to: `${x.context}: ${x.text}`, facts: { item: x.context, badge: x.text, page: kind },
    }));
}

function announcementChange(kind, a, b) {
  if (!b?.announcement) return [];
  if (a?.announcement && normalizeText(a.announcement) === normalizeText(b.announcement)) return [];
  if (!a) return [];
  const strong = STRONG_LAUNCH.test(b.announcement);
  return [mk({
    key: `${kind}.announcement`, category: 'launch', kind: 'launch_announcement', severity: strong || kind === 'home' ? 'high' : 'medium',
    page: kind, url: b.url, region: { page: kind, box: b.hero?.box || null },
    confidence: strong ? 0.85 : LAUNCH_RE.test(b.announcement) ? 0.75 : 0.65,
    from: a.announcement || null, to: b.announcement, facts: { page: kind, announcement: b.announcement, ...(a.announcement && { previous: a.announcement }) },
  })];
}

function postChanges(kind, a, b, sitemapAdded) {
  if (!a || !b || !['changelog', 'blog'].includes(kind)) return [];
  const had = new Set((a.entries || []).map((e) => e.path));
  if (!had.size) return [];
  const fresh = (b.entries || []).filter((e) => !had.has(e.path));
  const inSitemap = new Set((sitemapAdded || []).map((p) => p));
  const kindOf = kind === 'changelog' ? 'changelog_post' : 'blog_post';
  // Many new posts at once (a quiet listing caught up, or a long gap between
  // reads): one change that counts them, not one line per post. A listing
  // whose every entry moved to a new address scheme was redesigned: nothing.
  if (fresh.length > MAX_POSTS) {
    const prefix = (p) => p.split('/').slice(0, 2).join('/');
    const sameScheme = fresh.every((e) => [...had].some((h) => prefix(h) === prefix(e.path)));
    if (!sameScheme) return [];
    const launches = fresh.filter((e) => STRONG_LAUNCH.test(e.title) || /\b(new|launch|introduc)/i.test(e.title));
    const lead = launches[0] || fresh[0];
    return [mk({
      key: `${kind}.posts`, category: 'launch', kind: kindOf, severity: launches.length ? 'medium' : 'low', page: kind, url: b.url, confidence: 0.75,
      from: null, to: `${fresh.length} posts`,
      facts: { count: fresh.length, title: lead.title, path: lead.path, page: kind, launches: launches.length, titles: fresh.slice(0, 3).map((e) => e.title) },
    })];
  }
  return fresh.slice(0, MAX_POSTS).map((e) => {
    const launch = STRONG_LAUNCH.test(e.title) || /\b(new|launch|introduc)/i.test(e.title);
    return mk({
      key: `${kind}.post.${e.path}`, category: 'launch', kind: kindOf,
      severity: kind === 'changelog' && launch ? 'medium' : 'low', page: kind, url: b.url,
      confidence: inSitemap.has(e.path) ? 0.92 : 0.8, from: null, to: e.title, facts: { title: e.title, path: e.path, page: kind },
    });
  });
}

const PRODUCT_SECTIONS = new Set(['product', 'products', 'features', 'solutions', 'integrations', 'customers']);

function sitemapChanges(prev, next) {
  const added = next.sitemap?.added || [];
  const removed = next.sitemap?.removed || [];
  const out = [];
  const productNew = added.filter((p) => PRODUCT_SECTIONS.has((p.split('/')[1] || '').toLowerCase()) && p.split('/').length <= 4);
  if (productNew.length && productNew.length <= 6) {
    for (const p of productNew.slice(0, 3)) {
      out.push(mk({
        key: `sitemap.${p}`, category: 'content', kind: 'page_added', severity: 'medium', page: 'sitemap', url: `${next.origin}${p}`,
        confidence: 0.75, from: null, to: p, facts: { path: p, section: p.split('/')[1] },
      }));
    }
  }
  const productGone = removed.filter((p) => PRODUCT_SECTIONS.has((p.split('/')[1] || '').toLowerCase()) && p.split('/').length <= 3);
  if (productGone.length && productGone.length <= 4) {
    for (const p of productGone.slice(0, 2)) {
      out.push(mk({
        key: `sitemap.${p}`, category: 'content', kind: 'page_removed', severity: 'low', page: 'sitemap', url: null,
        confidence: 0.6, from: p, to: null, facts: { path: p, section: p.split('/')[1] },
      }));
    }
  }
  return out;
}

function pricingChanges(a, b) {
  const pa = a?.pricing, pb = b?.pricing;
  if (!pa || !pb) return [];
  const confidence = Math.min(pa.confidence || 0.6, pb.confidence || 0.6);
  return diffPricing(pa, pb).map((c) => mk({
    key: c.key, category: 'pricing', kind: c.kind, severity: c.severity, page: 'pricing', url: b.url,
    region: { page: 'pricing', box: (pb.plans.find((x) => x.name === c.facts.tier) || pa.plans.find((x) => x.name === c.facts.tier))?.box || pb.box || null, plan: c.facts.tier },
    confidence: c.kind === 'features_changed' ? confidence * 0.8 : confidence,
    from: c.from, to: c.to, facts: c.facts,
  }));
}

// ---- design and stack ------------------------------------------------------

function designChanges(a, b, volatile, url) {
  if (!a || !b) return [];
  let diff;
  try { diff = diffSnapshots(a, b, { volatileKeys: volatile }); } catch { return []; }
  const out = [];
  const by = new Map(diff.changes.map((c) => [c.key, c]));
  const region = { page: 'home', box: null };
  const brand = ['primary', 'accent'].map((r) => by.get(`colors.role.${r}`)).filter((c) => c && c.kind === 'changed' && c.deltaE != null && c.deltaE >= 3);
  const fonts = ['font.heading', 'font.body'].map((k) => by.get(k)).filter((c) => c && c.kind === 'changed');
  const bg = by.get('colors.role.background');

  if (brand.some((c) => c.deltaE >= 10) && fonts.length) {
    const c = brand.sort((x, y) => y.deltaE - x.deltaE)[0];
    out.push(mk({
      key: 'design.rebrand', category: 'design', kind: 'rebrand', severity: 'high', page: 'home', url, region, confidence: 0.85,
      from: c.from, to: c.to,
      facts: { color_before: c.from, color_after: c.to, delta_e: c.deltaE, ...Object.fromEntries(fonts.map((f) => [`${f.key.slice(5)}_font_before`, f.from])), ...Object.fromEntries(fonts.map((f) => [`${f.key.slice(5)}_font_after`, f.to])) },
    }));
    return out;
  }
  for (const c of brand) {
    const role = c.key.slice(12);
    out.push(mk({
      key: `design.color.${role}`, category: 'design', kind: 'brand_color', severity: c.deltaE >= 10 ? 'high' : 'medium', page: 'home', url, region,
      confidence: c.deltaE >= 10 ? 0.85 : 0.7, from: c.from, to: c.to, facts: { role, before: c.from, after: c.to, delta_e: c.deltaE },
    }));
  }
  if (fonts.length) {
    out.push(mk({
      key: 'design.type', category: 'design', kind: 'type_change', severity: fonts.length === 2 ? 'high' : 'medium', page: 'home', url, region, confidence: 0.85,
      from: fonts.map((f) => f.from).join(' / '), to: fonts.map((f) => f.to).join(' / '),
      facts: Object.fromEntries(fonts.flatMap((f) => [[`${f.key.slice(5)}_before`, f.from], [`${f.key.slice(5)}_after`, f.to]])),
    }));
  }
  if (bg && bg.kind === 'changed' && bg.deltaE >= 25) {
    out.push(mk({
      key: 'design.theme', category: 'design', kind: 'site_theme', severity: 'medium', page: 'home', url, region, confidence: 0.75,
      from: bg.from, to: bg.to, facts: { before: bg.from, after: bg.to, delta_e: bg.deltaE },
    }));
  }
  const shape = diff.changes.filter((c) => (c.category === 'shape' || c.key.startsWith('components.')) && c.severity !== 'patch');
  if (shape.length >= 2) {
    out.push(mk({
      key: 'design.shape', category: 'design', kind: 'shape_change', severity: 'low', page: 'home', url, region, confidence: 0.6,
      from: null, to: null, facts: { changes: shape.length, ...(shape.find((c) => c.key === 'components.buttons.radius') && { button_radius_before: by.get('components.buttons.radius').from, button_radius_after: by.get('components.buttons.radius').to }) },
    }));
  }
  return out;
}

function layoutChange(a, b) {
  const sa = a?.sections || [], sb = b?.sections || [];
  if (sa.length < 3 || sb.length < 3) return [];
  const A = new Set(sa.map(normalizeText)), B = new Set(sb.map(normalizeText));
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  const dist = 1 - inter / (A.size + B.size - inter);
  if (dist < 0.5 || Math.abs(sa.length - sb.length) + (A.size - inter) < 3) return [];
  return [mk({
    key: 'home.layout', category: 'design', kind: 'layout_change', severity: 'medium', page: 'home', url: b.url, confidence: 0.55 + 0.3 * dist,
    from: `${sa.length} sections`, to: `${sb.length} sections`,
    facts: { sections_before: sa.length, sections_after: sb.length, new_sections: sb.filter((s) => !A.has(normalizeText(s))).slice(0, 3) },
  })];
}

function techName(id) {
  try { return nameOf(id, getSignatures()) || id; } catch { return id; }
}

const STACK_SEVERITY = { major: 'medium', minor: 'low' };
const QUIET_STACK = /^stack\.(google-analytics|gtm|google-tag-manager|segment|hotjar|mixpanel|amplitude|posthog|plausible|fathom|heap|clarity|intercom|hubspot|vercel-analytics|cloudflare-insights|sentry|datadog|onetrust|cookiebot)/;

function stackChanges(a, b, url) {
  return diffStack(a?.stack, b?.stack)
    .filter((c) => STACK_SEVERITY[c.severity] && !QUIET_STACK.test(c.key))
    .map((c) => mk({
      key: c.key, category: 'tech', kind: `stack_${c.kind}`, severity: STACK_SEVERITY[c.severity], page: 'home', url, confidence: 0.8,
      from: c.from, to: c.to, facts: { technology: techName(c.key.slice(6)), ...(c.from && { before: c.from }), ...(c.to && { after: c.to }) },
    }));
}

// ---- all together ------------------------------------------------------------

/**
 * Every change between two captures of one competitor. `volatile` is the
 * list of keys noise.volatileKeys() found flapping; those are returned in
 * `suppressed` instead. -> { changes, suppressed }
 */
export function detectChanges(prev, next, { volatile = [] } = {}) {
  if (!prev || !next) return { changes: [], suppressed: [] };
  const vol = new Set(volatile);
  const all = [];
  const kinds = new Set([...Object.keys(prev.pages || {}), ...Object.keys(next.pages || {})]);
  for (const kind of kinds) {
    const a = prev.pages?.[kind], b = next.pages?.[kind];
    if (!a || !b) continue;
    if (['home', 'product', 'pricing', 'signup'].includes(kind)) all.push(...heroChanges(kind, a, b));
    all.push(...badgeChanges(kind, a, b));
    if (kind === 'home' || kind === 'product') all.push(...announcementChange(kind, a, b));
    all.push(...postChanges(kind, a, b, next.sitemap?.added));
  }
  all.push(...navChanges(prev.pages?.home, next.pages?.home));
  all.push(...layoutChange(prev.pages?.home, next.pages?.home));
  all.push(...pricingChanges(prev.pages?.pricing, next.pages?.pricing));
  all.push(...designChanges(prev.design, next.design, volatile.filter((k) => !k.includes('.') || /^(colors|font|radii|sizes|spacing|shadows|motion|components|tokens)/.test(k)), next.pages?.home?.url || next.origin));
  all.push(...stackChanges(prev.design, next.design, next.pages?.home?.url || next.origin));
  all.push(...sitemapChanges(prev, next));

  // A new hero already explains the hero theme flip on home.
  const keys = new Set(all.map((c) => c.key));
  const folded = all.filter((c) => !(keys.has('home.hero') && c.key === 'home.hero.theme'));

  const changes = [], suppressed = [];
  const seen = new Set();
  for (const c of folded) {
    if (seen.has(c.key)) continue;
    seen.add(c.key);
    const flapping = vol.has(c.key) || (c.key === 'home.hero' && vol.has('home.headline'));
    if (flapping) suppressed.push({ key: c.key, reason: 'volatile' });
    else changes.push(c);
  }
  changes.sort((x, y) => SEVERITIES.indexOf(x.severity) - SEVERITIES.indexOf(y.severity) || y.confidence - x.confidence || (x.key < y.key ? -1 : 1));
  return { changes, suppressed };
}

/**
 * The values a capture shows, flat, for the volatility memory and the
 * confirm step: { 'home.headline': '...', 'pricing.price.business': '$16 ...' }.
 */
export function watchValues(capture) {
  const out = {};
  if (!capture?.pages) return out;
  for (const [kind, p] of Object.entries(capture.pages)) {
    if (!p) continue;
    if (p.headline) out[`${kind}.headline`] = normalizeText(p.headline);
    if (p.subhead) out[`${kind}.subhead`] = normalizeText(p.subhead);
    if (p.ctas?.[0]) out[`${kind}.cta`] = normalizeText(p.ctas[0]);
    if (p.announcement) out[`${kind}.announcement`] = normalizeText(p.announcement);
    if (p.hero?.dark != null) out[`${kind}.hero.theme`] = p.hero.dark ? 'dark' : 'light';
    for (const plan of p.pricing?.plans || []) out[`pricing.price.${plan.key}`] = `${plan.price.kind}:${plan.price.amount}:${plan.price.period}:${plan.price.unit}`;
  }
  if (capture.design?.roles) {
    for (const r of ['primary', 'accent', 'background']) if (capture.design.roles[r]) out[`colors.role.${r}`] = capture.design.roles[r];
    if (capture.design.roles.fontHeading) out['font.heading'] = capture.design.roles.fontHeading;
    if (capture.design.roles.fontBody) out['font.body'] = capture.design.roles.fontBody;
  }
  return out;
}

/** The value a change sets, for matching it across confirm runs. */
export function changeSignature(c) {
  return `${c.key}=${typeof c.to === 'string' ? normalizeText(c.to) : JSON.stringify(c.to)}`;
}

export const competitorName = (origin) => {
  const h = host(origin).split('.');
  const base = h.length > 2 ? h[h.length - 2] : h[0];
  return base ? base[0].toUpperCase() + base.slice(1) : String(origin || '');
};
