// Reading a page's CSS with a real browser, for the CLI.
//
// Plain HTTP misses CSS that only exists after scripts run: CSS-in-JS that
// inserts rules through the CSSOM (styled-components and Emotion in
// production leave <style> tags empty), constructed stylesheets, and pages
// that redirect with a script or a form (airbnb.com's domain handoff). Here
// the page loads in Chromium; linked stylesheets are then read as files (their
// authored text, through the same fetcher as the HTTP path) and everything
// else is serialised from the CSSOM.
//
// Local use only. The hosted app keeps to guarded plain HTTP.

import { launchChromium } from '../browser.js';
import { defaultFetchText, LIMITS } from './source.js';

/* eslint-disable no-undef */
function readSheetsInPage(maxBytes) {
  const out = [];
  const rulesText = (sheet) => {
    try {
      let text = '';
      for (const r of sheet.cssRules) {
        text += `${r.cssText}\n`;
        if (text.length > maxBytes) break;
      }
      return text;
    } catch { return null; }   // cross-origin without CORS: read by URL instead
  };
  const sheets = [...document.styleSheets, ...(document.adoptedStyleSheets || [])];
  sheets.forEach((s, i) => {
    const owner = s.ownerNode;
    const href = s.href || null;
    const media = s.media?.mediaText || '';
    out.push({ i, href, inline: !href, tag: owner?.tagName?.toLowerCase() || 'constructed', media, text: href ? null : rulesText(s) });
  });
  return out;
}
/* eslint-enable no-undef */

/**
 * collectUrlBrowser(url) -> { url, sheets[], skipped[], browser: true }
 * Same shape as collectUrl(). `launch` is injectable for tests.
 */
export async function collectUrlBrowser(target, { fetchText = defaultFetchText(), launch = launchChromium, timeoutMs = 30000 } = {}) {
  const browser = await launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(target, { waitUntil: 'load', timeout: timeoutMs });
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
    const finalUrl = page.url();
    const found = await page.evaluate(readSheetsInPage, LIMITS.sheetBytes);
    const host = (() => { try { return new URL(finalUrl).hostname; } catch { return 'page'; } })();
    const sheets = [];
    const skipped = [];
    const seen = new Set();
    let total = 0;
    let inline = 0;
    for (const s of found) {
      if (sheets.length >= LIMITS.sheets || total >= LIMITS.totalBytes) break;
      if (s.href) {
        if (seen.has(s.href)) continue;
        seen.add(s.href);
        let res;
        try { res = await fetchText(s.href, { maxBytes: LIMITS.sheetBytes }); } catch { skipped.push({ url: s.href, reason: 'unreachable' }); continue; }
        if (!res.ok || !res.text) { skipped.push({ url: s.href, reason: `HTTP ${res.status}` }); continue; }
        sheets.push({ name: s.href, text: res.text, lang: 'css' });
        total += res.text.length;
      } else if (s.text && s.text.trim()) {
        inline++;
        const text = s.text.slice(0, LIMITS.sheetBytes);
        sheets.push({ name: `${host} ${s.tag === 'constructed' ? 'constructed sheet' : '<style>'} #${inline}`, text, lang: 'css' });
        total += text.length;
      }
    }
    if (!sheets.length) throw new Error('No stylesheets found on that page, even with a browser.');
    return { url: finalUrl, sheets, skipped, browser: true };
  } finally {
    await browser.close().catch(() => {});
  }
}
