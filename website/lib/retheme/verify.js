// Visual proof for a re-theme: before and after screenshots, the brand match
// score of each, and the pixel diff between them.
//
// Three modes, and the result always says which one ran:
//
//   app     the user's own app: installed, built and served in the sandbox
//           (sandbox.js), 3-5 key routes rendered in our Chromium, which may
//           only talk to that one localhost port. Next and Vite with npm.
//   static  a plain HTML site: its files are served by our own static server
//           (no repo code runs on the server; the page's scripts run only in
//           the browser, which can reach nothing but that server).
//   kit     no sandbox, or an app this cannot build: the Verified Clone style
//           sample page (sheet.js) rendered offline with the repo's theme
//           values before and after. It proves the tokens, not the app.

import http from 'node:http';
import { mkdtemp, mkdir, rm, readFile, stat, readdir, lstat, unlink, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, dirname } from 'node:path';
import { writeChanges, safeRelPath, SKIP_DIR } from '../../../src/retheme/index.js';
import { diffScreenshots } from '../vault/visual.js';
import { localOnlyGuard } from '../kit/render.js';
import { brandMatch, measureInPage } from './score.js';
import { sheetDoc, sheetTheme } from './sheet.js';
import { runStep, STEP_LIMITS } from './sandbox.js';
import { startAllowlistProxy, ALLOW } from './proxy.js';

export const VIEWPORT = { width: 1280, height: 800 };
export const WORK_LIMITS = { diskBytes: 1.5 * 1024 * 1024 * 1024 };

export class VerifyFallback extends Error {
  constructor(reason, detail) { super(detail || reason); this.reason = reason; }
}

// ---- package.json checks before anything is installed ------------------------

const SAFE_SPEC = /^(?:[~^]?\d[\w.+-]*|[<>=~^ \d.x*|-]+|\*|latest|next|canary|beta|rc|npm:(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*@[\w.^~<>= *|-]+)$/i;

/** Problems that keep a repo out of app mode (non-registry deps, workspaces). */
export function installProblems(pkgText) {
  let pkg;
  try { pkg = JSON.parse(pkgText); } catch { return ['package.json is not valid JSON']; }
  const out = [];
  if (pkg.workspaces) out.push('npm workspaces (monorepos) are not built yet');
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    for (const [name, spec] of Object.entries(pkg[field] || {})) {
      if (!/^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/.test(name)) { out.push(`odd package name ${String(name).slice(0, 40)}`); continue; }
      if (typeof spec !== 'string' || !SAFE_SPEC.test(spec.trim())) out.push(`${name} is not from the npm registry (${String(spec).slice(0, 40)})`);
    }
  }
  return out;
}

// ---- shared browser bits -------------------------------------------------------

async function shoot(page, url, { colorScheme = 'light' } = {}) {
  await page.emulateMedia({ colorScheme });
  if (url.startsWith('http')) await page.goto(url, { waitUntil: 'networkidle', timeout: 30_000 });
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(150);
  const png = await page.screenshot({ type: 'png', animations: 'disabled' });
  const measures = await page.evaluate(measureInPage).catch(() => ({ texts: [], shapes: [] }));
  return { png, measures };
}

async function compare(before, after, plan) {
  const [b, a, d] = await Promise.all([
    brandMatch({ png: before.png, measures: before.measures, theme: plan.theme, fonts: plan.fonts }),
    brandMatch({ png: after.png, measures: after.measures, theme: plan.theme, fonts: plan.fonts }),
    diffScreenshots(before.png, after.png),
  ]);
  return { before: { png: before.png, match: b }, after: { png: after.png, match: a }, changedPct: Math.round(d.changedPct * 10) / 10 };
}

// ---- kit mode ---------------------------------------------------------------------

/**
 * verifyKit({ files, plan, openBrowser }) -> { mode: 'kit', routes }
 * openBrowser() -> { newPage(): page, close() }, offline and local-only.
 */
export async function verifyKit({ files, plan, openBrowser, reason = null }) {
  const before = sheetTheme(files, plan.stack);
  const after = sheetTheme(plan.after, plan.stack, { font: plan.fonts?.sans?.family || before.font });
  const browser = await openBrowser({ offline: true });
  try {
    const page = await browser.newPage(VIEWPORT);
    const render = async (t, values) => {
      await page.setContent(sheetDoc({ values, radius: t.radius, font: t.font }), { waitUntil: 'domcontentloaded' });
      return shoot(page, 'about:blank');
    };
    const routes = [];
    const root = plan.theme.mode === 'site' && plan.theme.siteDark ? 'dark look' : 'light';
    routes.push({ route: `sample components (${root})`, ...(await compare(await render(before, before.light), await render(after, after.light), plan)) });
    if (after.dark && plan.options.darkMode && root === 'light') routes.push({ route: 'sample components (dark)', ...(await compare(await render(before, before.dark || before.light), await render(after, after.dark), plan)) });
    return { mode: 'kit', reason, routes };
  } finally {
    await browser.close();
  }
}

// ---- static and app modes -------------------------------------------------------------

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon', '.txt': 'text/plain' };

