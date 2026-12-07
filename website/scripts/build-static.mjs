// Build the website as a static site (no server) into out/, for Cloudflare Pages.
//
// A static export can't contain routes that need a server at request time, so
// they are set aside for the build (Next ignores app folders whose name starts
// with "_"), and static-overrides/ supplies stand-ins where a page is linked
// from everywhere (/watch). Everything is put back afterwards, so the Vercel
// build is unchanged.

import { renameSync, existsSync, cpSync, rmSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';

// Public build settings for the static site (Supabase URL and anon key, API
// server), kept out of git in .env.static. Values already in the env win.
const STATIC_ENV = existsSync('.env.static')
  ? Object.fromEntries(
      readFileSync('.env.static', 'utf8').split('\n')
        .map((l) => l.match(/^\s*([A-Z0-9_]+)=(.*)$/))
        .filter(Boolean)
        .map(([, k, v]) => [k, v.trim()])
    )
  : {};
import { spawnSync } from 'node:child_process';

// proxy.js is the API server's CORS layer; a static export can't have one.
const SERVER_ONLY = ['app/api', 'app/x', 'app/watch', 'proxy.js'];
const OVERRIDES = ['watch'];
const aside = (path) =>
  path === 'proxy.js' ? '_static-skip-proxy.js.txt' : path.replace(/app\/([^/]+)$/, 'app/_static-skip-$1');

// Cloudflare rules for links into the server-only routes. /log/<ref>,
// /ds/<ref> and /brief/<id> are not here: the Worker serves their shell pages
// (shellFor in lib/app-routes.js), because a splat rule here would also catch
// real pages such as /log/manage, and rules run before the assets.
const REDIRECTS = `/badge/* /badge.svg 200
/design-system /design-systems 301
/x/* /gallery 302
/drift / 301
/pricing /library 301
/build / 301
`;

// Next exports each OG image without an extension, so name its type. One rule
// per image would pass Cloudflare's 100-rule cap, so two splats cover them all;
// no HTML page ends in "opengraph-image", so neither can catch a page.
function ogHeaders(dir, base = '') {
  for (const entry of readdirSync(`${dir}${base}`, { withFileTypes: true })) {
    const rel = `${base}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== '_next' && !rel.startsWith('/gallery/') && ogHeaders(dir, rel).length) return OG_RULES;
    } else if (entry.name === 'opengraph-image') {
      return OG_RULES;
    }
  }
  return [];
}
const OG_RULES = ['/opengraph-image\n  Content-Type: image/png\n', '/*/opengraph-image\n  Content-Type: image/png\n'];

// Each .md alternate is served as markdown and points search engines at the
// HTML page as the canonical copy, so the two never compete.
function markdownHeaders(dir) {
  const rules = [];
  for (const section of ['guides', 'docs', 'design-system']) {
    if (!existsSync(`${dir}/${section}`)) continue;
    for (const f of readdirSync(`${dir}/${section}`)) {
      if (!f.endsWith('.md')) continue;
      const path = `/${section}/${f}`;
      rules.push(`${path}\n  Content-Type: text/markdown; charset=utf-8\n  Link: <https://designlang.app${path.replace(/\.md$/, '')}>; rel="canonical"\n`);
    }
  }
  return rules.join('');
}

const moved = [];
const placed = [];
let status = 1;
try {
  for (const dir of SERVER_ONLY) {
    if (!existsSync(dir)) continue;
    renameSync(dir, aside(dir));
    moved.push(dir);
  }
  for (const name of OVERRIDES) {
    cpSync(`static-overrides/${name}`, `app/${name}`, { recursive: true });
    placed.push(`app/${name}`);
  }
  // The changelog page reads the repo root's CHANGELOG.md; keep the copy that
  // ships in public/ the same, so /CHANGELOG.md is never a release behind.
  if (existsSync('../CHANGELOG.md')) cpSync('../CHANGELOG.md', 'public/CHANGELOG.md');
  // llms.txt is generated from the site's data before the build copies public/.
  spawnSync('node', ['scripts/gen-seo-files.mjs'], { stdio: 'inherit' });
  const res = spawnSync('npx', ['next', 'build', '--webpack'], {
    stdio: 'inherit',
    env: { ...STATIC_ENV, ...process.env, STATIC_SITE: '1', NEXT_PUBLIC_STATIC_SITE: '1' },
  });
  status = res.status ?? 1;
  if (status === 0) {
    // Markdown alternates of the guides, docs and design-system pages.
    const gen = spawnSync('node', ['scripts/gen-seo-files.mjs', 'out'], { stdio: 'inherit' });
    if (gen.status !== 0) status = gen.status ?? 1;
    writeFileSync('out/_redirects', REDIRECTS);
    // The app (app.designlang.app) reads Design Index entries from here for
    // its originality check, so they are readable cross-origin from the app.
    const INDEX_CORS = '/index-data/*\n  Access-Control-Allow-Origin: https://app.designlang.app\n  Vary: Origin\n';
    // What a browser may keep. Files whose address changes when they do are
    // kept for a year: Next's own (/_next/static, hashed names), the library
    // previews' scripts, styles, fonts, photographs and card pictures (hashed
    // names, or a ?v= made from their contents on every reference; see
    // build-library.mjs and poster-library.mjs). The site's paintings keep
    // their names, so they are kept for a day. Pages are not listed: they
    // stay on Cloudflare's default, checked on every visit.
    const YEAR = '  Cache-Control: public, max-age=31536000, immutable\n';
    const CACHE = ['/_next/static/*', '/library-preview/fx/*', '/library-preview/fonts/*', '/library-preview/preview.css', '/library-preview/preview.js', '/library-preview/preview-ui.js', '/library-preview/preview-app.js', '/library-poster/*', '/library-img/*'].map((r) => `${r}\n${YEAR}`).join('')
      + '/art/*\n  Cache-Control: public, max-age=86400, stale-while-revalidate=604800\n';
    // Every response: HTTPS only from now on, no type sniffing, and only the
    // origin sent on to other sites. (No frame rule: the library's previews
    // are framed by the site's own pages.)
    const SECURITY = '/*\n  Strict-Transport-Security: max-age=31536000\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n';
    // The library's build briefs (/library-prompt/<slug>.md) are for AI
    // editors, not search results: they would compete with the item's own
    // page. One splat rule, as Cloudflare caps _headers at 100 rules.
    // The same goes for the items' markdown copies (/library-md/<slug>.md):
    // linked from each page as its text/markdown alternate, for AI readers.
    const PROMPTS = ['/library-prompt/*', '/library-md/*'].map((r) => `${r}\n  Content-Type: text/markdown; charset=utf-8\n  X-Robots-Tag: noindex\n`).join('');
    writeFileSync('out/_headers', SECURITY + ogHeaders('out').join('') + markdownHeaders('out') + PROMPTS + INDEX_CORS + CACHE);
  }
} finally {
  for (const dir of placed) rmSync(dir, { recursive: true, force: true });
  for (const dir of moved) renameSync(aside(dir), dir);
}
process.exit(status);
