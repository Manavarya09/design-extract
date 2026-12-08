// Every indexable public route, with the source it is built from, so the
// sitemap can give each one a real <lastmod> (the last commit that touched
// its source, or the date its data was captured) instead of the build time.
// App, account, admin and share routes are not listed: they are noindex.

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { FEATURE_ORDER } from '../marketing/features.js';
import { COMPARE_ORDER } from '../marketing/compare.js';
import { DOCS } from '../marketing/docs.js';
import { GUIDES } from '../marketing/guides.js';
import { publishedBrands, loadBrands } from '../brands/brands.js';
import { allEntries } from './design-index.js';
import { ALL_ITEMS } from '../library/catalog.js';
import { loadAwards } from '../awards/data.js';
import { librarySounds } from './library.js';
import { GRADIENT_ITEMS } from '../library/gradients.js';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');

// Routes that are private, app-only or share links. robots.txt disallows them
// and their pages carry noindex. Kept here so the tests can check both agree.
export const PRIVATE_PREFIXES = ['/api/'];

// Static marketing pages: [path, source file under website/, priority].
const STATIC = [
  ['/', 'app/page.js', 1.0],
  ['/slop', 'app/slop/page.js', 0.95],
  ['/leaderboard', 'app/leaderboard/page.js', 0.9],
  ['/awards', 'app/awards/page.js', 0.9],
  ['/awards/winners', 'app/awards/winners/page.js', 0.8],
  ['/awards/method', 'app/awards/method/page.js', 0.6],
  ['/design-index', 'app/design-index/page.js', 0.9],
  ['/bench', 'app/bench/page.js', 0.85],
  ['/packs', 'app/packs/page.js', 0.85],
  ['/your-brand', 'app/your-brand/page.js', 0.8],
  ['/sponsors', 'app/sponsors/page.js', 0.5],
  ['/labs', 'app/labs/page.js', 0.6],
  ['/contact', 'app/contact/page.js', 0.5],
  ['/design-index/compare', 'app/design-index/compare/page.js', 0.5],
  ['/acceptable-use', 'app/acceptable-use/page.js', 0.3],
  ['/takedown', 'app/takedown/page.js', 0.3],
  ['/features', 'app/features/page.js', 0.9],
  ['/design-systems', 'app/design-systems/page.js', 0.9],
  ['/guides', 'app/guides/page.js', 0.8],
  ['/gallery', 'app/gallery/page.js', 0.8],
  ['/docs', 'app/docs/page.js', 0.8],
  ['/studio', 'app/studio/page.js', 0.7],
  ['/motion', 'app/motion/page.js', 0.7],
  ['/spec', 'app/spec/page.js', 0.7],
  ['/compare', 'app/compare/page.js', 0.7],
  ['/vs/design-extractor', 'app/vs/design-extractor/page.js', 0.7],
  // The public /watch page; app/watch is the server-only version.
  ['/watch', 'static-overrides/watch/page.js', 0.7],
  ['/library', 'app/library/page.js', 0.95],
  ['/library/all', 'app/library/all/page.js', 0.8],
  ['/library/credits', 'app/library/credits/page.js', 0.3],
  ['/changelog', 'app/changelog/page.js', 0.6],
  ['/blog/mcp-launch', 'app/blog/mcp-launch/page.js', 0.5],
  ['/privacy', 'app/privacy/page.js', 0.2],
  ['/terms', 'app/terms/page.js', 0.2],
];

const gitDates = new Map();
// ISO date of the last commit touching a file, or undefined outside git.
export function lastCommit(file) {
  if (gitDates.has(file)) return gitDates.get(file);
  let iso;
  try {
    iso = execFileSync('git', ['log', '-1', '--format=%cI', '--', file], { cwd: WEB, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || undefined;
  } catch { iso = undefined; }
  gitDates.set(file, iso);
  return iso;
}

const latest = (...dates) => dates.filter(Boolean).sort().at(-1);

export function indexableRoutes() {
  const routes = [];
  for (const [path, src, priority] of STATIC) {
    if (!existsSync(join(WEB, src))) continue;
    routes.push({ path, priority, lastModified: lastCommit(src) });
  }
  const docsDate = lastCommit('lib/marketing/docs.js');
  for (const d of DOCS) routes.push({ path: `/docs/${d.slug}`, priority: 0.6, lastModified: d.slug === 'cli-reference' ? latest(docsDate, lastCommit('lib/docs/cli-reference.json')) : docsDate });
  const featDate = lastCommit('lib/marketing/features.js');
  const cmpDate = lastCommit('lib/marketing/compare.js');
  for (const slug of COMPARE_ORDER) routes.push({ path: `/compare/${slug}`, priority: 0.6, lastModified: cmpDate });
  for (const g of GUIDES) routes.push({ path: `/guides/${g.slug}`, priority: 0.8, lastModified: new Date(`${g.updated}T00:00:00Z`).toISOString() });
  // Component library sections and UI components: lastmod is the last change to the item's source.
  for (const s of ALL_ITEMS) routes.push({ path: `/library/${s.slug}`, priority: 0.6, lastModified: lastCommit(s.file) });
  // Sounds (not in ALL_ITEMS): one page each at /library/sounds/<id>, when
  // the checkout has them. lastmod is the later of the recipe and its meta.
  for (const s of librarySounds(WEB)) routes.push({ path: `/library/${s.slug}`, priority: 0.6, lastModified: latest(lastCommit(s.file), lastCommit(s.recipe)) });
  // Gradients (not in ALL_ITEMS): one page each, all written from one recipe file.
  const gradDate = lastCommit('lib/library/gradients.js');
  for (const g of GRADIENT_ITEMS) routes.push({ path: `/library/${g.slug}`, priority: 0.6, lastModified: gradDate });
  // Design Index entries: only sites still in the index (opt-outs leave on the next build).
  // lastmod is the date the site was read.
  for (const e of allEntries()) {
    const read = e.readAt && !Number.isNaN(Date.parse(e.readAt)) ? new Date(`${e.readAt}T00:00:00Z`).toISOString() : undefined;
    routes.push({ path: `/design-index/${e.domain}`, priority: 0.4, lastModified: read });
  }
  const brands = publishedBrands(join(WEB, 'public', 'gallery'));
  for (const b of brands) routes.push({ path: `/design-system/${b.page}`, priority: 0.8, lastModified: b.generatedAt || undefined });
  // Gallery pages, except captures of a bot-check page (those are noindex).
  for (const b of loadBrands(join(WEB, 'public', 'gallery'))) {
    if (!b.blocked) routes.push({ path: `/gallery/${b.slug}`, priority: 0.5, lastModified: b.generatedAt || undefined });
  }
  // Awards pages: one per scored site; lastmod is the date of its reading.
  for (const s of loadAwards(join(WEB, 'public', 'gallery')).sites) {
    routes.push({ path: `/awards/${s.host}`, priority: 0.6, lastModified: s.readAt ? new Date(`${s.readAt}T00:00:00Z`).toISOString() : undefined });
  }
  return routes;
}