/** A static file server for a folder: GET only, links never followed, SPA fallback optional. */
export async function serveStatic(root, { spa = false } = {}) {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      let rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
      if (!rel || rel.endsWith('/')) rel += 'index.html';
      let safe = safeRelPath(rel);
      let st = safe ? await lstat(join(root, safe)).catch(() => null) : null;
      if (st?.isDirectory()) { safe = safeRelPath(`${rel}/index.html`); st = safe ? await lstat(join(root, safe)).catch(() => null) : null; }
      if ((!st || !st.isFile()) && spa) { safe = 'index.html'; st = await lstat(join(root, safe)).catch(() => null); }
      if (req.method !== 'GET' || !safe || !st || !st.isFile()) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'content-type': TYPES[extname(safe).toLowerCase()] || 'application/octet-stream' });
      res.end(await readFile(join(root, safe)));
    } catch { res.writeHead(500).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { port: server.address().port, close: () => new Promise((r) => server.close(() => r())) };
}

async function freePort() {
  const s = http.createServer();
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  const { port } = s.address();
  await new Promise((r) => s.close(r));
  return port;
}

async function dirBytes(dir) {
  let total = 0;
  const walk = async (d) => {
    for (const e of await readdir(d, { withFileTypes: true }).catch(() => [])) {
      const p = join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else if (e.isFile()) total += (await stat(p).catch(() => ({ size: 0 }))).size;
    }
  };
  await walk(dir);
  return total;
}

