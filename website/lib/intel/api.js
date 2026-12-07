// The Market Intel API: input checks, error mapping, membership, and the
// read models the /intel pages show. Routes in app/api/intel/** are thin
// wrappers over these. `db` is the service-role client; every read is scoped
// to workspaces the caller belongs to right now (has_ws_role), never by
// user_id alone.

import { normalizeUrl, isUuid } from '../compete/input.js';
import { competitorName } from './detect.js';
import { isBriefId } from './brief.js';
import { priceLabel } from './pricing.js';
import { bareHost } from './safety.js';

export { isUuid, isBriefId };

const ERRORS = {
  not_member: [404, 'That watchlist was not found.'],
  watchlist_not_found: [404, 'That watchlist was not found.'],
  pro_only: [402, 'Market Intel is on Pro, Team and Agency.'],
  watchlist_limit: [409, 'Your plan has no room for another watchlist.'],
  competitor_limit: [409, 'Your plan watches no more competitors. Remove one, or upgrade for more.'],
  own_exists: [409, 'This watchlist already has your site.'],
  duplicate: [409, 'That site is already on this watchlist.'],
  bad_name: [400, 'Give the watchlist a name of up to 60 characters.'],
};

export function mapIntelError(err) {
  const msg = String(err?.message || '');
  const key = Object.keys(ERRORS).find((k) => msg.includes(k));
  if (key) return { status: ERRORS[key][0], code: key, error: ERRORS[key][1] };
  return { status: 500, code: 'server_error', error: 'Something went wrong. Try again.' };
}

const clean = (s, n = 60) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/** A competitor address as its origin: "linear.app/pricing" -> "https://linear.app". */
export function siteOrigin(raw) {
  const u = normalizeUrl(raw);
  if (!u) return null;
  const x = new URL(u);
  return { origin: `${x.protocol}//${x.host.toLowerCase()}`, host: bareHost(x.hostname) };
}

/** POST /api/intel/watchlists { name, workspace_id?, own?, competitors: [url] } */
export function parseCreateWatchlist(body) {
  if (!body || typeof body !== 'object') return { ok: false, code: 'bad_request', error: 'Send a JSON body.' };
  const name = clean(body.name) || 'My market';
  const competitors = (Array.isArray(body.competitors) ? body.competitors : []).map((x) => String(x || '').trim()).filter(Boolean);
  if (competitors.length > 100) return { ok: false, code: 'bad_request', error: 'Add at most 100 competitors at once.' };
  const sites = [];
  const seen = new Set();
  for (const raw of competitors) {
    const s = siteOrigin(raw);
    if (!s) return { ok: false, code: 'bad_url', error: `${clean(raw, 80)} is not a web address.` };
    if (seen.has(s.host)) continue;
    seen.add(s.host);
    sites.push({ ...s, role: 'competitor' });
  }
  let own = null;
  if (body.own) {
    own = siteOrigin(body.own);
    if (!own) return { ok: false, code: 'bad_url', error: 'Your site is not a web address.' };
    if (seen.has(own.host)) return { ok: false, code: 'bad_sites', error: 'Your site is also in the competitor list.' };
  }
  const ws = body.workspace_id == null ? null : String(body.workspace_id);
  if (ws && !isUuid(ws)) return { ok: false, code: 'bad_request', error: 'Unknown workspace.' };
  return { ok: true, value: { name, workspace_id: ws, sites, own } };
}

/** PATCH /api/intel/watchlists/:id */
export function parseUpdateWatchlist(body) {
  if (!body || typeof body !== 'object') return { ok: false, code: 'bad_request', error: 'Send a JSON body.' };
  const patch = {};
  if (body.name !== undefined) { const n = clean(body.name); if (!n) return { ok: false, code: 'bad_name', error: ERRORS.bad_name[1] }; patch.name = n; }
  for (const k of ['brief_email', 'brief_slack', 'instant_alerts']) if (body[k] !== undefined) patch[k] = body[k] === true;
  return Object.keys(patch).length ? { ok: true, value: patch } : { ok: false, code: 'bad_request', error: 'Nothing to change.' };
}

export const FEED_CATEGORIES = ['pricing', 'launch', 'content', 'design', 'tech'];
export function parseFeedQuery(params) {
  const g = (k) => params.get(k) || null;
  const category = g('category');
  const severity = g('severity');
  const competitor = g('competitor');
  const before = g('before');
  return {
    category: FEED_CATEGORIES.includes(category) ? category : null,
    severity: ['high', 'medium', 'low'].includes(severity) ? severity : null,
    competitor: isUuid(competitor) ? competitor : null,
    before: before && !Number.isNaN(Date.parse(before)) ? new Date(before).toISOString() : null,
    limit: Math.min(100, Math.max(1, Number(g('limit')) || 40)),
  };
}

// ---- membership ---------------------------------------------------------------

export async function memberWorkspaces(db, userId) {
  const { data: personal } = await db.rpc('ensure_personal_workspace', { p_user: userId });
  const { data, error } = await db.from('workspace_members').select('workspace_id, role').eq('user_id', userId);
  if (error) throw error;
  const map = new Map((data || []).map((m) => [m.workspace_id, m.role]));
  if (personal && !map.has(personal)) map.set(personal, 'owner');
  return map;
}

