// Getting CSS to analyse: from a URL (the page's own stylesheets and <style>
// blocks, read over plain HTTP, no browser) or from files on disk.
//
// URL reads take an injectable `fetchText(url) -> { ok, status, url, text }`.
// The CLI default follows redirects by hand and only speaks http(s). The
// hosted app passes a fetcher that resolves every host through net-guard and
// connects to the validated address (website/lib/debt/guarded-fetch.js).

import { readFileSync, statSync } from 'node:fs';
import { extname, relative, resolve, sep } from 'node:path';
import { expandPaths } from '../check/cli.js';

export const LIMITS = { sheets: 30, sheetBytes: 2 * 1024 * 1024, totalBytes: 8 * 1024 * 1024, htmlBytes: 3 * 1024 * 1024, redirects: 5, files: 3000 };

const STYLE_EXT = new Set(['.css', '.scss', '.sass', '.less', '.pcss']);
const BLOCK_EXT = new Set(['.html', '.htm', '.vue', '.svelte', '.astro', '.mdx']);

const langOf = (ext) => (ext === '.scss' ? 'scss' : ext === '.sass' ? 'sass' : ext === '.less' ? 'less' : 'css');

// ---- URL -------------------------------------------------------------------

export function defaultFetchText({ timeoutMs = 15000, userAgent = 'designlang-debt/1 (+https://designlang.app)' } = {}) {
  return async function fetchText(url, { maxBytes = LIMITS.sheetBytes } = {}) {
    let current = url;
    for (let hop = 0; hop <= LIMITS.redirects; hop++) {
      const u = new URL(current);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false, status: 0, url: current, text: '' };
      const res = await fetch(current, {
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
        headers: { 'user-agent': userAgent, accept: 'text/html,text/css,*/*;q=0.5' },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        current = new URL(res.headers.get('location'), current).href;
        continue;
      }
      const text = await readCapped(res, maxBytes);
      return { ok: res.ok, status: res.status, url: current, text, contentType: res.headers.get('content-type') || '' };
    }
    return { ok: false, status: 0, url: current, text: '' };
  };
}

async function readCapped(res, maxBytes) {
  if (!res.body) return (await res.text()).slice(0, maxBytes);
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    chunks.push(value);
    if (size >= maxBytes) { try { await reader.cancel(); } catch { /* done */ } break; }
  }
  return Buffer.concat(chunks).subarray(0, maxBytes).toString('utf8');
}

function attr(tag, name) {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return m ? (m[1] ?? m[2] ?? m[3] ?? '') : null;
}

export const HTML_LIMITS = { tags: 500, tagChars: 4096, styleBlocks: 200, styleBytes: 4 * 1024 * 1024 };

/**
 * { links[], styles[] } from an HTML string. One forward indexOf scan per tag
 * name over a lowercased copy; each opener looks for its closer once, and the
 * scan stops at the first opener with no closer, so unclosed openers cost O(n)
 * in total. Tag and block counts are capped.
 */
