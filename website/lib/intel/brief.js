// The weekly brief as one data model, shared by the web page (/brief/<id>),
// the email and the Slack message. Pure: the worker loads the week, calls
// planBrief(), lets copy.js write the lead, then finishBrief().

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { importance, marketTrends, rankChanges } from './rank.js';
import { whatLine } from './copy.js';
import { competitorName } from './detect.js';

export const BRIEF_VERSION = 1;
const DAY = 86_400_000;
const CATEGORY_ORDER = ['pricing', 'launch', 'content', 'design', 'tech'];

export const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return String(url || ''); } };

/** A brief id people can share: 22 url-safe characters, unguessable. */
export function newBriefId() {
  return randomBytes(16).toString('base64url');
}
export const isBriefId = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{22}$/.test(s);

/**
 * Rank the week and pick the lead. Nothing is written yet.
 *   competitors [{ id, name?, url, own, now, quarterAgo, changesWeek: [change+id], changes90 }]
 * -> { lead, ranked, trends, byCompetitor }
 */
export function planBrief({ competitors }) {
  const named = competitors.map((c) => ({ ...c, name: c.name || competitorName(c.url) }));
  const week = named.flatMap((c) => (c.changesWeek || []).map((x) => ({
    ...x, competitor_id: c.id, competitor_name: c.name, own: !!c.own, importance: x.importance ?? importance(x, { own: !!c.own }),
  })));
  const { ranked, lead } = rankChanges(week);
  const trends = marketTrends(named);
  return { lead, ranked, trends, competitors: named };
}

function sectionFor(c, ranked) {
  const mine = ranked.filter((x) => x.competitor_id === c.id);
  mine.sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || b.importance - a.importance);
  return {
    competitor: { id: c.id, name: c.name, host: hostOf(c.url), url: c.url, own: !!c.own },
    count: mine.length,
    high: mine.filter((x) => x.severity === 'high').length,
    changes: mine.slice(0, 12).map((x) => ({
      change_id: x.id, kind: x.kind, category: x.category, severity: x.severity, importance: x.importance,
      page: x.page, line: whatLine(x, c.name), detected_at: x.detected_at || null,
    })),
    more: Math.max(0, mine.length - 12),
    // What the profile card shows next to the section.
    snapshot: c.now ? {
      headline: c.now.pages?.home?.headline || null,
      dark_hero: c.now.pages?.home?.hero?.dark ?? null,
      primary: c.now.design?.roles?.primary || null,
      font: c.now.design?.roles?.fontHeading || null,
      plans: (c.now.pages?.pricing?.pricing?.plans || []).length || null,
    } : null,
  };
}

/**
 * The finished brief.
 *   plan   planBrief() output
 *   copy   writeLead() output (items in lead order)
 */
export function finishBrief({ id, watchlist, plan, copy, weekKey, now = new Date(), branding = null }) {
  const end = new Date(now);
  const start = new Date(end.getTime() - 7 * DAY);
  const lead = plan.lead.map((c, i) => {
    const words = copy?.items?.[i] || { what: whatLine(c, c.competitor_name), why: '', source: { what: 'template', why: 'template' } };
    return {
      change_id: c.id,
      competitor: { id: c.competitor_id, name: c.competitor_name, own: !!c.own },
      kind: c.kind, category: c.category, severity: c.severity, confidence: c.confidence, importance: c.importance,
      page: c.page, url: c.url,
      what: words.what, why: words.why, source: words.source,
      from: c.from ?? null, to: c.to ?? null,
      shots: { before: !!c.shots?.before, after: !!c.shots?.after },
    };
  });
  const ranked = plan.ranked;
  const sections = plan.competitors.map((c) => sectionFor(c, ranked))
    .sort((a, b) => Number(a.competitor.own) - Number(b.competitor.own) || b.high - a.high || b.count - a.count || a.competitor.name.localeCompare(b.competitor.name));
  return {
    v: BRIEF_VERSION,
    id,
    week: weekKey,
    period: { from: start.toISOString(), to: end.toISOString() },
    generated_at: end.toISOString(),
    watchlist: { id: watchlist.id, name: watchlist.name },
    title: 'What changed in your market this week',
    stats: {
      competitors: plan.competitors.filter((c) => !c.own).length,
      changes: ranked.length,
      high: ranked.filter((x) => x.severity === 'high').length,
      pricing: ranked.filter((x) => x.category === 'pricing').length,
      launches: ranked.filter((x) => x.category === 'launch').length,
    },
    lead,
    sections,
    trends: plan.trends.map((t) => ({ id: t.id, kind: t.kind, text: t.text })),
    cost: copy?.cost || { usd: 0, input_tokens: 0, output_tokens: 0, model: null },
    copy: { ai: lead.filter((l) => l.source?.what === 'ai').length, template: lead.filter((l) => l.source?.what !== 'ai').length, dropped: (copy?.dropped || []).length },
    branding,
  };
}

// ---- screenshot links -------------------------------------------------------

// Before/after crops are served by /api/intel/shots with an HMAC over the
// change id and side, so an email client can load them without a session and
// nobody can enumerate other changes.
function sign(secret, changeId, side) {
  return createHmac('sha256', secret).update(`intel-shot:${changeId}:${side}`).digest('base64url').slice(0, 32);
}
export function shotToken(changeId, side, secret) {
  if (!secret) throw new Error('INTEL_SHOT_SECRET (or WORKER_HMAC_SECRET) is not set');
  return sign(secret, changeId, side);
}
export function verifyShotToken(changeId, side, token, secret) {
  if (!secret || !changeId || !token || !['before', 'after'].includes(side)) return false;
  const a = Buffer.from(sign(secret, changeId, side));
  const b = Buffer.from(String(token));
  return a.length === b.length && timingSafeEqual(a, b);
}
export function shotUrlFor(apiBase, secret) {
  const base = String(apiBase || 'https://api.designlang.app').replace(/\/$/, '');
  return (changeId, side) => `${base}/api/intel/shots?c=${encodeURIComponent(changeId)}&s=${side}&t=${shotToken(changeId, side, secret)}`;
}

export function briefUrl(siteUrl, id) {
  return `${String(siteUrl || 'https://designlang.app').replace(/\/$/, '')}/brief/${encodeURIComponent(id)}`;
}