const RANK = { owner: 4, admin: 3, editor: 2, viewer: 1 };
export const canEdit = (role) => (RANK[role] || 0) >= 2;

/** The watchlist if the caller is in its workspace now: { watchlist, role } or null. */
export async function watchlistFor(db, userId, id) {
  if (!isUuid(id)) return null;
  const { data: wl } = await db.from('intel_watchlists').select('*').eq('id', id).maybeSingle();
  if (!wl) return null;
  const { data: role } = await db.rpc('member_role', { p_ws: wl.workspace_id, p_user: userId });
  return role ? { watchlist: wl, role } : null;
}

// ---- read models -----------------------------------------------------------------

export function competitorView(c) {
  return {
    id: c.id, url: c.url, host: c.host, name: c.name || competitorName(c.url), role: c.role, status: c.status,
    pages: (c.pages || []).map((p) => ({ kind: p.kind, url: p.url })),
    last_checked_at: c.last_checked_at, next_run_at: c.next_run_at, last_error: c.status === 'active' ? null : c.last_error,
    pending: c.pending?.items?.length || 0,
  };
}

export function changeView(x, names = new Map()) {
  return {
    id: x.id, competitor_id: x.competitor_id, competitor: names.get(x.competitor_id) || null,
    category: x.category, kind: x.kind, severity: x.severity, confidence: Number(x.confidence), importance: x.importance,
    page: x.page, url: x.url, from: x.from_value, to: x.to_value, facts: x.facts, shots: x.shots || {},
    confirmations: x.confirmations, detected_at: x.detected_at, confirmed_at: x.confirmed_at,
  };
}

/** Pricing over time from a competitor's captures: one row per distinct table. */
export function pricingHistory(captures) {
  const rows = [];
  let last = null;
  for (const c of [...(captures || [])].sort((a, b) => Date.parse(a.captured_at) - Date.parse(b.captured_at))) {
    const plans = c.pricing?.plans;
    if (!plans?.length) continue;
    const sig = plans.map((p) => `${p.name}=${priceLabel(p.price)}`).join('|');
    if (sig === last) continue;
    last = sig;
    rows.push({ at: c.captured_at, plans: plans.map((p) => ({ name: p.name, price: priceLabel(p.price), badge: p.badge || null })) });
  }
  return rows;
}

const VERB = /^(start|try|get|book|request|talk|contact|sign|join|see|watch|explore|build|deploy|create|download|learn)\b/i;

/** The "design DNA" card: palette, type, shape and voice, from one capture. */
export function designDna(capture) {
  if (!capture) return null;
  const d = capture.design || {};
  const home = capture.pages?.home || {};
  const palette = [d.roles?.primary, d.roles?.accent, d.roles?.text, d.roles?.background, ...(d.colors || []).map((c) => c.hex)]
    .filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).slice(0, 6);
  const radii = (d.radii || []).slice(0, 4);
  const words = String(home.headline || '').split(/\s+/).filter(Boolean);
  const ctas = home.ctas || [];
  return {
    palette,
    dark: home.hero?.dark ?? null,
    type: { heading: d.roles?.fontHeading || null, body: d.roles?.fontBody || null, sizes: (d.sizes || []).slice(-3) },
    shape: { radii, button: d.componentStyles?.buttons?.radius ?? null },
    voice: {
      headline: home.headline || null,
      headline_words: words.length || null,
      case: !words.length ? null : words.filter((w) => /^[A-Z]/.test(w)).length > words.length * 0.6 ? 'Title Case' : 'Sentence case',
      ctas,
      motion: ctas.some((c) => /\b(sales|demo|contact|talk)\b/i.test(c)) && ctas.some((c) => /\b(free|start|try|sign up|deploy|get started)\b/i.test(c)) ? 'self-serve and sales'
        : ctas.some((c) => /\b(sales|demo|contact|talk)\b/i.test(c)) ? 'sales-led' : ctas.some((c) => VERB.test(c)) ? 'self-serve' : null,
    },
    stack: (d.stack || []).map((s) => ({ id: s.id, group: s.group, version: s.v || null })),
  };
}

/** Time Machine history for the profile: a few points since 2019, if a finished job exists for this host. */
export function timeMachineSample(job, { max = 8 } = {}) {
  if (!job || job.status !== 'done') return null;
  const ok = (job.timeline || []).filter((e) => e.status === 'ok' && (e.date || '') >= '2019');
  if (!ok.length) return null;
  const step = Math.max(1, Math.ceil(ok.length / max));
  return {
    job_id: job.id,
    points: ok.filter((_, i) => i % step === 0 || i === ok.length - 1).map((e) => ({
      date: e.date, colors: (e.strip || []).map((c) => c.hex).slice(0, 5), font: e.roles?.fontHeading || e.type?.[0]?.family || null,
    })),
    rebrands: (job.rebrands || []).map((r) => ({ date: r.date || r.to?.date || r.at || null })).slice(0, 6),
  };
}