export function findStyles(html) {
  const src = String(html ?? '');
  const lower = src.replace(/[A-Z]+/g, (m) => m.toLowerCase()); // ASCII only, so indexes match src
  const links = [];
  const styles = [];

  let at = 0;
  let seen = 0;
  while (seen < HTML_LIMITS.tags) {
    const i = lower.indexOf('<link', at);
    if (i === -1) break;
    seen++;
    const c = lower.charCodeAt(i + 5);
    const end = lower.indexOf('>', i);
    if (end === -1) break; // no closer anywhere after: nothing more to find
    at = end + 1;
    if (!(c === 32 || c === 9 || c === 10 || c === 13 || c === 47 || c === 62)) continue; // <linkfoo
    if (end - i > HTML_LIMITS.tagChars) continue;
    const tag = src.slice(i, end + 1);
    const rel = (attr(tag, 'rel') || '').toLowerCase();
    const as = (attr(tag, 'as') || '').toLowerCase();
    if (!(rel.split(/\s+/).includes('stylesheet') || (rel.includes('preload') && as === 'style'))) continue;
    const href = attr(tag, 'href');
    if (href) links.push(href.replace(/&amp;/g, '&'));
  }

  at = 0;
  let bytes = 0;
  while (styles.length < HTML_LIMITS.styleBlocks && bytes < HTML_LIMITS.styleBytes) {
    const i = lower.indexOf('<style', at);
    if (i === -1) break;
    const gt = lower.indexOf('>', i);
    if (gt === -1) break;
    const c = lower.charCodeAt(i + 6);
    if (!(c === 32 || c === 9 || c === 10 || c === 13 || c === 62)) { at = gt + 1; continue; }
    const close = lower.indexOf('</style', gt);
    if (close === -1) break; // an unclosed <style> ends the scan; later openers have no closer either
    at = close + 7;
    const text = src.slice(gt + 1, close);
    if (!text.trim()) continue;
    bytes += text.length;
    const head = src.slice(i, Math.min(gt, i + HTML_LIMITS.tagChars));
    styles.push({ text, lang: /lang\s*=\s*["']?(scss|sass|less)/i.exec(head)?.[1]?.toLowerCase() || 'css' });
  }
  return { links, styles };
}

function importsOf(css) {
  return [...css.matchAll(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?/gi)].map((m) => m[1]);
}

/**
 * collectUrl(url, { fetchText, guard }) -> { url, sheets[], skipped[] }
 * `guard(url)` may return false to refuse a stylesheet URL (hosted: public hosts only).
 */
export async function collectUrl(target, { fetchText = defaultFetchText(), guard = null } = {}) {
  const page = await fetchText(target, { maxBytes: LIMITS.htmlBytes });
  if (!page.ok) throw new Error(`Could not read ${target} (HTTP ${page.status || 'error'}).`);
  const finalUrl = page.url || target;
  const sheets = [];
  const skipped = [];
  let total = 0;

  const { links, styles } = findStyles(page.text);
  styles.forEach((s, i) => { sheets.push({ name: `${new URL(finalUrl).hostname} <style> #${i + 1}`, text: s.text.slice(0, LIMITS.sheetBytes), lang: s.lang }); total += s.text.length; });

  const queue = links.map((h) => ({ href: h, base: finalUrl }));
  const seen = new Set();
  while (queue.length && sheets.length < LIMITS.sheets && total < LIMITS.totalBytes) {
    const { href, base } = queue.shift();
    let abs;
    try { abs = new URL(href, base); } catch { continue; }
    if (abs.protocol !== 'http:' && abs.protocol !== 'https:') continue;
    abs.hash = '';
    if (seen.has(abs.href)) continue;
    seen.add(abs.href);
    if (guard && !(await guard(abs.href))) { skipped.push({ url: abs.href, reason: 'blocked' }); continue; }
    let res;
    try { res = await fetchText(abs.href, { maxBytes: LIMITS.sheetBytes }); } catch { skipped.push({ url: abs.href, reason: 'unreachable' }); continue; }
    if (!res.ok || !res.text) { skipped.push({ url: abs.href, reason: `HTTP ${res.status}` }); continue; }
    total += res.text.length;
    sheets.push({ name: abs.href, text: res.text, lang: 'css' });
    for (const imp of importsOf(res.text).slice(0, 10)) queue.push({ href: imp, base: res.url || abs.href });
  }
  if (!sheets.length) throw new Error('No stylesheets found on that page.');
  return { url: finalUrl, sheets, skipped };
}

// ---- files -----------------------------------------------------------------

/** Sheets from files, folders or globs. Style files whole; markup files by their <style> blocks. */
export function collectPaths(inputs, { cwd = process.cwd() } = {}) {
  const files = expandPaths(inputs?.length ? inputs : ['.'], cwd);
  const sheets = [];
  let total = 0;
  for (const file of files) {
    const ext = extname(file).toLowerCase();
    if (!STYLE_EXT.has(ext) && !BLOCK_EXT.has(ext)) continue;
    if (sheets.length >= LIMITS.files || total >= LIMITS.totalBytes) break;
    let text;
    try {
      if (statSync(file).size > LIMITS.sheetBytes) continue;
      text = readFileSync(file, 'utf8');
    } catch { continue; }
    const rel = relative(cwd, file).split(sep).join('/') || file;
    total += text.length;
    if (STYLE_EXT.has(ext)) { sheets.push({ name: rel, text, lang: langOf(ext) }); continue; }
    findStyles(text).styles.forEach((s, i) => sheets.push({ name: `${rel} <style> #${i + 1}`, text: s.text, lang: s.lang }));
  }
  if (!sheets.length) throw new Error('No CSS found. Pass a stylesheet, a folder, a glob such as "src/**/*.css", or a URL.');
  return { sheets };
}

export const isUrlTarget = (t) => /^https?:\/\//i.test(String(t));
export const resolveTarget = (t) => (isUrlTarget(t) ? t : resolve(t));
