// Stack X-ray against signals captured from real sites (November 2026),
// trimmed to the parts the signatures read. Each expectation is checked
// against something public: page source, response headers, the bundles'
// own version strings, or the site's published engineering posts.
//
// Regenerate a fixture by reading the site with designlang and trimming
// design._raw.light.stackXray; keep only the evidence, never whole pages.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { detectStack } from '../src/stack-xray/index.js';
import { stackSnapshotFields } from '../src/stack-xray/snapshot.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'stack-xray', 'real');
const load = (slug) => JSON.parse(readFileSync(join(DIR, `${slug}.json`), 'utf8'));

// has: id -> version (null: no version claimed, undefined: any)
// not: ids that must not be reported
const TRUTH = {
  'stripe.com': { file: 'stripe', has: { next: '14.2.32', react: '18.3.1' }, not: ['tailwind', 'github-pages'] },
  // Linear runs vinext (Cloudflare's Next.js API on Vite); window.next.version is vinext's.
  'linear.app': { file: 'linear', has: { vinext: '1.3.0', react: '19.3.1', 'styled-components': '6.1.24', cloudflare: null }, not: ['next'] },
  // The first response is a redirect: hosting comes from the final page's headers.
  'vercel.com': { file: 'vercel', has: { next: '16.5.0-canary.38', react: '19.3.0-canary-e84e1492-20261031', tailwind: '4.0+', vercel: null, 'react-aria': null } },
  // Hand-written utility-ish names (ps-0, sm:inline-auto) are not Tailwind; the hash_local names are CSS Modules.
  'notion.so': { file: 'notion', has: { next: '16.4.2', react: '19.2.7', 'css-modules': null }, not: ['tailwind'] },
  // github.com sends `server: github.com` like a Pages site, and it is not one.
  'github.com': { file: 'github', has: { primer: null, react: '19.3.1', turbo: null }, not: ['github-pages'] },
  // react-is ships "@license React v16.13.1"; react-dom is 18.3.1. Atomic atm_* classes are not CSS Modules.
  'airbnb.com': { file: 'airbnb', has: { react: '18.3.1' }, not: ['css-modules'] },
  // shopify.com is React Router on Vite, not a Shopify storefront theme.
  'shopify.com': { file: 'shopify', has: { remix: '7.x', tailwind: '4.1.18', react: null }, not: ['shopify'] },
  'figma.com': { file: 'figma', has: { next: '15.5.24', react: '19.2.0-canary-0bdb9206-20250818', emotion: null, cloudfront: null } },
  'tailwindcss.com': { file: 'tailwind', has: { next: '16.2.6', tailwind: '4.0+', headlessui: null } },
  'wordpress.org/news': { file: 'wordpress', has: { wordpress: '7.2' }, not: ['next', 'react'] },
  // The first response is a geo redirect; the page's own bundle has jQuery's banner.
  'craigslist.org': { file: 'craigslist', has: { jquery: '3.7.1' }, not: ['react', 'next', 'tailwind'] },
};

for (const [site, t] of Object.entries(TRUTH)) {
  test(`real site: ${site}`, () => {
    const result = detectStack(load(t.file));
    const by = Object.fromEntries(result.detections.map((d) => [d.id, d]));
    for (const [id, version] of Object.entries(t.has)) {
      assert.ok(by[id], `${id} missing; got ${Object.keys(by).join(', ')}`);
      if (version !== undefined && version !== null) assert.equal(by[id].version, version, `${id} version`);
      // Snapshots keep detections from 0.6 up; everything above must survive.
      assert.ok(by[id].confidence >= 0.6, `${id} confidence ${by[id].confidence} would be dropped from the snapshot`);
    }
    for (const id of t.not || []) assert.ok(!by[id], `${id} is a false positive: ${JSON.stringify(by[id]?.evidence)}`);
    const kept = new Set(stackSnapshotFields(result).stack.map((s) => s.id));
    for (const id of Object.keys(t.has)) assert.ok(kept.has(id), `${id} kept in the snapshot`);
  });
}

test('an implied React behind Next.js is confident enough to keep', () => {
  const r = detectStack({ html: '<script>self.__next_f.push([1,""])</script>', scripts: ['/_next/static/chunks/main-app-0123abcd.js'] });
  const react = r.detections.find((d) => d.id === 'react');
  assert.ok(react.implied);
  assert.ok(react.confidence >= 0.6, `confidence ${react.confidence}`);
});

test('real fixtures are all covered by a truth entry', () => {
  const files = readdirSync(DIR).map((f) => f.replace(/\.json$/, '')).sort();
  assert.deepEqual(files, Object.values(TRUTH).map((t) => t.file).sort());
});
