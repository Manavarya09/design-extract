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

// Cloudflare Pages rules for links into the server-only routes.
const REDIRECTS = `/badge/* /badge.svg 200
/design-system /design-systems 301
/x/* /gallery 302
/log/* /log/view/ 200
/ds/* /ds/view/ 200
/brief/* /brief/view/ 200
`;

// Next exports each OG image without an extension, so name its type. One rule
// per image found in out/, so no pattern can match an HTML page by mistake.
function ogHeaders(dir, base = '') {
  const rules = [];
  for (const entry of readdirSync(`${dir}${base}`, { withFileTypes: true })) {
    const rel = `${base}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== '_next' && !rel.startsWith('/gallery/')) rules.push(...ogHeaders(dir, rel));
    } else if (entry.name === 'opengraph-image') {
      rules.push(`${rel}\n  Content-Type: image/png\n`);
    }
  }
  return rules;
}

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
    writeFileSync('out/_headers', ogHeaders('out').join('') + markdownHeaders('out'));
  }
} finally {
  for (const dir of placed) rmSync(dir, { recursive: true, force: true });
  for (const dir of moved) renameSync(aside(dir), dir);
}
process.exit(status);
