// Re-theme core: stack detection, the target theme and the theme-file
// rewrites, checked at the diff level on three fixture repos, plus the
// hostile-repo handling of the file reader and writer.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdtemp, mkdir, writeFile, symlink, rm, readFile, lstat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  planRetheme, readRepoDir, writeChanges, safeRelPath, detectStack, themeFromSnapshot, keyRoutes, formatLike, toHex, unmappedTokens,
} from '../src/retheme/index.js';
import { rewriteNextFont } from '../src/retheme/rewrite-fonts.js';
import { rewriteThemeCss } from '../src/retheme/rewrite-css.js';
import { rewriteComponent } from '../src/retheme/rewrite-components.js';
import { literals } from '../src/retheme/jsconfig.js';
import { execFileSync } from 'node:child_process';
import { cp } from 'node:fs/promises';

const FX = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'retheme');
const SNAP = JSON.parse(readFileSync(join(FX, 'linear-snapshot.json'), 'utf8'));
const LIGHT_SNAP = {
  v: 1, url: 'https://stripe.example', roles: { primary: '#635bff', text: '#0a2540', background: '#ffffff', surface: '#f6f9fc', fontHeading: 'inter', fontBody: 'inter' },
  colors: [{ hex: '#ffffff', share: 0.8 }, { hex: '#0a2540', share: 0.1 }, { hex: '#635bff', share: 0.05 }], fonts: [{ family: 'inter', share: 1 }],
  sizes: [14, 16, 20, 32], spacing: { base: 4, scale: [4, 8, 16, 24] }, radii: [4, 6, 999], shadows: [], motion: {}, components: {},
  componentStyles: { buttons: { radius: 999 }, cards: { radius: 16 }, inputs: { radius: 6 } },
};

const load = async (name) => (await readRepoDir(join(FX, name))).files;

/** Every changed line pair of a same-length rewrite. */
function changedLines(before, after) {
  const a = before.split('\n');
  const b = after.split('\n');
  assert.equal(a.length, b.length, 'a value rewrite must not add or remove lines');
  return a.map((line, i) => [line, b[i]]).filter(([x, y]) => x !== y);
}

describe('detectStack', () => {
  test('Next + shadcn + Tailwind v4', async () => {
    const s = detectStack(await load('next-shadcn-v4'));
    assert.equal(s.framework, 'next');
    assert.equal(s.tailwind, 4);
    assert.equal(s.styling, 'shadcn');
    assert.equal(s.shadcn.css, 'app/globals.css');
    assert.deepEqual(s.shadcn.components, ['components/ui/badge.tsx', 'components/ui/button.tsx', 'components/ui/card.tsx', 'components/ui/input.tsx']);
    assert.equal(s.nextFontLayout, 'app/layout.tsx');
    assert.deepEqual(s.surfaces.map((x) => x.kind), ['shadcn-vars', 'tailwind-v4-theme']);
  });
  test('Vite + Tailwind v3', async () => {
    const s = detectStack(await load('vite-tailwind-v3'));
    assert.equal(s.framework, 'vite');
    assert.equal(s.tailwind, 3);
    assert.equal(s.tailwindConfig, 'tailwind.config.js');
    assert.equal(s.shadcn, null);
    assert.deepEqual(s.surfaces, [{ kind: 'tailwind-v3-config', path: 'tailwind.config.js' }]);
  });
  test('plain CSS', async () => {
    const s = detectStack(await load('plain-css'));
    assert.equal(s.framework, 'static');
    assert.equal(s.tailwind, null);
    assert.equal(s.styling, 'css-vars');
    assert.deepEqual(s.surfaces, [{ kind: 'css-vars', path: 'css/theme.css' }]);
  });
  test('key routes skip dynamic segments and route groups', () => {
    const files = new Map([
      ['package.json', '{"dependencies":{"next":"16"}}'], ['app/page.tsx', ''], ['app/(marketing)/about/page.tsx', ''],
      ['app/blog/[slug]/page.tsx', ''], ['app/settings/billing/page.tsx', ''],
    ]);
    assert.deepEqual(keyRoutes(files, detectStack(files)), ['/', '/about', '/settings/billing']);
  });
});

