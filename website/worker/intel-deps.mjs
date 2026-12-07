// The real dependencies of intel.mjs and intel-brief.mjs: Supabase (service
// role), one shared Chromium for intel checks, the disk, and the network
// guard. Built on the monitor worker's deps (email, Slack, worker_state).
//
// Network: every page the browser loads goes through the hosted request
// guard (installRequestGuard, the same check every request of a monitor
// extraction gets) and, on the hosted server, through the pinned egress
// proxy. robots.txt and sitemaps use safety.guardedGet / guardedFetchFor:
// same site only, every redirect hop re-checked, connected to the checked IP.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { assertPublicUrl, createHostChecker, createRequestGuard, hostedEngineOptions, hostedGuardEnabled } from '../lib/net-guard.js';
import { getLocalBrowserOptions } from '../lib/browser.js';
import { captureCompetitor } from '../lib/intel/capture.js';
import { guardedFetchFor, guardedGet } from '../lib/intel/safety.js';
import { intelLimits } from '../lib/intel/plan.js';
import { shotUrlFor, verifyShotToken } from '../lib/intel/brief.js';
import { buildInstantSlack, renderInstantEmail } from '../lib/intel/render.js';
import { enrichStack } from '../lib/stack-xray/probe.js';
import { aiEnv, createAI, resolveProvider } from '../lib/ai/provider.js';
import { ROBOTS_MAX_BYTES } from '../lib/monitor-logic.js';

const DESIGN_TIMEOUT_MS = 90_000;
const DAY = 86_400_000;

