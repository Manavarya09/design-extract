// Chromium safety: a shared browser pool with a crash/restart guard, and a
// reaper that enforces a memory cap per browser.
//
// The pool (used for PDFs and the readiness probe) keeps one Chromium and
// hands out leases. Every lease gets its own pages, and therefore its own
// context (Playwright's browser.newPage() makes a fresh context), which is
// closed when the lease is released: contexts are never shared between jobs
// or users. The engine's extractions launch a fresh browser per run and do
// not use the pool, which is the strongest isolation there is.
//
// Crash guard: if the browser disconnects the pool forgets it and the next
// lease launches a new one. More than maxRestarts launches inside
// restartWindowMs trips a cooldown so a crash loop cannot eat the CPU.
// Recycling: a browser is retired after maxLeases leases or maxAgeMs, closing
// once its last lease is released.

import { readdir, readFile } from 'node:fs/promises';
import { shared } from './context.js';

export class PoolUnavailableError extends Error {
  constructor(msg) { super(msg); this.name = 'PoolUnavailableError'; this.code = 'BROWSER_UNAVAILABLE'; }
}

export function createBrowserPool({
  launch,
  maxLeases = 100,
  maxAgeMs = 30 * 60_000,
  maxRestarts = 5,
  restartWindowMs = 5 * 60_000,
  cooldownMs = 60_000,
  now = Date.now,
  log = () => {},
} = {}) {
  let current = null;       // { browser, leases, served, bornAt, retiring, dead }
  let launching = null;
  let launches = [];        // timestamps
  let blockedUntil = 0;
  const open = new Set();   // entries with leases still out

  async function closeEntry(e) {
    open.delete(e);
    try { await e.browser.close(); } catch { /* already gone */ }
  }

  async function start() {
    const t = now();
    if (t < blockedUntil) throw new PoolUnavailableError('browser is restarting too often; try again shortly');
    launches = launches.filter((l) => t - l < restartWindowMs);
    if (launches.length >= maxRestarts) {
      blockedUntil = t + cooldownMs;
      log('browser pool: crash loop, cooling down', { launches: launches.length });
      throw new PoolUnavailableError('browser is restarting too often; try again shortly');
    }
    launches.push(t);
    const browser = await launch();
    const entry = { browser, leases: 0, served: 0, bornAt: now(), retiring: false, dead: false };
    browser.on?.('disconnected', () => {
      entry.dead = true;
      if (current === entry) current = null;
      open.delete(entry);
      log('browser pool: browser disconnected');
    });
    return entry;
  }

  async function get() {
    if (current && !current.dead && !current.retiring) {
      if (current.served >= maxLeases || now() - current.bornAt > maxAgeMs) {
        const old = current;
        old.retiring = true;
        current = null;
        if (old.leases === 0) closeEntry(old);
      } else {
        return current;
      }
    }
    if (!launching) {
      launching = start().then((e) => { current = e; return e; }).finally(() => { launching = null; });
    }
    return launching;
  }

  return {
    async lease() {
      const entry = await get();
      entry.leases += 1;
      entry.served += 1;
      open.add(entry);
      const pages = new Set();
      let released = false;
      return {
        browser: entry.browser,
        // A page in its own fresh context, closed with the lease.
        async newPage(opts) {
          const page = await entry.browser.newPage(opts);
          pages.add(page);
          return page;
        },
        async release() {
          if (released) return;
          released = true;
          for (const p of pages) { try { await p.close(); } catch { /* browser gone */ } }
          pages.clear();
          entry.leases -= 1;
          if (entry.retiring && entry.leases === 0) await closeEntry(entry);
        },
      };
    },
    // Opens and closes a page: proof the browser can still do work.
    async probe() {
      const lease = await this.lease();
      try {
        const page = await lease.newPage();
        await page.setContent('<p>ok</p>');
        return true;
      } finally {
        await lease.release();
      }
    },
    async warm() { const l = await this.lease(); await l.release(); },
    stats: () => ({
      running: !!current && !current.dead, leases: current?.leases ?? 0, served: current?.served ?? 0,
      ageMs: current ? now() - current.bornAt : 0, recentLaunches: launches.filter((l) => now() - l < restartWindowMs).length,
      blocked: now() < blockedUntil,
    }),
    async close() {
      const all = new Set([...open, current].filter(Boolean));
      current = null;
      for (const e of all) await closeEntry(e);
    },
  };
}

