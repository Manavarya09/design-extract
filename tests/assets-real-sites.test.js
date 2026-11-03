// Asset pack behaviour on shapes captured from real sites (2026-11-03): the
// markup is cut down to what decides each case.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dedupeIcons, normalizeIcon, summarizeIconStyle } from '../src/assets/icon-set.js';
import { createBudget, createFetcher } from '../src/assets/collect.js';
import { scanDom } from '../src/assets/page-scan.js';

const S = (inner, vb = '0 0 16 16') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${inner}</svg>`;

test('icons: payment-method badges, customer wordmarks and gradients are graphics, not icons (stripe.com, vercel.com)', () => {
  const raw = [
    // An interface chevron in currentColor.
    { svg: S('<path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/>'), classes: 'hds-icon navigation__chevron-down-icon', rect: { w: 16, h: 16 } },
    // Visa: a blue card with a white mark.
    { svg: S('<rect width="21" height="15" rx="2" fill="#1434cb"/><path d="M4 5h6v5H4z" fill="#ffffff"/>', '0 0 21 15'), classes: 'connect-platform-graphic__payment-method', rect: { w: 21, h: 15 } },
    // Google "G": four colours.
    { svg: S('<path d="M0 0h6v6H0z" fill="#34a853"/><path d="M6 0h6v6H6z" fill="#ea4335"/><path d="M0 6h6v6H0z" fill="#4285f4"/><path d="M6 6h6v6H6z" fill="#fbbc04"/>', '0 0 12 12'), rect: { w: 12, h: 12 } },
    // A customer wordmark: one colour, about 4:1.
    { svg: S('<path d="M0 0h230v60H0z" fill="#000"/>', '0 0 231 62'), aria: 'OpenAI', rect: { w: 78, h: 21 } },
    // A gradient dot.
    { svg: S('<defs><linearGradient id="g"><stop offset="0" stop-color="#f0f"/><stop offset="1" stop-color="#fa0"/></linearGradient></defs><circle cx="8" cy="8" r="8" fill="url(#g)"/>'), rect: { w: 16, h: 16 } },
    // A one-colour lock inside a product mock-up is still an icon.
    { svg: S('<path d="M4 7h8v7H4zM6 7V5a2 2 0 0 1 4 0v2" fill="#64748d"/>'), classes: 'billing-plan-graphic__icon', rect: { w: 16, h: 16 } },
  ];
  const out = dedupeIcons(raw);
  assert.equal(out.icons.length, 2, out.icons.map((i) => i.hint).join());
  assert.deepEqual(out.graphics.map((g) => g.reason), ['coloured badge', 'several colours', 'wordmark or banner shape', 'gradient']);
  // The one-colour lock now takes the text colour, and remembers the page's.
  const lock = out.icons.find((i) => i.color);
  assert.equal(lock.color, '#64748d');
  assert.match(lock.svg, /currentColor/);
  assert.doesNotMatch(lock.svg, /#64748d/);
});

test('icons: the site logo drawn again inline is left to logos/, and an empty svg is not an icon', () => {
  const mark = S('<path d="M8 1l7 13H1z" fill="currentColor"/>');
  const key = normalizeIcon({ svg: mark }).key;
  const out = dedupeIcons([{ svg: mark }, { svg: S('<path d="M0 0" fill="#000"/>') }], { exclude: new Set([key]) });
  assert.equal(out.icons.length, 0);
  assert.equal(out.excluded, 1);
});

test('icons are named from their link target, BEM class and control label (github.com footer, stripe.com nav)', () => {
  const ic = (o) => ({ svg: S(`<path d="M${o.n} 2h4v4h-4z" fill="currentColor"/>`), rect: { w: 16, h: 16 }, ...o });
  const out = dedupeIcons([
    ic({ n: 1, href: 'www.tiktok.com/@github' }),
    ic({ n: 2, href: 'x.com/github' }),
    ic({ n: 3, classes: 'hds-icon navigation__chevron-down-icon hds-button' }),
    ic({ n: 4, label: 'Search' }),
    ic({ n: 5, classes: 'icon wrapper button' }),
  ]);
  assert.deepEqual(out.icons.map((i) => i.hint), ['tiktok', 'x', 'chevron-down', 'Search', '']);
});

test('icon style: a filled set does not report stroke caps (linear.app)', () => {
  const fill = { mode: 'fill', corner: 'rounded', grid: 16, linecap: 'butt', linejoin: 'miter', strokeWidth24: null };
  const s = summarizeIconStyle([...Array(9)].map(() => ({ style: fill })));
  assert.equal(s.guidance, 'Solid (filled) icons, rounded corners, 16px grid.');
});

test('a fetch Chromium aborts under interception is tried once more under a distinct URL (stripe.com/favicon.ico)', async () => {
  const asked = [];
  const page = {
    evaluate: async (_fn, { url }) => {
      asked.push(url);
      return url.includes('dl-asset=1')
        ? { ok: true, status: 200, type: 'image/x-icon', b64: Buffer.from('ico').toString('base64') }
        : { ok: false, reason: 'fetch_failed', cors: true };
    },
  };
  const budget = createBudget({ fetches: 10, totalBytes: 1000, svgFetches: 5, navFallbacks: 0, fetchMs: 100, fetchBytes: 50 });
  const r = await createFetcher(page, {}, budget, budget.limits)('https://stripe.com/favicon.ico');
  assert.equal(r.buffer.toString(), 'ico');
  assert.deepEqual(asked, ['https://stripe.com/favicon.ico', 'https://stripe.com/favicon.ico?dl-asset=1']);
});

test('page scan: icon links survive pages with a hundred preload links ahead of them (github.com)', () => {
  const links = [...Array(120)].map((_, i) => ({ rel: 'preload', href: `https://x.test/${i}.js` }))
    .concat([{ rel: 'icon', href: 'https://github.githubassets.com/favicons/favicon.svg', type: 'image/svg+xml' }]);
  const el = (l) => ({ getAttribute: (k) => ({ rel: l.rel, href: l.href, type: l.type || '' }[k] ?? null) });
  const globals = {
    document: {
      querySelectorAll: (sel) => (sel === 'link[rel]' ? links.map(el) : []),
      baseURI: 'https://github.com/', title: 'GitHub', documentElement: { lang: 'en' }, body: {}, querySelector: () => null,
    },
    location: { href: 'https://github.com/', hostname: 'github.com', origin: 'https://github.com' },
    window: { scrollX: 0, scrollY: 0 },
    getComputedStyle: () => ({ backgroundColor: 'rgb(255, 255, 255)', color: 'rgb(0, 0, 0)' }),
  };
  const saved = {};
  for (const [k, v] of Object.entries(globals)) { saved[k] = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); }
  try {
    const out = scanDom({});
    assert.deepEqual(out.links.map((l) => l.href), ['https://github.githubassets.com/favicons/favicon.svg']);
  } finally {
    for (const [k, d] of Object.entries(saved)) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }
  }
});
