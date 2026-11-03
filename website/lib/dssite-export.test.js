import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import JSZip from 'jszip';
import { assembleSite, pageFile, zipSite } from './dssite/zip.js';
import { buildDownloads, unflatten } from './dssite/downloads.js';
import { DOWNLOAD_NAMES } from './dssite/downloads-meta.js';
import { docOf } from './dssite/test-fixture.js';
import { sanitizeSvg } from './dssite/svg.js';
import { docsExtras } from './dssite/extras.js';
import { buildDoc } from './dssite/doc.js';
import { contrast, ramp, onColor, ensureContrast, luminance } from './dssite/color.js';
import { easingPoints, safeEasing } from './dssite/easing.js';
import { renderApp, esc } from './dssite/render.js';
import { buildCss } from './dssite/styles.js';

const change = { n: 2, created_at: '2026-02-01T00:00:00Z', change: { headline: 'Primary colour changed', severity: 'major', sentences: ['Primary went purple'] } };
const input = (extra = {}) => {
  const doc = docOf('#8a4fe0');
  return { title: 'Example', doc, brand: { brand_name: 'Acme', accent: '#2f6fed', mode: 'dark' }, version: { n: 3, created_at: '2026-03-01T00:00:00Z' }, changes: [change], downloads: buildDownloads(doc), ...extra };
};

test('the export has every page, the assets, the downloads and the data', () => {
  const files = assembleSite(input());
  for (const f of ['index.html', 'colors.html', 'typography.html', 'spacing.html', 'shape.html', 'motion.html', 'components.html', 'icons.html', 'voice.html', 'changelog.html', 'downloads.html',
    'assets/site.css', 'assets/site.js', 'data/design.json', 'README.txt']) {
    assert.ok(files[f], `missing ${f}`);
  }
  for (const name of DOWNLOAD_NAMES) assert.ok(files[`downloads/${name}`], `missing downloads/${name}`);
  assert.equal(pageFile('overview'), 'index.html');
  assert.equal(JSON.parse(files['data/design.json']).title, 'Example');
});

test('pages that have no data are left out of the export', () => {
  const doc = docOf('#8a4fe0', { extras: {} });
  const files = assembleSite(input({ doc, changes: [], downloads: buildDownloads(doc) }));
  assert.equal(files['icons.html'], undefined);
  assert.equal(files['voice.html'], undefined);
  assert.equal(files['changelog.html'], undefined);
  assert.ok(!files['index.html'].includes('icons.html'), 'no link to a missing page');
});

