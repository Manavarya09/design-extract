// A guarded browser for the deep captures (responsive, interactions).
//
// Mirrors how crawlPage opens a browser so the hosted network guard applies
// to every request these captures make: the same request guard on every
// context, the same egress proxy on launch, no downloads and no service
// workers when guarded. With no guard (the CLI) it is a plain launch.

import { chromium } from 'playwright';
import { launchChromium } from '../browser.js';
import { waitForFonts } from '../utils/fonts-ready.js';
import { installRequestGuard, resolveGuard } from '../crawler.js';

export class DeepCaptureError extends Error {
  constructor(message, code = 'deep_failed') {
    super(message);
    this.code = code;
  }
}

/** Resolve a promise or give up after ms, returning `fallback`. */
export async function withDeadline(promise, ms, fallback = null) {
  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve(fallback), ms); });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Open a browser. Returns { browser, guarded, newContext(extra), close() }.
 * Options: executablePath, browserArgs, channel, wsEndpoint, requestGuard,
 * egressProxy, headers, cookies, insecure.
 */
export async function openSession(options = {}) {
  const {
    executablePath, browserArgs, channel, wsEndpoint, requestGuard, egressProxy,
    headers, cookies, insecure = false,
  } = options;
  const { guard, proxy } = await resolveGuard(requestGuard, egressProxy);
  const guarded = !!(guard || proxy);
  if (guarded && wsEndpoint) {
    throw new DeepCaptureError('request guard cannot be used with a remote browser (browserless wsEndpoint)', 'guard_remote');
  }
  const launchArgs = [...(browserArgs || []), '--disable-dev-shm-usage'];
  if (insecure) launchArgs.push('--ignore-certificate-errors', '--ignore-ssl-errors');

  const browser = wsEndpoint
    ? await chromium.connectOverCDP(wsEndpoint, { timeout: 30000 })
    : await launchChromium({
      headless: true,
      ...(executablePath && { executablePath }),
      ...(channel && { channel }),
      args: launchArgs,
      ...(proxy && { proxy: { server: proxy, bypass: '<-loopback>' } }),
    });

  const contexts = new Set();
  return {
    browser,
    guarded,
    async newContext(extra = {}) {
      const context = await browser.newContext({
        colorScheme: 'light',
        ignoreHTTPSErrors: insecure,
        ...(headers && { extraHTTPHeaders: headers }),
        ...(guarded && { acceptDownloads: false, serviceWorkers: 'block' }),
        ...extra,
      });
      if (guard) await installRequestGuard(context, guard);
      if (cookies && cookies.length) {
        await context.addCookies(cookies.map((c) => (typeof c === 'string'
          ? { name: c.split('=')[0], value: c.split('=').slice(1).join('='), url: options.url }
          : c))).catch(() => {});
      }
      contexts.add(context);
      return context;
    },
    async close() {
      for (const c of contexts) { try { await c.close(); } catch { /* already closed */ } }
      try { await browser.close(); } catch { /* already closed */ }
    },
  };
}

/** Navigate and let the page settle, bounded. Throws if the first load fails. */
export async function loadAndSettle(page, url, { gotoTimeoutMs = 25000, idleMs = 4000, fonts = true } = {}) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: gotoTimeoutMs });
  await page.waitForLoadState('networkidle', { timeout: idleMs }).catch(() => {});
  if (fonts) await waitForFonts(page);
}
