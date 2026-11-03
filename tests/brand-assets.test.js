import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractBrandAssets } from '../src/extractors/brand-assets.js';

describe('extractBrandAssets', () => {
  it('picks the largest icon per kind and resolves manifest icons', () => {
    const r = extractBrandAssets({
      favicons: [
        { rel: 'icon', href: 'https://x.com/16.png', sizes: '16x16' },
        { rel: 'icon', href: 'https://x.com/icon.svg', sizes: 'any', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: 'https://x.com/a180.png', sizes: '180x180' },
        { rel: 'mask-icon', href: 'https://x.com/m.svg', color: '#5bbad5' },
      ],
      manifest: 'https://x.com/site.webmanifest',
      manifestJson: { name: 'X', theme_color: '#533afd', background_color: '#ffffff', icons: [{ src: '/i512.png', sizes: '512x512' }] },
      metas: { 'theme-color': '#533afd', 'og:image': '/og.png' },
    });
    assert.equal(r.appleTouchIcon.size, 180);
    assert.equal(r.svgFavicon.href, 'https://x.com/icon.svg');
    assert.equal(r.manifestIcon.href, 'https://x.com/i512.png');
    assert.equal(r.manifest.themeColor, '#533afd');
    assert.equal(r.ogImage, 'https://x.com/og.png');
  });

  it('orders colour hints by strength and drops neutral ones from colorHints', () => {
    const r = extractBrandAssets({
      favicons: [{ rel: 'mask-icon', href: '/m.svg', color: '#ff385c' }],
      metas: { 'theme-color': '#ffffff', 'msapplication-tilecolor': 'rgb(0, 97, 254)' },
    });
    assert.deepEqual(r.colorHints.map((h) => h.source), ['mask-icon', 'msapplication-TileColor']);
    assert.ok(r.allColorHints.some((h) => h.hex === '#ffffff' && h.neutral));
  });

  it('is empty-safe', () => {
    const r = extractBrandAssets({});
    assert.equal(r.found, false);
    assert.deepEqual(r.colorHints, []);
  });

  it('treats chrome-surface colours as neutral and keeps chromatic logo fills as hints', () => {
    const r = extractBrandAssets({
      metas: { 'theme-color': '#1c1c1c' },
      logoColors: [{ color: 'rgb(0, 0, 0)', weight: 3 }, { color: 'rgb(62, 207, 142)', weight: 2 }],
    });
    assert.deepEqual(r.colorHints.map((h) => [h.source, h.hex]), [['logo-svg', '#3ecf8e']]);
  });
});
