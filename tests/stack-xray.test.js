import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  detectStack, signalsFromHtml, getSignatures, basicList, combine, extractStackXray,
  planProbes, applyProbe, scanScript, scanStylesheet,
} from '../src/stack-xray/index.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const FIX = join(HERE, 'fixtures', 'stack-xray');
const sigs = getSignatures();
const cases = JSON.parse(readFileSync(join(FIX, 'cases.json'), 'utf8')).cases;

function run(input) {
  return detectStack(signalsFromHtml(input.html || '', input));
}
const find = (result, id) => result.detections.find((d) => d.id === id);

// -------------------------------------------------------------- signatures file

test('signatures.json is versioned and well formed', () => {
  assert.equal(sigs.schema, 1);
  assert.match(sigs.version, /^\d+\.\d+\.\d+$/);
  const groups = new Set(sigs.groups.map((g) => g.id));
  const ids = new Set();
  const types = new Set(['html', 'css', 'js', 'script', 'style', 'asset', 'url', 'meta', 'header', 'global', 'class']);
  for (const s of sigs.signatures) {
    assert.ok(!ids.has(s.id), `duplicate id ${s.id}`);
    ids.add(s.id);
    assert.ok(groups.has(s.group), `${s.id}: unknown group ${s.group}`);
    assert.ok(s.name && s.site, `${s.id}: name and site`);
    assert.ok(s.rules.length > 0, `${s.id}: no rules`);
    for (const r of s.rules) {
      assert.ok(types.has(r.type), `${s.id}: rule type ${r.type}`);
      assert.ok(r.weight > 0 && r.weight < 1, `${s.id}: weight ${r.weight}`);
      if (r.re) assert.doesNotThrow(() => new RegExp(r.re, r.flags || ''), `${s.id}: regex ${r.re}`);
      if (r.type === 'meta' || r.type === 'header' || r.type === 'global') assert.ok(r.name, `${s.id}: ${r.type} rule needs a name`);
      if (r.version === true && r.re) assert.ok(/\((?!\?)/.test(r.re || ''), `${s.id}: version:true needs a capture group in ${r.re}`);
    }
    for (const i of s.implies || []) assert.ok(sigs.signatures.some((x) => x.id === i), `${s.id}: implies unknown ${i}`);
  }
});

test('every signature has a fixture case, and every case has a signature', () => {
  const ids = sigs.signatures.map((s) => s.id).sort();
  assert.deepEqual(Object.keys(cases).sort(), ids);
});

for (const def of sigs.signatures) {
  test(`signature ${def.id} (${def.group}) is detected from its fixture`, () => {
    const { input, expect } = cases[def.id];
    const result = run(input);
    const d = find(result, def.id);
    assert.ok(d, `${def.id} not detected; got ${result.detections.map((x) => x.id).join(', ') || 'nothing'}`);
    assert.equal(d.name, def.name);
    assert.equal(d.group, def.group);
    assert.ok(d.confidence >= 0.5 && d.confidence <= 0.99, `confidence ${d.confidence}`);
    assert.ok(d.evidence.length > 0, 'evidence');
    assert.ok(d.evidence.every((e) => e.type && e.detail && e.weight > 0));
    if (expect.version !== undefined) {
      assert.equal(d.version, expect.version);
      assert.equal(d.versionKind, expect.kind);
    }
    for (const [k, v] of Object.entries(expect.extras || {})) assert.equal(d.extras?.[k], v, `extras.${k}`);
  });
}

test('a page with no stack signals detects nothing', () => {
  const html = '<!doctype html><html><head><title>Plain</title><link rel="stylesheet" href="/style.css"></head><body class="home main"><div class="container"><p class="intro text">Hello</p><a class="button" href="/x">Go</a></div></body></html>';
  assert.deepEqual(detectStack(signalsFromHtml(html)).detections, []);
});

test('ordinary class names do not read as a framework', () => {
  const html = '<body><div class="row column hero card nav-item btn flex grid container"></div><i class="icon icon-home p-2 m-1"></i></body>';
  const ids = detectStack(signalsFromHtml(html)).detections.map((d) => d.id);
  for (const bad of ['bootstrap', 'bulma', 'tailwind', 'primeui', 'fontawesome']) assert.ok(!ids.includes(bad), `${bad} false positive`);
});

// ------------------------------------------------------------ realistic pages

function page(name, extra = {}) {
  const html = readFileSync(join(FIX, 'pages', name), 'utf8');
  return detectStack(signalsFromHtml(html, extra));
}
function expectPage(result, present, absent = []) {
  for (const [id, version, kind] of present) {
    const d = find(result, id);
    assert.ok(d, `${id} missing; got ${result.detections.map((x) => `${x.id}@${x.version}`).join(', ')}`);
    if (version !== undefined) assert.equal(d.version, version, `${id} version`);
    if (kind !== undefined) assert.equal(d.versionKind, kind, `${id} versionKind`);
  }
  for (const id of absent) assert.ok(!find(result, id), `${id} should not be detected`);
}

test('page: Next.js app with Tailwind, shadcn/ui, Radix, Lucide, next/font, Vercel', () => {
  const r = page('next-tailwind-shadcn.html', { headers: { server: 'Vercel', 'x-vercel-id': 'iad1::abc-123' }, url: 'https://acme.example/' });
  expectPage(r, [
    ['next', '14.2.3', 'exact'], ['react'], ['tailwind', '3.4+', 'floor'], ['shadcn'], ['radix-ui'], ['lucide'],
    ['next-font'], ['vercel'], ['vercel-analytics'], ['framer-motion'],
  ], ['bootstrap', 'nuxt', 'wordpress']);
  const next = find(r, 'next');
  assert.equal(next.extras.buildId, 'zQ4kP9mXw2Lr7Tn_Vb1Ya');
  assert.equal(next.extras.router, 'pages');
  const tw = find(r, 'tailwind');
  assert.equal(tw.extras.config.darkMode, 'class');
  assert.ok(tw.extras.config.semanticColors.includes('primary'));
  assert.ok(find(r, 'react').implied);
  assert.equal(find(r, 'react').version, null);
});

test('page: WordPress with Bootstrap, jQuery, Font Awesome kit, Google Fonts, GA4', () => {
  const r = page('wordpress-bootstrap.html', { headers: { server: 'cloudflare', 'cf-ray': '8a1b2c3d4e5f6a7b-LHR' } });
  expectPage(r, [
    ['wordpress', '6.5.2', 'exact'], ['bootstrap', '5.3.2', 'exact'], ['jquery', '3.7.1', 'exact'], ['fontawesome'],
    ['google-fonts'], ['google-analytics'], ['jsdelivr'], ['cloudflare'],
  ], ['tailwind', 'shopify', 'webflow']);
  assert.equal(find(r, 'fontawesome').extras.kitId, 'abcdef1234');
  assert.equal(find(r, 'google-analytics').extras.measurementId, 'G-HARBOUR001');
  assert.equal(find(r, 'google-fonts').extras.families, 'Playfair+Display');
});

test('page: Shopify Dawn with GTM, Hotjar and Cloudinary', () => {
  const r = page('shopify-dawn.html');
  expectPage(r, [['shopify'], ['google-tag-manager'], ['hotjar'], ['cloudinary']]);
  assert.equal(find(r, 'shopify').extras.theme, 'Dawn');
  assert.equal(find(r, 'shopify').extras.themeVersion, '15.2.0');
  assert.equal(find(r, 'google-tag-manager').extras.containerId, 'GTM-LINEN01');
  assert.equal(find(r, 'hotjar').extras.siteId, '3456789');
});

test('page: Webflow with GSAP, ScrollTrigger, Lottie and Adobe Fonts', () => {
  const r = page('webflow-gsap.html');
  expectPage(r, [['webflow'], ['gsap', '3.12.5', 'exact'], ['lottie', '2.0.4', 'exact'], ['adobe-fonts'], ['jquery', '3.5.1', 'exact'], ['unpkg'], ['cdnjs']]);
  assert.equal(find(r, 'adobe-fonts').extras.kitId, 'xyz7890');
});

test('page: React with MUI, Emotion and Material Icons, built with Vite', () => {
  const r = page('react-mui-emotion.html');
  expectPage(r, [['react', '18.2.0', 'exact'], ['mui', '5.15.14', 'exact'], ['emotion'], ['material-icons'], ['vite']]);
});

test('page: Nuxt 3 with Vuetify, Tailwind v4 layers and Bunny Fonts', () => {
  const r = page('nuxt-vuetify.html');
  expectPage(r, [['nuxt', '3.11.2', 'exact'], ['vue'], ['vuetify', '3.x', 'major'], ['bunny-fonts']]);
  const tw = find(r, 'tailwind');
  assert.ok(tw, 'tailwind v4 from @layer order');
  assert.equal(tw.version, '4.0+');
  assert.equal(tw.versionKind, 'floor');
});

test('page: SvelteKit with Svelte 5, Tailwind 4 banner, daisyUI and Remix Icon', () => {
  const r = page('sveltekit-daisyui.html');
  expectPage(r, [['sveltekit'], ['svelte', '5.19.0', 'exact'], ['tailwind', '4.0.9', 'exact'], ['daisyui', '5.0.0', 'exact'], ['remixicon']]);
});

// -------------------------------------------------------------------- engine

test('an exact version beats a floor and a major guess; conflicting exact versions are kept', () => {
  const r = detectStack(signalsFromHtml('<html data-bs-theme="dark">', {
    css: '/*! * Bootstrap v5.3.2 */',
    scripts: ['https://cdn.jsdelivr.net/npm/bootstrap@5.2.0/dist/js/bootstrap.min.js'],
  }));
  const d = find(r, 'bootstrap');
  assert.equal(d.version, '5.3.2');
  assert.deepEqual(d.extras.otherVersions, ['5.2.0']);
});

test('confidence adds independent evidence and never reaches 1', () => {
  assert.equal(combine([0.5]), 0.5);
  assert.equal(combine([0.5, 0.5]), 0.75);
  assert.equal(combine([0.99, 0.99, 0.99]), 0.99);
  const strong = find(run(cases.next.input), 'next');
  const weak = find(detectStack(signalsFromHtml('', { scripts: ['/_next/static/chunks/app.js'] })), 'next');
  assert.ok(strong.confidence > weak.confidence);
});

test('a single weak signal stays below the threshold', () => {
  const r = detectStack(signalsFromHtml('<div data-state="open"></div>'));
  assert.ok(!find(r, 'radix-ui'));
});

test('implied technologies carry lower confidence, no version, and say why', () => {
  const r = run(cases.docusaurus.input);
  const react = find(r, 'react');
  assert.ok(react.implied);
  assert.ok(react.confidence < find(r, 'docusaurus').confidence);
  assert.equal(react.evidence[0].type, 'implied');
  assert.match(react.evidence[0].detail, /Docusaurus/);
});

test('detections are sorted by group, then confidence', () => {
  const r = page('wordpress-bootstrap.html');
  const order = sigs.groups.map((g) => g.id);
  const idx = r.detections.map((d) => order.indexOf(d.group));
  assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
});

test('evidence is capped and each item names its source', () => {
  const r = page('next-tailwind-shadcn.html');
  for (const d of r.detections) {
    assert.ok(d.evidence.length <= 8);
    assert.ok(d.evidence.every((e) => e.detail.length <= 140));
  }
});

test('basicList is names and groups only', () => {
  const list = basicList(page('shopify-dawn.html'));
  assert.ok(list.length > 0);
  for (const item of list) assert.deepEqual(Object.keys(item).sort(), ['group', 'id', 'name']);
});

test('extractStackXray falls back to the older stack block', () => {
  const r = extractStackXray({
    url: 'https://x.example',
    stack: { scripts: ['https://x.example/_next/static/chunks/main-4f3a2b1c.js', 'https://x.example/_next/static/abc12345XYZ/_buildManifest.js'], metas: [], classNameSample: [], windowGlobals: ['__NEXT_DATA__'] },
  });
  assert.ok(find(r, 'next'));
});

// ------------------------------------------------------------------ Tailwind

function tw(classes, css = '') {
  return find(detectStack(signalsFromHtml('', { classes, css })), 'tailwind');
}
const BASE = 'flex items-center justify-between gap-4 p-4 text-sm font-medium rounded-lg border bg-white shadow-md grid grid-cols-3 w-full h-10 mt-2 truncate';

test('tailwind: dense utilities are detected without any CSS', () => {
  const d = tw([BASE, 'md:flex hover:bg-gray-100']);
  assert.ok(d);
  assert.equal(d.version, null);
});

test('tailwind: version floors come from the utilities that date a build', () => {
  assert.equal(tw([BASE, 'size-4']).version, '3.4+');
  assert.equal(tw([BASE, 'ps-4 md:flex']).version, '3.3+');
  assert.equal(tw([BASE, 'group/item md:flex']).version, '3.2+');
  assert.equal(tw([BASE, 'shadow-xs hover:bg-gray-100']).version, '4.0+');
  assert.equal(tw([BASE, 'bg-linear-to-r md:flex']).version, '4.0+');
  assert.equal(tw([BASE, 'text-shadow-md md:flex']).version, '4.1+');
  assert.equal(tw([BASE, 'bg-gradient-to-r md:flex'], '*,::before,::after{--tw-border-spacing-x:0}').version, '3.x');
});

test('tailwind: a banner overrides every inferred version', () => {
  const d = tw([BASE, 'shadow-xs'], '/*! tailwindcss v4.0.14 | MIT License */');
  assert.equal(d.version, '4.0.14');
  assert.equal(d.versionKind, 'exact');
});

test('tailwind: config hints', () => {
  const d = tw([
    BASE, 'dark:bg-slate-900 md:flex', 'bg-brand-500 text-brand-700 border-accent-200', 'prose prose-lg', 'w-[320px] top-[3px]',
    'bg-background text-foreground bg-primary text-muted-foreground',
  ], '.dark .dark\\:bg-slate-900{background:#0f172a}.prose{max-width:65ch}@layer theme, base, components, utilities;');
  const c = d.extras.config;
  assert.equal(c.darkMode, 'class');
  assert.deepEqual(c.customColors, ['brand', 'accent']);
  assert.ok(c.plugins.includes('typography'));
  assert.equal(c.arbitraryValues, 2);
  assert.ok(c.semanticColors.includes('foreground'));
  assert.deepEqual(c.layers, ['theme', 'base', 'components', 'utilities']);
  assert.ok(c.variants.includes('dark'));
});

test('tailwind: media dark mode and a class prefix', () => {
  const d = tw([BASE, 'dark:bg-black', 'tw-flex tw-p-4 tw-text-sm tw-gap-2 tw-mt-1'], '@media (prefers-color-scheme: dark){.dark\\:bg-black{background:#000}}');
  assert.equal(d.extras.config.darkMode, 'media');
  assert.equal(d.extras.config.prefix, 'tw-');
});

test('tailwind: Play CDN is reported as the delivery', () => {
  const d = find(detectStack(signalsFromHtml('<script src="https://cdn.tailwindcss.com"></script>')), 'tailwind');
  assert.equal(d.extras.delivery, 'play-cdn');
});

test('tailwind: Bootstrap-style or semantic class soup is not Tailwind', () => {
  assert.equal(tw(['container row col-md-6 btn btn-primary navbar nav-item card-body']), undefined);
});

// ------------------------------------------------- script and stylesheet scans

test('scanScript keeps only the snippets signatures look for, and detection reads them back', () => {
  const body = `${'x'.repeat(5000)}window.next={version:"15.0.3",appDir:!0};${'y'.repeat(5000)}/** @license React v17.0.2\n * react-dom.production.min.js\n *\n * Copyright (c) Facebook */`;
  const snippets = scanScript(body);
  assert.ok(snippets.join('').length < 300);
  const r = detectStack({ js: snippets.join('\n'), scripts: ['/_next/static/chunks/main-app-aabbccdd.js'] });
  assert.equal(find(r, 'next').version, '15.0.3');
  assert.equal(find(r, 'react').version, '17.0.2');
});

// airbnb.com: react-is ships its own "@license React v16.13.1" banner next to
// react-dom 18.3.1. Only the react / react-dom banner or registration is React's version.
test('react: a react-is banner is not the React version; a canary react-dom registration is', () => {
  const reactIs = '/** @license React v16.13.1\n * react-is.production.min.js\n *\n * Copyright (c) Facebook */';
  const dom18 = 'Ia({findFiberByHostInstance:Vb,bundleType:0,version:"18.3.1",rendererPackageName:"react-dom"})';
  const r1 = detectStack({ js: [...scanScript(reactIs), ...scanScript(dom18)].join('\n') });
  assert.equal(find(r1, 'react').version, '18.3.1');
  assert.equal(find(r1, 'react').extras, undefined, 'no conflicting version reported');
  // vercel.com: React canaries have hyphens in the prerelease part.
  const canary = 'eC=df.inject({bundleType:0,version:"19.3.0-canary-e84e1492-20261031",rendererPackageName:"react-dom",currentDispatcherRef:K})';
  const r2 = detectStack({ js: scanScript(canary).join('\n') });
  assert.equal(find(r2, 'react').version, '19.3.0-canary-e84e1492-20261031');
  assert.equal(find(r2, 'react').versionKind, 'exact');
});

test('scanStylesheet picks up banners and Tailwind probes', () => {
  const snippets = scanStylesheet('/*! tailwindcss v3.3.5 | MIT License */ .a{} .dark .dark\\:bg-black{color:#000} .prose{}');
  const r = detectStack({ css: snippets.join('\n'), classes: [BASE] });
  assert.equal(find(r, 'tailwind').version, '3.3.5');
  assert.equal(find(r, 'tailwind').extras.config.darkMode, undefined);
});

// ------------------------------------------------------------------ probes

test('planProbes lists same-origin requests that could settle a version', () => {
  const signals = signalsFromHtml('<meta name="generator" content="WordPress"><script src="/wp-content/x.js"></script>', { url: 'https://blog.example/post' });
  const result = detectStack(signals);
  assert.equal(find(result, 'wordpress').version, null);
  const plan = planProbes(result, signals);
  assert.equal(plan.length, 1);
  assert.equal(plan[0].url, 'https://blog.example/feed/');
});

test('planProbes skips what is already known and never leaves the origin', () => {
  const known = signalsFromHtml('<meta name="generator" content="WordPress 6.5.2">', { url: 'https://blog.example/' });
  assert.deepEqual(planProbes(detectStack(known), known), []);
  const cdn = signalsFromHtml('', { url: 'https://acme.example/', scripts: ['https://cdn.other.example/_next/static/chunks/main-app-4f3a2b1c.js', '/_next/static/chunks/webpack-aaaa1111.js'], html: '<script id="__NEXT_DATA__"></script>' });
  const plan = planProbes(detectStack(cdn), cdn);
  assert.ok(plan.every((p) => p.url.startsWith('https://acme.example/')));
});

test('applyProbe folds a response into the result as exact evidence', () => {
  const signals = signalsFromHtml('<meta name="generator" content="WordPress">', { url: 'https://blog.example/' });
  const result = detectStack(signals);
  const [probe] = planProbes(result, signals);
  const next = applyProbe(result, probe, '<rss><channel><generator>https://wordpress.org/?v=6.4.3</generator></channel></rss>');
  const d = find(next, 'wordpress');
  assert.equal(d.version, '6.4.3');
  assert.equal(d.versionKind, 'exact');
  assert.equal(d.evidence.at(-1).type, 'probe');
  assert.equal(applyProbe(result, probe, 'nothing here'), result);
});

test('fixtures directory only holds files the tests know about', () => {
  assert.deepEqual(readdirSync(join(FIX, 'pages')).sort(), [
    'next-tailwind-shadcn.html', 'nuxt-vuetify.html', 'react-mui-emotion.html', 'shopify-dawn.html', 'sveltekit-daisyui.html',
    'webflow-gsap.html', 'wordpress-bootstrap.html',
  ]);
});
