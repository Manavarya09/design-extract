// Audit the static export in out/ for on-page SEO: unique titles and
// descriptions, canonicals on the apex domain, robots meta, one h1, heading
// order, image alt text, OG images and JSON-LD. Run after `npm run build:static`:
//   node scripts/seo-audit.mjs [--json]
// Exits 1 when an indexable page breaks a hard rule.

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const OUT = new URL('../out/', import.meta.url).pathname;
const SITE = 'https://designlang.app';

export function walkHtml(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      // Build assets, and the raw brand-book files under gallery/<slug>/.
      if (name === '_next' || dir.endsWith('/gallery')) continue;
      walkHtml(p, acc);
    } else if (name.endsWith('.html')) acc.push(p);
  }
  return acc;
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const attr = (tag, name) => { const m = tag.match(new RegExp(`${name}="([^"]*)"`)); return m ? decode(m[1]) : null; };
const metaTag = (html, key, val) => {
  const tags = html.match(/<meta [^>]*>/g) || [];
  const t = tags.find((x) => attr(x, key) === val);
  return t ? attr(t, 'content') : null;
};

// The head and the visible body of one exported page.
export function parsePage(html) {
  const title = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
  const description = metaTag(html, 'name', 'description');
  const robots = metaTag(html, 'name', 'robots');
  const canonTag = (html.match(/<link [^>]*rel="canonical"[^>]*>/) || [])[0];
  const canonical = canonTag ? attr(canonTag, 'href') : null;
  const ogImage = metaTag(html, 'property', 'og:image');
  const headings = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
  const imgs = html.match(/<img [^>]*>/g) || [];
  const noAlt = imgs.filter((t) => !/\salt=/.test(t)).length;
  const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const ldTypes = [];
  let ldErrors = 0;
  for (const raw of ld) {
    try {
      const j = JSON.parse(raw);
      const nodes = j['@graph'] || (Array.isArray(j) ? j : [j]);
      for (const n of nodes) ldTypes.push(n['@type']);
    } catch { ldErrors++; }
  }
  const skips = [];
  for (let i = 1; i < headings.length; i++) if (headings[i] - headings[i - 1] > 1) skips.push(`h${headings[i - 1]}>h${headings[i]}`);
  const internal = [...html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)].map((m) => m[1]);
  return { title, description, robots, canonical, ogImage, h1: headings.filter((h) => h === 1).length, skips, imgs: imgs.length, noAlt, ldTypes, ldErrors, internal };
}

export function routeOf(file) {
  const rel = '/' + relative(OUT, file).replace(/\\/g, '/');
  if (rel === '/index.html') return '/';
  return rel.replace(/\/index\.html$/, '').replace(/\.html$/, '');
}

export function audit() {
  const pages = walkHtml(OUT).map((f) => ({ route: routeOf(f), ...parsePage(readFileSync(f, 'utf8')) }));
  // /log/view is the one static shell served for every /log/<ref>; the browser
  // sets its canonical, so it is not audited as a page of its own.
  const indexable = pages.filter((p) => !/noindex/.test(p.robots || '') && !['/404', '/_not-found', '/log/view'].includes(p.route));
  const dup = (key) => {
    const seen = new Map();
    for (const p of indexable) { const v = p[key]; if (!v) continue; seen.set(v, [...(seen.get(v) || []), p.route]); }
    return [...seen.entries()].filter(([, r]) => r.length > 1).map(([v, r]) => ({ value: v, routes: r }));
  };
  const issues = [];
  for (const p of indexable) {
    const add = (sev, msg) => issues.push({ route: p.route, sev, msg });
    if (!p.title) add('error', 'missing title');
    else if (p.title.length > 70) add('warn', `title ${p.title.length} chars`);
    if (!p.description) add('error', 'missing description');
    else if (p.description.length > 170) add('warn', `description ${p.description.length} chars`);
    if (!p.canonical) add('error', 'missing canonical');
    else if (!p.canonical.startsWith(SITE)) add('error', `canonical off-domain ${p.canonical}`);
    else if (p.canonical.replace(SITE, '') !== (p.route === '/' ? '' : p.route) && p.canonical !== `${SITE}/`) add('warn', `canonical ${p.canonical} != route`);
    if (p.h1 !== 1) add('warn', `${p.h1} h1`);
    if (p.skips.length) add('info', `heading skips ${[...new Set(p.skips)].join(',')}`);
    if (p.noAlt) add('error', `${p.noAlt} img without alt`);
    if (!p.ogImage) add('warn', 'no og:image');
    if (p.ldErrors) add('error', 'invalid JSON-LD');
  }
  return { pages, indexable, dupTitles: dup('title'), dupDescriptions: dup('description'), issues };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!existsSync(OUT)) { console.error('out/ not found: run npm run build:static first'); process.exit(2); }
  const r = audit();
  if (process.argv.includes('--json')) { console.log(JSON.stringify(r, null, 2)); process.exit(0); }
  const by = (s) => r.issues.filter((i) => i.sev === s);
  console.log(`pages: ${r.pages.length}, indexable: ${r.indexable.length}, noindex: ${r.pages.length - r.indexable.length}`);
  console.log(`duplicate titles: ${r.dupTitles.length}, duplicate descriptions: ${r.dupDescriptions.length}`);
  console.log(`errors: ${by('error').length}, warnings: ${by('warn').length}, info: ${by('info').length}`);
  for (const d of r.dupTitles) console.log(`  dup title (${d.routes.length}): ${d.value.slice(0, 80)} -> ${d.routes.slice(0, 6).join(' ')}`);
  for (const d of r.dupDescriptions) console.log(`  dup desc (${d.routes.length}): ${d.value.slice(0, 60)} -> ${d.routes.slice(0, 6).join(' ')}`);
  for (const i of r.issues.filter((x) => x.sev !== 'info')) console.log(`  ${i.sev} ${i.route}: ${i.msg}`);
  process.exit(by('error').length || r.dupTitles.length || r.dupDescriptions.length ? 1 : 0);
}