async function waitForHttp(url, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const ok = await new Promise((resolve) => {
      const req = http.get(url, (res) => { res.resume(); resolve(res.statusCode < 500); });
      req.on('error', () => resolve(false));
      req.setTimeout(2000, () => { req.destroy(); resolve(false); });
    });
    if (ok) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

const REPO_CONFIG = ['.npmrc', '.yarnrc', '.yarnrc.yml', '.pnpmfile.cjs', 'bunfig.toml'];

/**
 * verifyApp({ entries, files, plan, backend, openBrowser, emit, cache, hide })
 * entries: [{ path, data }] of the repo at the base commit (tar.js or a local folder).
 * Throws VerifyFallback when the app cannot be verified this way; the caller then runs kit mode.
 */
export async function verifyApp({ entries, plan, backend, openBrowser, emit = () => {}, cache = null, hide = [], keepWork = false }) {
  const { stack } = plan;
  const isStatic = stack.framework === 'static';
  if (!isStatic && !backend) throw new VerifyFallback('no_sandbox', 'No sandbox is available on this server for running the app.');
  if (!isStatic && !['next', 'vite'].includes(stack.framework)) throw new VerifyFallback('unsupported_framework', `Only Next and Vite apps are built (this is ${stack.framework}).`);
  if (!isStatic && stack.root) throw new VerifyFallback('monorepo', 'The app is in a subfolder of a monorepo, which is not built yet.');

  // The real path: the sandbox matches paths after links are resolved (/var -> /private/var).
  const work = await realpath(await mkdtemp(join(tmpdir(), 'designlang-retheme-')));
  const app = join(work, 'app');
  const log = [];
  try {
    await Promise.all([mkdir(app), mkdir(join(work, 'home')), mkdir(join(work, 'tmp'))]);
    const files = entries.filter((e) => !SKIP_DIR.test(`${e.path}/`));
    const w = await writeChanges(app, files.map((e) => ({ path: e.path, after: e.data.toString('base64'), encoding: 'base64' })));
    if (w.refused.length) log.push(`${w.refused.length} file(s) refused when writing the checkout`);
    for (const f of REPO_CONFIG) await unlink(join(app, f)).catch(() => {});

    const routes = plan.routes.length ? plan.routes : ['/'];
    const browser = await openBrowser({ offline: false });
    const shots = { before: [], after: [] };
    try {
      if (isStatic) {
        for (const side of ['before', 'after']) {
          if (side === 'after') await writeChanges(app, [...plan.after].filter(([p]) => plan.files.includes(p)).map(([path, after]) => ({ path, after })));
          const srv = await serveStatic(app);
          try {
            const page = await browser.newPage(VIEWPORT, { allowPort: srv.port });
            for (const r of routes) shots[side].push(await shoot(page, `http://127.0.0.1:${srv.port}${r}`));
          } finally { await srv.close(); }
        }
      } else {
        const pkgText = await readFile(join(app, 'package.json'), 'utf8').catch(() => '');
        const problems = installProblems(pkgText);
        if (problems.length) throw new VerifyFallback('install_refused', problems.slice(0, 3).join('; '));
        if (stack.pm !== 'npm') { for (const f of ['pnpm-lock.yaml', 'yarn.lock', 'bun.lockb']) await unlink(join(app, f)).catch(() => {}); log.push(`${stack.pm} lockfile: installed with npm instead`); }

        emit({ stage: 'install' });
        const iproxy = await startAllowlistProxy({ hosts: ALLOW.install });
        let res;
        try {
          res = await runStep({
            backend, phase: 'install', work, cwd: app, cache, hide, proxyPort: iproxy.port,
            cmd: join(dirname(process.execPath), 'npm'), args: ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--no-update-notifier', '--loglevel=error', '--registry=https://registry.npmjs.org/', ...(cache ? [`--cache=${cache}`] : [])],
            env: cache ? { npm_config_cache: cache } : {},
          });
        } finally { await iproxy.close(); }
        if (res.code !== 0) throw new VerifyFallback(res.timedOut ? 'install_timeout' : 'install_failed', tail(res.log));
        if (iproxy.blocked.length) log.push(`install: blocked ${[...new Set(iproxy.blocked)].slice(0, 5).join(', ')}`);
        if (await dirBytes(work) > WORK_LIMITS.diskBytes) throw new VerifyFallback('too_large', 'The install is larger than the disk limit.');

        // Next builds with webpack here: Turbopack's workers listen on localhost ports,
        // which the sandbox does not allow (it would also let build code reach other
        // local services). The CSS and the rendered pages are the same.
        const bin = stack.framework === 'next' ? ['node_modules/next/dist/bin/next'] : ['node_modules/vite/bin/vite.js'];
        for (const side of ['before', 'after']) {
          if (side === 'after') {
            await writeChanges(app, [...plan.after].filter(([p]) => plan.files.includes(p)).map(([path, after]) => ({ path, after })));
            await rm(join(app, '.next'), { recursive: true, force: true });
            await rm(join(app, 'dist'), { recursive: true, force: true });
          }
          emit({ stage: `build_${side}` });
          const bproxy = await startAllowlistProxy({ hosts: ALLOW.build });
          let b;
          try {
            b = await runStep({ backend, phase: 'build', work, cwd: app, cache: null, hide, proxyPort: bproxy.port, cmd: process.execPath, args: [...bin, 'build', ...(stack.framework === 'next' ? ['--webpack'] : [])] });
          } finally { await bproxy.close(); }
          if (b.code !== 0) throw new VerifyFallback(b.timedOut ? 'build_timeout' : 'build_failed', `${side}: ${tail(b.log)}`);

          emit({ stage: `render_${side}` });
          let srv;
          let port;
          if (stack.framework === 'next') {
            port = await freePort();
            srv = runStep({ backend, phase: 'serve', work, cwd: app, hide, listenPort: port, keepRunning: true, cmd: process.execPath, args: [...bin, 'start', '-H', '127.0.0.1', '-p', String(port)] });
            if (!(await waitForHttp(`http://127.0.0.1:${port}/`, 60_000))) { await srv.stop(); throw new VerifyFallback('serve_failed', tail(srv.log())); }
          } else {
            const s = await serveStatic(join(app, 'dist'), { spa: true });
            port = s.port;
            srv = { stop: s.close };
          }
          try {
            const page = await browser.newPage(VIEWPORT, { allowPort: port });
            for (const r of routes) shots[side].push(await shoot(page, `http://127.0.0.1:${port}${r}`));
          } finally { await srv.stop(); }
        }
      }
    } finally {
      await browser.close();
    }
    const out = [];
    for (let i = 0; i < routes.length; i++) out.push({ route: routes[i], ...(await compare(shots.before[i], shots.after[i], plan)) });
    return { mode: isStatic ? 'static' : 'app', reason: null, routes: out, log };
  } finally {
    if (!keepWork) await rm(work, { recursive: true, force: true }).catch(() => {});
  }
}

const tail = (s) => String(s || '').trim().split('\n').slice(-6).join('\n').slice(-600);

/**
 * A Chromium opener for verify*: offline contexts allow only about:/data:,
 * app contexts only http://127.0.0.1:<allowPort>.
 */
export function chromiumOpener({ chromium, launchOptions = {}, installRequestGuard }) {
  return async ({ offline }) => {
    const browser = await chromium.launch({ headless: true, ...launchOptions });
    const contexts = [];
    return {
      async newPage(viewport, { allowPort = null } = {}) {
        const context = await browser.newContext({ viewport, deviceScaleFactor: 1, offline: !!offline, serviceWorkers: 'block', acceptDownloads: false });
        contexts.push(context);
        const local = localOnlyGuard();
        const prefix = allowPort ? `http://127.0.0.1:${allowPort}/` : null;
        await installRequestGuard(context, async (url) => (prefix && String(url).startsWith(prefix)) || (await local(url)));
        return context.newPage();
      },
      async close() {
        for (const c of contexts) await c.close().catch(() => {});
        await browser.close().catch(() => {});
      },
    };
  };
}

/** Every regular file of a local folder as entries (for the CLI and tests), links skipped. */
export async function dirEntries(root, { maxBytes = 64 * 1024 * 1024 } = {}) {
  const out = [];
  let total = 0;
  const walk = async (dir, rel) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const path = rel ? `${rel}/${e.name}` : e.name;
      if (!safeRelPath(path) || SKIP_DIR.test(`${path}/`)) continue;
      const st = await lstat(join(dir, e.name));
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) await walk(join(dir, e.name), path);
      else if (st.isFile() && st.size <= 8 * 1024 * 1024 && (total += st.size) <= maxBytes) out.push({ path, data: await readFile(join(dir, e.name)) });
    }
  };
  await walk(root, '');
  return out;
}

export { STEP_LIMITS };