function must({ data, error }, what) {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

const safeId = (s) => /^[0-9a-f-]{36}$/.test(String(s)) ? String(s) : null;
const KIND = /^[a-z]{3,12}$/;

export async function createIntelDeps(base, db, env = process.env) {
  const dataDir = env.DATA_DIR || null;
  const hosted = hostedGuardEnabled(env);
  const checker = createHostChecker({ cacheMs: 30_000 });
  const guard = hosted ? await hostedEngineOptions() : { requestGuard: createRequestGuard({ checker, cacheMs: 30_000 }), egressProxy: null };
  const ua = base.userAgent || 'designlang-bot';
  const secret = env.INTEL_SHOT_SECRET || env.WORKER_HMAC_SECRET || '';
  const sel = resolveProvider(aiEnv(env));
  const ai = sel ? createAI({ ...sel, env: aiEnv(env) }) : null;

  let browserP = null;
  const browser = async () => {
    if (!browserP) {
      browserP = (async () => {
        const { launchChromium } = await import('../../src/browser.js');
        const opts = await getLocalBrowserOptions();
        return launchChromium({
          ...(opts.executablePath && { executablePath: opts.executablePath }),
          args: opts.browserArgs || [],
          ...(guard.egressProxy && { proxy: { server: guard.egressProxy } }),
        });
      })().catch((err) => { browserP = null; throw err; });
    }
    const b = await browserP;
    if (!b.isConnected()) { browserP = null; return browser(); }
    return b;
  };
  const { installRequestGuard } = await import('../../src/crawler.js');
  const { fetchSitemapUrls } = await import('../../src/discovery.js');
  const { toSnapshot } = await import('../../src/snapshot/index.js');

  async function design(url) {
    const { extractDesignLanguage } = await import('../../src/index.js');
    const opts = await getLocalBrowserOptions();
    const run = extractDesignLanguage(url, { ...opts, userAgent: ua, requestGuard: guard.requestGuard, ...(guard.egressProxy && { egressProxy: guard.egressProxy }) });
    run.catch(() => {});
    let timer;
    const d = await Promise.race([run, new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('design read timed out')), DESIGN_TIMEOUT_MS); })]).finally(() => clearTimeout(timer));
    await enrichStack(d, url);
    if (d?.meta) delete d.meta.viewportShot;
    return toSnapshot(d, { url, viewport: { w: 1440, h: 900 } });
  }

  const dir = (...p) => (dataDir ? join(dataDir, 'intel', ...p) : null);

  const deps = {
    ...base,
    ai,
    shotUrl: secret ? shotUrlFor(base.apiBase, secret) : null,
    verifyShot: (id, side, t) => verifyShotToken(id, side, t, secret),
    assertPublicUrl: (u) => assertPublicUrl(u, { checker }),
    async fetchRobots(url) {
      const origin = new URL(url).origin;
      const r = await guardedGet(`${origin}/robots.txt`, { site: origin, checker, userAgent: ua, maxBytes: ROBOTS_MAX_BYTES });
      return r.ok ? r.text : null;
    },
    claimIntel: async (n) => must(await db.rpc('claim_intel_jobs', { p_limit: n }), 'claim_intel_jobs') || [],
    async capture({ origin, pages, only, design: withDesign, sitemap, prevSitemap, allowPages }) {
      const site = new URL(origin).origin;
      return captureCompetitor({
        browser: await browser(), origin, pages, only, prevSitemap, allowPages, userAgent: ua,
        requestGuard: guard.requestGuard, installGuard: installRequestGuard,
        design: withDesign ? design : null,
        sitemap: sitemap ? (o) => fetchSitemapUrls(`${site}/`, { fetchImpl: guardedFetchFor({ site, checker }), requestGuard: guard.requestGuard, timeoutMs: 6000, maxUrls: 3000 }) : null,
      });
    },
    async saveCapture({ competitor, kind, data, shots }) {
      return must(await db.from('intel_captures').insert({ competitor_id: competitor.id, workspace_id: competitor.workspace_id, kind, data, shots }).select('id').single(), 'save capture').id;
    },
    async writeShots(captureId, shots) {
      const d = dir('captures', safeId(captureId) || 'x');
      if (!d || !safeId(captureId)) return;
      await mkdir(d, { recursive: true });
      for (const [kind, buf] of Object.entries(shots)) if (KIND.test(kind) && buf) await writeFile(join(d, `${kind}.jpg`), buf);
    },
    async loadShot(captureId, kind) {
      const d = dir('captures', safeId(captureId) || 'x');
      if (!d || !safeId(captureId) || !KIND.test(kind)) return null;
      return readFile(join(d, `${kind}.jpg`)).catch(() => null);
    },
    loadCapture: async (id) => (await db.from('intel_captures').select('id, data').eq('id', id).maybeSingle()).data || null,
    async planFor(workspaceId) {
      return must(await db.rpc('workspace_plan_key', { p_ws: workspaceId }), 'workspace_plan_key') || 'free';
    },
    async insertChange(row) {
      return must(await db.from('intel_changes').insert(row).select('id').single(), 'insert change').id;
    },
    async writeCrops(changeId, crops) {
      const d = dir('changes');
      if (!d || !safeId(changeId)) return;
      await mkdir(d, { recursive: true });
      if (crops.before) await writeFile(join(d, `${changeId}-before.webp`), crops.before);
      if (crops.after) await writeFile(join(d, `${changeId}-after.webp`), crops.after);
    },
    async readCrop(changeId, side) {
      const d = dir('changes');
      if (!d || !safeId(changeId) || !['before', 'after'].includes(side)) return null;
      return readFile(join(d, `${changeId}-${side}.webp`)).catch(() => null);
    },
    async updateCompetitor(id, patch) {
      must(await db.from('intel_competitors').update(patch).eq('id', id), 'update competitor');
    },
    async instantEnabled(watchlistId) {
      return !!(await db.from('intel_watchlists').select('instant_alerts').eq('id', watchlistId).maybeSingle()).data?.instant_alerts;
    },
    async instantSentToday(workspaceId, at) {
      const { count } = await db.from('intel_changes').select('id', { count: 'exact', head: true })
        .eq('workspace_id', workspaceId).gte('alerted_at', new Date(at.getTime() - DAY).toISOString());
      return count || 0;
    },
    async markAlerted(id, at) {
      must(await db.from('intel_changes').update({ alerted_at: at.toISOString() }).eq('id', id), 'mark alerted');
    },
    async sendInstant({ comp, change, what, why }) {
      const wl = (await db.from('intel_watchlists').select('user_id, workspace_id').eq('id', comp.watchlist_id).maybeSingle()).data;
      if (!wl) return;
      const member = (await db.rpc('has_ws_role', { p_ws: wl.workspace_id, p_user: wl.user_id, p_min: 'viewer' })).data;
      if (!member) return;
      const profileUrl = `${base.siteUrl}/intel/competitor?id=${comp.id}`;
      const competitor = { id: comp.id, name: comp.name };
      const branding = await deps.brandingForWorkspace(wl.workspace_id);
      const shotUrl = deps.shotUrl;
      await base.notifySlack?.(wl.user_id, 'alert', buildInstantSlack({ change, competitor, what, why, profileUrl, shotUrl }));
      const to = await deps.userEmail(wl.user_id);
      if (to) {
        const msg = renderInstantEmail({ change, competitor, what, why, siteUrl: base.siteUrl, profileUrl, shotUrl, branding, manageUrl: `${base.siteUrl}/intel` });
        const res = await base.sendEmail({ to, ...msg });
        if (res.sent || res.logged) await base.countEmail();
      }
    },
    userEmail: async (id) => (await db.from('profiles').select('email').eq('id', id).maybeSingle()).data?.email || null,
    // White label: an Agency workspace's owner's brand.
    async brandingForWorkspace(workspaceId) {
      const plan = await deps.planFor(workspaceId);
      if (!intelLimits(plan).whiteLabel) return null;
      const owner = (await db.from('workspaces').select('owner_id').eq('id', workspaceId).maybeSingle()).data?.owner_id;
      if (!owner) return null;
      return (await db.from('agency_brands').select('name, logo, primary_color, accent_color, footer, show_credit').eq('user_id', owner).maybeSingle()).data || null;
    },

    // ---- the Monday brief ----
    intelDueBriefs: async (week) => must(await db.rpc('intel_due_briefs', { p_week: week, p_limit: 50 }), 'intel_due_briefs') || [],
    async briefData(wl, now) {
      const comps = must(await db.from('intel_competitors').select('id, url, name, role, baseline_capture, created_at')
        .eq('watchlist_id', wl.id).order('created_at'), 'competitors') || [];
      const within = [];
      for (const c of comps) if ((await db.rpc('intel_within_cap', { p_competitor: c.id })).data) within.push(c);
      const since90 = new Date(now.getTime() - 90 * DAY).toISOString();
      const since7 = new Date(now.getTime() - 7 * DAY).toISOString();
      const competitors = [];
      for (const c of within) {
        const latest = (await db.from('intel_captures').select('data').eq('competitor_id', c.id).order('captured_at', { ascending: false }).limit(1).maybeSingle()).data?.data || null;
        const old = (await db.from('intel_captures').select('data').eq('competitor_id', c.id).lte('captured_at', since90).order('captured_at', { ascending: false }).limit(1).maybeSingle()).data?.data
          || (await db.from('intel_captures').select('data').eq('competitor_id', c.id).order('captured_at').limit(1).maybeSingle()).data?.data || null;
        const changes = must(await db.from('intel_changes').select('id, key, category, kind, severity, confidence, importance, page, url, from_value, to_value, facts, shots, confirmed_at, detected_at')
          .eq('competitor_id', c.id).gte('confirmed_at', since90).order('confirmed_at', { ascending: false }).limit(200), 'changes') || [];
        const shaped = changes.map((x) => ({ ...x, from: x.from_value, to: x.to_value, confidence: Number(x.confidence) }));
        competitors.push({
          id: c.id, url: c.url, name: c.name, own: c.role === 'own', now: latest, quarterAgo: old,
          changes90: shaped, changesWeek: shaped.filter((x) => x.confirmed_at >= since7),
        });
      }
      return { competitors, branding: await deps.brandingForWorkspace(wl.workspace_id) };
    },
    async saveBrief({ id, watchlist, week, brief, url }) {
      const { error } = await db.from('intel_briefs').insert({
        id, watchlist_id: watchlist.id, workspace_id: watchlist.workspace_id, user_id: watchlist.user_id, week,
        title: brief.title, url, change_count: brief.stats.changes, data: brief,
        cost_usd: brief.cost.usd || 0, input_tokens: brief.cost.input_tokens || 0, output_tokens: brief.cost.output_tokens || 0, model: brief.cost.model,
      });
      if (error?.code === '23505') return false;
      if (error) throw new Error(`save brief: ${error.message}`);
      return true;
    },
    async markBriefSent(id, { emailed, slacked, at }) {
      must(await db.from('intel_briefs').update({ ...(emailed && { emailed_at: at.toISOString() }), ...(slacked && { slacked_at: at.toISOString() }) }).eq('id', id), 'mark brief sent');
    },
    async markBriefWeek(id, week) {
      must(await db.from('intel_watchlists').update({ last_brief_week: week }).eq('id', id), 'mark brief week');
    },
    pruneIntel: async () => must(await db.rpc('prune_intel_captures'), 'prune_intel_captures'),
    async closeBrowser() { if (browserP) (await browserP.catch(() => null))?.close().catch(() => {}); browserP = null; },
  };
  return deps;
}