test('export pages link to each other relatively and apply the brand', () => {
  const files = assembleSite(input());
  const page = files['colors.html'];
  assert.match(page, /href="index\.html"/);
  assert.match(page, /href="typography\.html"/);
  assert.match(page, /<link rel="stylesheet" href="assets\/site\.css">/);
  assert.match(page, /<script src="assets\/site\.js">/);
  assert.match(page, /data-theme="dark"/, 'forced dark mode');
  assert.match(page, />Acme</, 'brand name');
  assert.ok(!/href="\/ds\//.test(page), 'no hosted absolute links');
  assert.match(files['assets/site.css'], /--ds-accent:#2f6fed/);
  assert.match(files['downloads.html'], /href="downloads\/design-tokens\.json"/);
});

test('the export script is the real, self-contained boot function', () => {
  const js = assembleSite(input())['assets/site.js'];
  assert.match(js, /^\(function boot\(\)/);
  // it must run on its own: evaluating it in an empty context only fails on missing DOM, not on a missing import
  assert.doesNotThrow(() => new vm.Script(js));
});

test('the ZIP opens and holds exactly the assembled files', async () => {
  const buf = await zipSite(input());
  assert.ok(Buffer.isBuffer(buf));
  const zip = await JSZip.loadAsync(buf);
  const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir).sort();
  assert.deepEqual(names, Object.keys(assembleSite(input())).sort());
  assert.match(await zip.file('index.html').async('string'), /<!doctype html>/);
  const tokens = JSON.parse(await zip.file('downloads/design-tokens.json').async('string'));
  assert.ok(tokens.primitive || tokens.semantic);
});

test('the same site zips to the same bytes', async () => {
  const [a, b] = await Promise.all([zipSite(input()), zipSite(input())]);
  assert.ok(a.equals(b));
});

test('downloads: every listed format is built, and tokens round trip', () => {
  const doc = docOf('#8a4fe0');
  const files = buildDownloads(doc);
  for (const name of DOWNLOAD_NAMES) assert.ok(files[name]?.length > 20, name);
  const dtcg = JSON.parse(files['design-tokens.json']);
  assert.equal(dtcg.primitive.color.brand.primary.$value, '#8a4fe0');
  assert.match(files['variables.css'], /--primitive-color-brand-primary: #8a4fe0;/);
  assert.match(files['variables.css'], /--semantic-color-action-primary: var\(--primitive-color-brand-primary\);/);
  assert.match(files['tokens.scss'], /\$primitive-color-brand-primary: #8a4fe0;/);
  assert.match(files['tailwind-v4.css'], /@theme \{[\s\S]*--color-primary: #8a4fe0;/);
});

test('unflatten ignores prototype pollution keys', () => {
  const tree = unflatten({ '__proto__.polluted': { type: 'x', value: 1 }, 'a.constructor': { type: 'x', value: 1 }, 'a.b': { type: 'x', value: 2 } });
  assert.equal({}.polluted, undefined);
  assert.equal(Object.keys(tree).includes('__proto__'), false);
  assert.equal(tree.a.b.$value, 2);
});

test('SVG icons are rebuilt from an allow-list; anything dangerous is rejected', () => {
  assert.equal(sanitizeSvg('<svg viewBox="0 0 24 24"><path d="M5 12h14" fill="none" stroke="#000"/></svg>'),
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M5 12h14" fill="none" stroke="#000"/></svg>');
  const bad = [
    '<svg><script>alert(1)</script></svg>',
    '<svg><foreignObject><div/></foreignObject></svg>',
    '<svg><use href="#a"/></svg>',
    '<svg><image href="http://x/y.png"/></svg>',
    '<svg><style>*{}</style></svg>',
    '<svg><path d="M0 0" fill="url(#x)"/></svg>',
    '<svg><path d="M0 0" fill="javascript:alert(1)"/></svg>',
    '<svg><!-- c --><path d="M0 0"/></svg>',
    '<svg><path d="M0 0"></svg>',
    '<svg><path d="M0 0"/></svg><svg></svg>',
    '<svg><a xlink:href="javascript:x"><path d="M0 0"/></a></svg>',
    '<img src=x onerror=alert(1)>',
    `<svg>${'<g>'.repeat(900)}</svg>`,
    '',
    null,
  ];
  for (const b of bad) assert.equal(sanitizeSvg(b), null, String(b).slice(0, 50));
});

test('SVG attributes that are not on the list are dropped, not trusted', () => {
  const out = sanitizeSvg('<svg viewBox="0 0 8 8" onclick="x()" style="x:y" class="a" id="b"><circle cx="4" cy="4" r="2" href="x" onmouseover="y()"/></svg>');
  assert.ok(out);
  for (const w of ['onclick', 'style', 'class', 'id=', 'href', 'onmouseover']) assert.ok(!out.includes(w), w);
  assert.match(out, /<circle cx="4" cy="4" r="2"\/>/);
});

test('the document is rebuilt clean: bad hex, fonts and icons never reach a page', () => {
  const doc = buildDoc({
    roles: { primary: 'red', background: '#FFFFFF', fontBody: 'Evil"; } body{display:none} .x{' },
    colors: [{ hex: 'javascript:1' }, { hex: '#ABCDEF', share: 0.5, count: 3 }],
    fonts: [{ family: '</style><script>' }, { family: 'Inter', share: 1 }],
    motion: { easings: ['cubic-bezier(0,0,1,1); background:url(x)', 'ease'], durations: [100, 'x', -5] },
  }, { title: 'T<b>', extras: { icons: [{ svg: '<svg><script/></svg>' }, { svg: '<svg><path d="M0 0"/></svg>' }] } });
  assert.equal(doc.roles.primary, null);
  assert.equal(doc.roles.background, '#ffffff');
  assert.equal(doc.roles.fontBody, null);
  assert.deepEqual(doc.colors.map((c) => c.hex), ['#abcdef']);
  assert.deepEqual(doc.fonts.map((f) => f.family), ['Inter']);
  assert.deepEqual(doc.motion.easings, ['ease']);
  assert.deepEqual(doc.motion.durations, [100]);
  assert.equal(doc.icons.length, 1);
});

test('extras: voice and icons are read from the full extraction and kept small', () => {
  const extras = docsExtras({
    voice: { tone: 'playful', ctaVerbs: Array(30).fill('go'), buttonPatterns: ['Get started'], sampleHeadings: ['Hi'] },
    icons: { icons: Array.from({ length: 40 }, () => ({ svg: '<svg><path d="M0 0"/></svg>', style: 'outlined', sizeClass: 'md' })) },
    iconSystem: { library: 'lucide' },
  });
  assert.equal(extras.voice.ctaVerbs.length, 12);
  assert.equal(extras.icons.length, 24);
  assert.equal(extras.iconLibrary, 'lucide');
  assert.deepEqual(docsExtras({}), {});
});

test('rendered pages escape everything that came from the document', () => {
  const doc = docOf('#8a4fe0');
  doc.title = '<img src=x onerror=1>';
  doc.url = 'javascript:alert(1)';
  doc.voice.sampleHeadings = ['<script>alert(1)</script>'];
  doc.fonts[0].family = 'Inter';
  const ctx = { site: { title: '<img src=x onerror=1>' }, brand: { brand_name: '<script>x</script>', tagline: '"><svg onload=1>' }, version: { n: 1, created_at: '2026-01-01T00:00:00Z' }, versions: [], changes: [], href: (id) => `/${id}`, fileHref: () => '#' };
  for (const page of ['overview', 'voice', 'colors', 'components']) {
    const { html } = renderApp(doc, { ...ctx, page });
    assert.ok(!/<script>alert|<img src=x|<svg onload/.test(html), page);
    assert.ok(!html.includes('href="javascript:'), page);
  }
});

test('colour maths: contrast, ramps and readable text', () => {
  assert.equal(Math.round(contrast('#000000', '#ffffff')), 21);
  assert.equal(contrast('#777777', '#777777'), 1);
  assert.equal(onColor('#ffffff'), '#111111');
  assert.equal(onColor('#000000'), '#ffffff');
  const r = ramp('#8a4fe0');
  assert.equal(r.length, 11);
  assert.equal(r.filter((s) => s.base).length, 1);
  assert.equal(r.find((s) => s.base).hex, '#8a4fe0');
  const lums = r.map((s) => luminance(s.hex));
  for (let i = 1; i < lums.length; i += 1) assert.ok(lums[i] <= lums[i - 1] + 1e-9, 'ramp gets darker');
  assert.ok(contrast(ensureContrast('#d4f56b', '#ffffff'), '#ffffff') >= 4.5);
  assert.ok(contrast(ensureContrast('#1c1f3b', '#0f1020'), '#0f1020') >= 4.5);
});

test('the accent stays readable in both themes whatever the owner picks', () => {
  for (const accent of ['#d4f56b', '#8a4fe0', '#000000', '#ffffff', '#ff0000']) {
    const css = buildCss({ accent });
    const links = [...css.matchAll(/--ds-link:(#[0-9a-f]{6})/g)].map((m) => m[1]);
    const bgs = [...css.matchAll(/--ds-bg:(#[0-9a-f]{6})/g)].map((m) => m[1]);
    assert.equal(links.length, 3);
    assert.ok(contrast(links[0], bgs[0]) >= 4.5, `light ${accent}`);
    assert.ok(contrast(links[1], bgs[1]) >= 4.5, `dark ${accent}`);
    const on = css.match(/--ds-on-accent:(#[0-9a-f]{6})/)[1];
    assert.ok(contrast(on, accent) >= 4.5, `button text ${accent}`);
  }
});

test('easing: only drawable, well formed curves pass', () => {
  assert.deepEqual(easingPoints('cubic-bezier(0.4, 0, 0.2, 1)'), [0.4, 0, 0.2, 1]);
  assert.deepEqual(easingPoints('ease-in-out'), [0.42, 0, 0.58, 1]);
  assert.equal(easingPoints('steps(4)'), null);
  assert.equal(easingPoints('cubic-bezier(2, 0, 0.2, 1)'), null);
  assert.equal(safeEasing('cubic-bezier(0,0,1,1); x'), null);
  assert.equal(safeEasing('  EASE  '), 'ease');
  assert.equal(esc('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});
