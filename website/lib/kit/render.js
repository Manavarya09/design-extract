// Render a generated component in headless Chromium and screenshot it.
//
// Local only. The context is offline, service workers are blocked, and every
// request goes through a guard that allows nothing but about:, data: and blob:
// (the page is set with setContent, so it makes no request at all). It is the
// same kind of guard the source capture runs behind, in its strictest form.
// The document is the sandbox-grade one from preview.js, with its CSP.

import { sampleHtml, KINDS } from './defs.js';
import { buildKitDoc } from './preview.js';

const LOCAL_ONLY = /^(about|data|blob):/i;

/** A request guard that allows only local schemes. */
export function localOnlyGuard(inner = null) {
  return async (url) => LOCAL_ONLY.test(String(url)) && (inner ? (await inner(url)) === true : true);
}

/**
 * @param deps { chromium, launchOptions, installRequestGuard, innerGuard }
 * @returns {{ render(job): Promise<Buffer>, close(): Promise<void> }}
 */
export async function openRenderer(deps) {
  const browser = await deps.chromium.launch({ headless: true, ...(deps.launchOptions || {}) });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true, serviceWorkers: 'block', acceptDownloads: false, colorScheme: 'light' });
  await deps.installRequestGuard(context, localOnlyGuard(deps.innerGuard));
  const page = await context.newPage();

  return {
    /** job = { defs, vars, kind, variant?, size?, state?, texts?, box?, backdrop? } -> PNG of the component */
    async render(job) {
      const { defs, vars, kind, box, backdrop } = job;
      const spec = KINDS[kind];
      const body = sampleHtml(kind, defs[kind], { variant: job.variant, size: job.size, state: job.state, texts: job.texts, button: defs.button });
      const width = spec.inline ? null : Math.max(240, Math.min(2000, box?.w || 960));
      const doc = buildKitDoc({ vars, defs, body, background: backdrop || '#ffffff', pad: 0, width });
      await page.setViewportSize({ width: Math.max(320, (width || box?.w || 400) + 40), height: 900 });
      await page.setContent(doc, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      const el = page.locator('#dl-host > *').first();
      return el.screenshot({ type: 'png', animations: 'disabled', timeout: 8000 });
    },
    async close() {
      try { await context.close(); } catch { /* already closed */ }
      try { await browser.close(); } catch { /* already closed */ }
    },
  };
}