// The pool every caller in this process shares. It launches what pdf.js used
// to launch: local Chromium, behind the egress proxy in hosted mode.
export function sharedBrowserPool() {
  return shared('browser-pool', () => createBrowserPool({
    launch: async () => {
      const { chromium } = await import('playwright-core');
      const { getLocalBrowserOptions, openBrowser } = await import('../browser.js');
      const { hostedGuardEnabled, getHostedGuard } = await import('../net-guard.js');
      const hosted = hostedGuardEnabled() ? await getHostedGuard() : null;
      const extras = hosted ? { proxy: { server: hosted.egressProxy, bypass: '<-loopback>' } } : {};
      return openBrowser(chromium, await getLocalBrowserOptions(), extras);
    },
    log: (msg, f) => console.warn(`[browser-pool] ${msg}`, f ? JSON.stringify(f) : ''),
  }));
}

// ---- memory cap ----------------------------------------------------------

const CHROME_COMM = /(chrom|headless_shell)/i;

// Reads /proc (Linux). Returns [{ pid, ppid, rssBytes, isRoot }] for Chromium processes.
export async function readChromiumProcs(procDir = '/proc', pageSize = 4096) {
  let names;
  try { names = await readdir(procDir); } catch { return []; }
  const out = [];
  await Promise.all(names.filter((n) => /^\d+$/.test(n)).map(async (n) => {
    try {
      const stat = await readFile(`${procDir}/${n}/stat`, 'utf8');
      const m = /^\d+ \((.*)\) \S (\d+)/.exec(stat);
      if (!m || !CHROME_COMM.test(m[1])) return;
      const statm = await readFile(`${procDir}/${n}/statm`, 'utf8');
      const cmd = await readFile(`${procDir}/${n}/cmdline`, 'utf8').catch(() => '');
      out.push({ pid: Number(n), ppid: Number(m[2]), rssBytes: Number(statm.split(' ')[1]) * pageSize, isRoot: !cmd.includes('--type=') });
    } catch { /* process exited while reading */ }
  }));
  return out;
}

// Groups processes under their browser root and returns the roots over capBytes.
export function overCap(procs, capBytes) {
  const byPid = new Map(procs.map((p) => [p.pid, p]));
  const rootOf = (p) => {
    let cur = p;
    for (let i = 0; i < 6 && cur; i++) { if (cur.isRoot) return cur.pid; cur = byPid.get(cur.ppid); }
    return null;
  };
  const totals = new Map();
  for (const p of procs) {
    const root = rootOf(p);
    if (root != null) totals.set(root, (totals.get(root) || 0) + p.rssBytes);
  }
  return [...totals].filter(([, rss]) => rss > capBytes).map(([pid, rssBytes]) => ({ pid, rssBytes, procs: procs.filter((p) => rootOf(p) === pid) }));
}

export function createReaper({
  capBytes, intervalMs = 5000, read = readChromiumProcs, kill = (pid) => process.kill(pid, 'SIGKILL'),
  onKill = () => {},
} = {}) {
  let timer = null;
  async function sweep() {
    const killed = [];
    for (const b of overCap(await read(), capBytes)) {
      for (const p of [...b.procs].sort((a) => (a.pid === b.pid ? 1 : -1))) { try { kill(p.pid); } catch { /* gone */ } }
      killed.push({ pid: b.pid, rssBytes: b.rssBytes });
      try { onKill(b); } catch { /* observer only */ }
    }
    return killed;
  }
  return {
    sweep,
    start() { if (!timer) { timer = setInterval(() => sweep().catch(() => {}), intervalMs); timer.unref?.(); } },
    stop() { clearInterval(timer); timer = null; },
  };
}
