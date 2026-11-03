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

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');

// Routes that are private, app-only or share links. robots.txt disallows them
// and their pages carry noindex. Kept here so the tests can check both agree.
export const PRIVATE_PREFIXES = [
  '/api/', '/account', '/admin', '/dashboard', '/projects', '/workspace', '/settings',
  '/monitors', '/compete', '/agency', '/bulk', '/history', '/reports', '/assistant',
  '/connect', '/search', '/integrations', '/fonts', '/s$', '/s?', '/ds/', '/g/', '/x/', '/log/manage', '/log/embed', '/debt/report',
];

// Static marketing pages: [path, source file under website/, priority].
const STATIC = [
  ['/', 'app/page.js', 1.0],
  ['/features', 'app/features/page.js', 0.9],
  ['/pricing', 'app/pricing/page.js', 0.9],
  ['/design-systems', 'app/design-systems/page.js', 0.9],
  ['/guides', 'app/guides/page.js', 0.8],
  ['/gallery', 'app/gallery/page.js', 0.8],
  ['/docs', 'app/docs/page.js', 0.8],
  ['/docs/api', 'app/docs/api/page.js', 0.6],
  ['/watch', 'app/watch/page.js', 0.7],
  ['/studio', 'app/studio/page.js', 0.7],
  ['/motion', 'app/motion/page.js', 0.7],
  ['/spec', 'app/spec/page.js', 0.7],
  ['/compare', 'app/compare/page.js', 0.7],
  ['/vs/design-extractor', 'app/vs/design-extractor/page.js', 0.7],
  ['/debt', 'app/debt/page.js', 0.6],
  ['/drift', 'app/drift/page.js', 0.6],
  ['/build', 'app/build/page.js', 0.5],
  ['/log', 'app/log/page.js', 0.5],
  ['/extension', 'app/extension/page.js', 0.5],
  ['/bot', 'app/bot/page.js', 0.4],
  ['/changelog', 'app/changelog/page.js', 0.6],
  ['/blog/mcp-launch', 'app/blog/mcp-launch/page.js', 0.5],
  ['/status', 'app/status/page.js', 0.3],
  ['/privacy', 'app/privacy/page.js', 0.2],
  ['/terms', 'app/terms/page.js', 0.2],
  // Paid-job pages built elsewhere; listed once their route exists.
  ['/retheme', 'app/retheme/page.js', 0.9],
  ['/guard', 'app/guard/page.js', 0.9],
  ['/intel', 'app/intel/page.js', 0.9],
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
  for (const slug of FEATURE_ORDER) routes.push({ path: `/features/${slug}`, priority: 0.8, lastModified: featDate });
  const cmpDate = lastCommit('lib/marketing/compare.js');
  for (const slug of COMPARE_ORDER) routes.push({ path: `/compare/${slug}`, priority: 0.6, lastModified: cmpDate });
  for (const g of GUIDES) routes.push({ path: `/guides/${g.slug}`, priority: 0.8, lastModified: new Date(`${g.updated}T00:00:00Z`).toISOString() });
  const brands = publishedBrands(join(WEB, 'public', 'gallery'));
  for (const b of brands) routes.push({ path: `/design-system/${b.page}`, priority: 0.8, lastModified: b.generatedAt || undefined });
  // Gallery pages, except captures of a bot-check page (those are noindex).
  for (const b of loadBrands(join(WEB, 'public', 'gallery'))) {
    if (!b.blocked) routes.push({ path: `/gallery/${b.slug}`, priority: 0.5, lastModified: b.generatedAt || undefined });
  }
  return routes;
}