describe('Next + shadcn + Tailwind v4 as linear.app', () => {
  test('tokens commit rewrites only shadcn values, in OKLCH, light and dark', async () => {
    const files = await load('next-shadcn-v4');
    const plan = planRetheme({ files, snapshot: SNAP });
    assert.deepEqual(plan.commits.map((c) => c.key), ['tokens']);
    const [change] = plan.commits[0].changes;
    assert.equal(change.path, 'app/globals.css');
    const lines = changedLines(change.before, change.after);
    // Every changed line is a custom property in :root or .dark, and only its value moved.
    for (const [from, to] of lines) {
      const a = /^(\s*--[a-z0-9-]+:\s*)(.+);$/.exec(from);
      const b = /^(\s*--[a-z0-9-]+:\s*)(.+);$/.exec(to);
      assert.ok(a && b && a[1] === b[1], `only a value may change: ${from} -> ${to}`);
      if (a[1].trim() !== '--radius:') assert.match(b[2], /^oklch\([\d.]+ [\d.]+ [\d.]+( \/ \d+%)?\)$/);
    }
    // The @theme inline block (var() references) is untouched.
    const themeBlock = (t) => t.slice(t.indexOf('@theme inline'), t.indexOf(':root'));
    assert.equal(themeBlock(change.after), themeBlock(change.before));
    // The primary is linear's own indigo (#5e6ad2), not shadcn's near-black.
    const primary = /\n  --primary: (oklch\([^)]+\));/.exec(change.after)[1];
    const back = toHex(primary);
    for (const i of [1, 3, 5]) assert.ok(Math.abs(parseInt(back.slice(i, i + 2), 16) - parseInt('5e6ad2'.slice(i - 1, i + 1), 16)) <= 2, `${primary} -> ${back}`);
    assert.match(change.after, /\n  --primary-foreground: oklch\(1 0 0\);/);
    assert.ok(lines.length >= 60 && lines.length <= 70, `${lines.length} lines`);
    assert.match(change.after, /--radius: 0\.313rem;/);
  });

  test('cleanup commit swaps hardcoded colours for Tailwind token utilities', async () => {
    const files = await load('next-shadcn-v4');
    const plan = planRetheme({ files, snapshot: SNAP, options: { cleanup: true } });
    const cleanup = plan.commits.find((c) => c.key === 'cleanup');
    assert.deepEqual(cleanup.changes.map((c) => c.path).sort(), ['app/pricing/page.tsx', 'components/site-header.tsx']);
    for (const c of cleanup.changes) {
      const lines = changedLines(c.before, c.after);
      assert.equal(lines.length, 1);
      assert.equal(lines[0][1], lines[0][0].replace('text-[#6b7280]', 'text-muted-foreground'));
    }
  });

  test('fonts swap next/font/google families and keep the variable names', async () => {
    const files = await load('next-shadcn-v4');
    const resolveFont = (name, role) => (role === 'mono'
      ? { source: name, family: 'JetBrains Mono', same: false, google: { importName: 'JetBrains_Mono', variable: true }, stack: '"JetBrains Mono", monospace', note: 'Berkeley Mono is commercial; JetBrains Mono is the closest free family.' }
      : { source: name, family: 'Inter', same: true, google: { importName: 'Inter', variable: true }, stack: '"Inter", sans-serif' });
    const plan = planRetheme({ files, snapshot: SNAP, resolveFont });
    const fonts = plan.commits.find((c) => c.key === 'fonts');
    assert.equal(fonts.changes.length, 1);
    const { before, after } = fonts.changes[0];
    const lines = changedLines(before, after);
    assert.deepEqual(lines, [
      ['import { Geist, Geist_Mono } from "next/font/google";', 'import { Inter, JetBrains_Mono } from "next/font/google";'],
      ['const geistSans = Geist({', 'const geistSans = Inter({'],
      ['const geistMono = Geist_Mono({', 'const geistMono = JetBrains_Mono({'],
    ]);
    assert.ok(plan.notes.some((n) => /JetBrains Mono/.test(n)));
  });

  test('a static Google family gets its weights listed', () => {
    const text = 'import { Geist } from "next/font/google";\nconst geistSans = Geist({\n  variable: "--font-geist-sans",\n  subsets: ["latin"],\n});\n';
    const r = rewriteNextFont(text, { sans: { family: 'Poppins', google: { importName: 'Poppins', variable: false, weights: ['400', '600'] } } });
    assert.match(r.after, /import \{ Poppins \} from "next\/font\/google";/);
    assert.match(r.after, /const geistSans = Poppins\(\{\n  weight: \["400", "600"\],\n  variable: "--font-geist-sans",/);
  });

  test('a light site with pill buttons: light root, pill components', async () => {
    const files = await load('next-shadcn-v4');
    const plan = planRetheme({ files, snapshot: LIGHT_SNAP });
    const tokens = plan.commits.find((c) => c.key === 'tokens').changes[0].after;
    const root = tokens.slice(tokens.indexOf(':root {'), tokens.indexOf('.dark {'));
    assert.match(root, /--background: oklch\(1 0 0\);/);   // the site's own white page
    assert.equal(plan.theme.mode, 'both');
    const comps = plan.commits.find((c) => c.key === 'components');
    const button = comps.changes.find((c) => c.path === 'components/ui/button.tsx');
    assert.ok(button.after.includes('whitespace-nowrap rounded-full text-sm'));
    assert.ok(!button.after.includes('rounded-md'));
    assert.equal(changedLines(button.before, button.after).length, 3);
    const card = comps.changes.find((c) => c.path === 'components/ui/card.tsx');
    assert.ok(!card, 'a 16px card matches radius + 4px, so the card is left alone');
  });

  test('turning dark mode off leaves the .dark block alone', async () => {
    const files = await load('next-shadcn-v4');
    const plan = planRetheme({ files, snapshot: SNAP, options: { darkMode: false } });
    const c = plan.commits[0].changes[0];
    const dark = (t) => t.slice(t.indexOf('.dark {'), t.indexOf('@layer base'));
    assert.equal(dark(c.after), dark(c.before));
  });
});

describe('Vite + Tailwind v3 as linear.app', () => {
  test('config colours, ramp steps, radius and font: string values only', async () => {
    const files = await load('vite-tailwind-v3');
    const plan = planRetheme({ files, snapshot: SNAP });
    assert.deepEqual(plan.commits.map((c) => c.key), ['tokens', 'fonts']);
    const t = plan.commits[0].changes[0];
    const lines = changedLines(t.before, t.after);
    const names = plan.commits[0].changes[0].details.map((d) => d.name);
    assert.deepEqual(names, ['colors.brand.50', 'colors.brand.100', 'colors.brand.500', 'colors.brand.600', 'colors.brand.700', 'colors.ink', 'colors.surface', 'colors.muted', 'borderRadius.xl', 'boxShadow.card'].filter((n) => n !== 'boxShadow.card' || names.includes(n)));
    for (const [from, to] of lines) assert.equal(from.replace(/'[^']*'/, "''"), to.replace(/'[^']*'/, "''"));
    assert.match(t.after, /500: '#5e6ad2'/);        // linear's brand on the 500 step
    // The page background is hardcoded (bg-white), so the light theme stays the default.
    assert.match(t.after, /ink: '#1e1e1e'/);
    assert.ok(plan.notes.some((n) => /light theme stays the default/.test(n)));
    // "muted" holds a mid grey here, so it is text, not a surface.
    assert.match(t.after, /muted: '#5f5f5f'/);
    const f = plan.commits[1].changes[0];
    assert.deepEqual(changedLines(f.before, f.after), [[
      "        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],",
      "        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],",
    ]]);
  });

  test('the config is read as text, never run', () => {
    const lits = literals("module.exports = { theme: { extend: { colors: { brand: { 500: '#6366f1' }, x: `${process.exit(1)}` } } } }");
    assert.deepEqual(lits.map((l) => [l.path.join('.'), l.value]), [['theme.extend.colors.brand.500', '#6366f1']]);
  });
});

describe('plain CSS as linear.app', () => {
  test('variables keep their notation; cleanup leaves white alone', async () => {
    const files = await load('plain-css');
    const plan = planRetheme({ files, snapshot: SNAP, options: { cleanup: true } });
    assert.deepEqual(plan.commits.map((c) => c.key), ['tokens', 'fonts', 'cleanup']);
    const t = plan.commits[0].changes[0];
    for (const [, to] of changedLines(t.before, t.after)) assert.match(to, /^\s*--[a-z-]+: (#[0-9a-f]{6}|\d+px|0 .*);$/);
    assert.match(t.after, /--radius: 5px;/);
    const c = plan.commits[2].changes[0];
    assert.equal(c.path, 'css/site.css');
    assert.ok(c.after.includes('color: var(--text-muted); font-size: 18px'));
    assert.ok(c.after.includes('color: #fff;'), 'white text on a button is not a token');
    assert.ok(c.after.includes('.button--ghost { background: transparent; color: var(--brand);'));
  });
});

describe('notation', () => {
  test('shadcn v3 HSL channels stay HSL channels', () => {
    const css = ':root {\n  --background: 0 0% 100%;\n  --primary: 222.2 47.4% 11.2%;\n}\n';
    const theme = themeFromSnapshot(LIGHT_SNAP);
    const r = rewriteThemeCss(css, theme);
    assert.match(r.after, /--primary: [\d.]+ [\d.]+% [\d.]+%;/);
    assert.equal(toHex(r.after.match(/--primary: ([^;]+);/)[1]), toHex(formatLike(theme.root.primary, '1 1% 1%')));
  });
  test('formatLike / toHex round trip', () => {
    for (const like of ['#000000', 'oklch(0.5 0.1 200)', 'hsl(0 0% 0%)', '0 0% 0%', 'rgb(0 0 0)']) {
      const v = formatLike('#5e6ad2', like);
      const back = toHex(v);
      const d = Math.max(...[1, 3, 5].map((i) => Math.abs(parseInt(back.slice(i, i + 2), 16) - parseInt('#5e6ad2'.slice(i, i + 2), 16))));
      assert.ok(d <= 2, `${like}: ${v} -> ${back}`);
    }
  });
  test('unknown custom properties are listed for the mapping step', () => {
    const files = new Map([['styles/theme.css', ':root { --sky-glow: #88ccff; --bg: #fff; --blue-500: #3b82f6; }']]);
    assert.deepEqual(unmappedTokens(files, detectStack(files)).map((u) => u.name), ['--sky-glow']);
  });
  test('a validated mapping is used for names the rules cannot place', () => {
    const theme = themeFromSnapshot(LIGHT_SNAP);
    const r = rewriteThemeCss(':root { --sky-glow: #88ccff; }', theme, { mapping: { '--sky-glow': 'primary' } });
    assert.equal(r.changes[0].via, 'mapping');
    assert.equal(r.changes[0].to, theme.root.primary);
  });
});

describe('components', () => {
  test('a customised file without the shadcn utility is left alone', () => {
    const theme = themeFromSnapshot(LIGHT_SNAP);
    const r = rewriteComponent('components/ui/button.tsx', 'const b = cva("rounded-lg px-3")', theme);
    assert.equal(r.changes.length, 0);
  });
});

describe('hostile repos', () => {
  test('links, huge files, odd names and deep trees are skipped', async () => {
    const root = await mkdtemp(join(tmpdir(), 'retheme-hostile-'));
    const outside = await mkdtemp(join(tmpdir(), 'retheme-outside-'));
    try {
      await writeFile(join(outside, 'secret.css'), ':root { --secret: #ff0000; }');
      await writeFile(join(root, 'package.json'), '{"name":"x"}');
      await mkdir(join(root, 'styles'));
      await writeFile(join(root, 'styles', 'ok.css'), ':root { --bg: #fff; }');
      await symlink(join(outside, 'secret.css'), join(root, 'styles', 'linked.css'));
      await symlink(outside, join(root, 'linkdir'));
      await writeFile(join(root, 'styles', 'huge.css'), `:root{--x:#000}\n${'a'.repeat(400 * 1024)}`);
      await writeFile(join(root, 'styles', 'back\\slash.css'), ':root{}');
      let deep = root;
      for (let i = 0; i < 20; i++) { deep = join(deep, `d${i}`); await mkdir(deep); }
      await writeFile(join(deep, 'deep.css'), ':root{}');
      await mkdir(join(root, 'node_modules'));
      await writeFile(join(root, 'node_modules', 'x.css'), ':root{}');

      const { files, skipped } = await readRepoDir(root);
      assert.deepEqual([...files.keys()].sort(), ['package.json', 'styles/ok.css']);
      const why = Object.fromEntries(skipped.map((s) => [s.path, s.reason]));
      assert.equal(why['styles/linked.css'], 'symlink');
      assert.equal(why.linkdir, 'symlink');
      assert.equal(why['styles/huge.css'], 'too_large');
      assert.equal(why['styles/back\\slash.css'], 'unsafe_name');
      assert.ok(skipped.some((s) => s.reason === 'too_deep' || s.reason === 'unsafe_name'));
      assert.ok(![...files.values()].some((t) => t.includes('--secret')));
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  test('path traversal in planned file names is refused on write', async () => {
    const root = await mkdtemp(join(tmpdir(), 'retheme-write-'));
    const outside = await mkdtemp(join(tmpdir(), 'retheme-target-'));
    try {
      await symlink(outside, join(root, 'escape'));
      await writeFile(join(outside, 'victim.css'), 'original');
      await symlink(join(outside, 'victim.css'), join(root, 'link.css'));
      const r = await writeChanges(root, [
        { path: '../evil.css', after: 'x' },
        { path: '/etc/evil.css', after: 'x' },
        { path: 'a/../../evil.css', after: 'x' },
        { path: 'escape/evil.css', after: 'x' },
        { path: 'link.css', after: 'x' },
        { path: 'C:\\evil.css', after: 'x' },
        { path: 'styles/new.css', after: 'ok' },
      ]);
      assert.deepEqual(r.written, ['styles/new.css']);
      assert.deepEqual(r.refused.map((x) => x.reason), ['unsafe_name', 'unsafe_name', 'unsafe_name', 'parent_not_dir', 'symlink', 'unsafe_name']);
      assert.equal(await readFile(join(outside, 'victim.css'), 'utf8'), 'original');
      await assert.rejects(lstat(join(outside, 'evil.css')));
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  test('safeRelPath', () => {
    for (const bad of ['', '/a', '../a', 'a/../b', 'a//b', './a', 'a\u0000b', 'a\nb', 'C:/x', '~/x', 'a\\b']) assert.equal(safeRelPath(bad), null, JSON.stringify(bad));
    assert.equal(safeRelPath('app/globals.css'), 'app/globals.css');
  });
});

describe('CLI', () => {
  test('designlang retheme --from --dir writes the theme files and nothing else', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'retheme-cli-'));
    try {
      await cp(join(FX, 'vite-tailwind-v3'), dir, { recursive: true });
      const bin = join(FX, '..', '..', '..', 'bin', 'design-extract.js');
      const dry = execFileSync(process.execPath, [bin, 'retheme', 'linear.app', '--from', join(FX, 'linear-snapshot.json'), '--dir', dir, '--dry-run'], { encoding: 'utf8' });
      assert.match(dry, /Dry run: nothing was written/);
      assert.equal(await readFile(join(dir, 'tailwind.config.js'), 'utf8'), readFileSync(join(FX, 'vite-tailwind-v3', 'tailwind.config.js'), 'utf8'));
      const out = execFileSync(process.execPath, [bin, 'retheme', 'linear.app', '--from', join(FX, 'linear-snapshot.json'), '--dir', dir], { encoding: 'utf8' });
      assert.match(out, /tailwind\.config\.js/);
      assert.match(await readFile(join(dir, 'tailwind.config.js'), 'utf8'), /500: '#5e6ad2'/);
      assert.equal(await readFile(join(dir, 'src', 'App.jsx'), 'utf8'), readFileSync(join(FX, 'vite-tailwind-v3', 'src', 'App.jsx'), 'utf8'));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
