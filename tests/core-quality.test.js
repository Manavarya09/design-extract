// Regression tests for extraction junk found on real sites (2026-11-03 core
// quality pass). Each input is a computed-style string captured from the site
// named in the test.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractShadows } from '../src/extractors/shadows.js';
import { extractMotion } from '../src/extractors/motion.js';
import { extractColors } from '../src/extractors/colors.js';
import { extractComponents } from '../src/extractors/components.js';
import { toSnapshot, diffSnapshots, CALIBRATION } from '../src/snapshot/index.js';

const el = (over) => ({
  tag: 'div', color: 'rgb(0, 0, 0)', backgroundColor: 'rgba(0, 0, 0, 0)', borderColor: 'rgb(0, 0, 0)',
  boxShadow: 'none', textShadow: 'none', transition: 'all 0s ease 0s', animation: 'none', ...over,
});

describe('shadows: Tailwind placeholder ring layers', () => {
  // vercel.com, captured
  const VERCEL_FOCUS = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgb(255, 255, 255) 0px 0px 0px 2px, rgb(0, 114, 245) 0px 0px 0px 4px';
  const VERCEL_NONE = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px';
  // tailwindcss.com, captured (oklab colour, inset ring)
  const TW_RING = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px, oklab(0.129999 -0.00404751 -0.027702 / 0.08) 0px 0px 0px 1px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px';

  it('drops transparent zero layers and keeps the real ones', () => {
    const s = extractShadows([el({ boxShadow: VERCEL_FOCUS }), el({ boxShadow: TW_RING })]);
    const raws = s.values.map(v => v.raw).sort();
    assert.deepEqual(raws, [
      'oklab(0.129999 -0.00404751 -0.027702 / 0.08) 0px 0px 0px 1px inset',
      'rgb(255, 255, 255) 0px 0px 0px 2px, rgb(0, 114, 245) 0px 0px 0px 4px',
    ]);
    for (const v of s.values) assert.ok(v.layers.every(l => l.spread > 0));
  });

  it('a value made only of placeholder layers is not a shadow', () => {
    const s = extractShadows([el({ boxShadow: VERCEL_NONE })]);
    assert.equal(s.values.length, 0);
  });

  it('counts usage after cleaning, so variants of one shadow merge', () => {
    const a = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 1px 3px 0px';
    const b = 'rgba(0, 0, 0, 0.1) 0px 1px 3px 0px';
    const s = extractShadows([el({ boxShadow: a }), el({ boxShadow: b })]);
    assert.equal(s.values.length, 1);
    assert.equal(s.values[0].count, 2);
  });
});

describe('motion: fractional-second durations', () => {
  // airbnb.com, captured: a spring rendered as linear() with a 0.451754s duration
  const AIRBNB = 'transform 0.451754s linear(0 0%, 0.185572 10%, 0.465306 20%, 1 100%) 0s, opacity 0.175s cubic-bezier(0, 0, 1, 1) 0s';
  it('reads 0.451754s as 451.754 ms, not 451754 s', () => {
    const m = extractMotion([el({ transition: AIRBNB })], []);
    const ms = m.durations.map(d => d.ms);
    assert.ok(ms.every(n => n < 1000), `durations: ${ms}`);
    assert.ok(ms.some(n => Math.abs(n - 451.754) < 0.01));
    assert.ok(ms.includes(175));
  });
});

describe('colours: Tailwind v4 lab() palette', () => {
  // tailwindcss.com, captured: Chrome serialises the oklch palette as lab().
  const GRAY_950 = 'lab(1.90334 0.278696 -5.48866)';
  const SKY_800 = 'lab(35.164 -9.57692 -34.4068)';
  it('keeps lab() colours instead of losing the whole palette', () => {
    const styles = [];
    for (let i = 0; i < 30; i++) styles.push(el({ color: GRAY_950, backgroundColor: 'rgb(255, 255, 255)', area: 1000 }));
    for (let i = 0; i < 6; i++) styles.push(el({ tag: 'a', color: SKY_800 }));
    const c = extractColors(styles, {});
    const hexes = c.all.map(x => x.hex);
    assert.ok(hexes.includes('#030712'), hexes.join(' '));
    assert.ok(hexes.includes('#00598a'), hexes.join(' '));
  });
});

describe('colours: translucent fills cover their area by alpha', () => {
  // tailwindcss.com: bg-gray-950/5 tints most of a white page. Counting the
  // tint as opaque made the page's background read as black.
  it('a 5% black tint over a large area does not outweigh the white page', () => {
    const styles = [
      el({ tag: 'body', backgroundColor: 'rgb(255, 255, 255)', area: 1000000 }),
      el({ backgroundColor: 'oklab(0 0 0 / 0.05)', area: 1200000 }),
    ];
    const c = extractColors(styles, {});
    assert.equal(c.dominance[0].hex, '#ffffff');
  });
});

describe('snapshot roles: body font', () => {
  // arc.net, captured typography.families
  const ARC = [
    { name: 'ABC Oracle', count: 107, usage: 'all' },
    { name: 'Exposure VAR', count: 4, usage: 'headings' },
    { name: 'Georgia', count: 1, usage: 'all' },
    { name: 'Avenir Next', count: 1, usage: 'body' },
    { name: 'ABC Favorit Mono', count: 7, usage: 'mono' },
  ];
  it('is the most-used family that sets body copy, not a one-off body-only face', () => {
    const s = toSnapshot({ typography: { families: ARC } }, { url: 'https://arc.net' });
    assert.equal(s.roles.fontBody, 'abc oracle');
  });
  it('snapshots carry the engine calibration', () => {
    assert.equal(toSnapshot({}, {}).calibration, CALIBRATION);
  });
});

describe('snapshot shadows: placeholders and single-use shadows', () => {
  // theverge.com, captured twice minutes apart (as the extractor saw them)
  const sh = (raw, count, layers) => ({ raw, count, layers });
  const L = (x, y, blur, spread, color, inset) => ({ offsetX: x, offsetY: y, blur, spread, color, inset });
  const A = [
    sh('a', 107, [L(0, -1, 0, 0, 'rgba(0, 0, 0, 0)', true)]),
    sh('b', 3, [L(0, 0, 0, 0, 'rgba(0, 0, 0, 0)', true)]),
    sh('c', 50, [L(0, -1, 0, 0, 'rgb(82, 0, 255)', true)]),
    sh('d', 1, [L(0, 2, 10, -3, 'rgb(153, 153, 153)')]),
  ];
  const B = [sh('c', 48, [L(0, -1, 0, 0, 'rgb(82, 0, 255)', true)])];
  it('drops transparent and zero-geometry layers from the snapshot', () => {
    const s = toSnapshot({ shadows: { values: A } }, {});
    assert.equal(s.shadows.length, 2);
    assert.ok(s.shadows.every(x => x.layers.every(l => l.a !== 0)));
  });
  it('a shadow on one element vanishing is held back; usage counts do not matter', () => {
    const d = diffSnapshots(toSnapshot({ shadows: { values: A } }, {}), toSnapshot({ shadows: { values: B } }, {}));
    assert.deepEqual(d.changes, []);
    assert.ok(d.suppressed.some(x => x.reason === 'incidental-shadow'));
  });
});

describe('components: parts are not components', () => {
  it('nav items and menu items do not count as navigations or dropdowns', () => {
    // apple.com class names, captured
    const styles = [
      el({ tag: 'nav', classList: 'globalnav' }),
      ...Array.from({ length: 12 }, () => el({ tag: 'li', classList: 'globalnav-item globalnav-menu' })),
      ...Array.from({ length: 12 }, () => el({ tag: 'a', classList: 'globalnav-link globalnav-submenu-trigger-link' })),
      el({ tag: 'div', classList: 'globalnav-flyout globalnav-submenu' }),
      el({ tag: 'ul', classList: 'ac-gf-menuitem' }),
    ];
    const c = extractComponents(styles);
    assert.equal(c.navigation.count, 1);
    // Only the 12 `globalnav-menu` tokens name a menu; links, `submenu` and `menuitem` do not.
    assert.equal(c.dropdowns.count, 12);
  });
  it('button radius comes from filled buttons, not square icon buttons', () => {
    // linear.app: many transparent icon buttons, rounded filled CTAs
    const styles = [
      ...Array.from({ length: 30 }, () => el({ tag: 'button', borderRadius: '0px' })),
      ...Array.from({ length: 5 }, () => el({ tag: 'button', backgroundColor: 'rgb(94, 106, 210)', borderRadius: '8px' })),
    ];
    assert.equal(extractComponents(styles).buttons.baseStyle.borderRadius, '8px');
  });
});

describe('diff: drift score weighs the primary colour', () => {
  // Local stripe.com copy, brand violet -> green: buttons cover 0.3% of the page.
  const snap = (primary) => ({
    roles: { primary, text: '#061b31', background: '#ffffff' },
    colors: [{ hex: '#ffffff', share: 0.745, count: 319 }, { hex: '#e5edf5', share: 0.132, count: 58 }, { hex: '#061b31', share: 0.109, count: 324 }, { hex: primary, share: 0.003, count: 1532 }],
  });
  it('a primary colour change alone scores past the alert threshold of 5', () => {
    const d = diffSnapshots(snap('#533afd'), snap('#0a7c5c'));
    assert.equal(d.severity, 'major');
    assert.ok(d.score >= 5, `score ${d.score}`);
  });
});

describe('diff: a heading size change reads as one role change', () => {
  // Local stripe.com copy before/after `h1{font-size:72px}` (captured scale, trimmed)
  const before = { typography: { body: { size: 16 }, scale: [
    { size: 56, tags: ['h2'] }, { size: 48, tags: ['span', 'p', 'h1', 'div'] }, { size: 32, tags: ['h2', 'p', 'h3'] }, { size: 16, tags: ['p', 'h4'] },
  ] } };
  const after = { typography: { body: { size: 16 }, scale: [
    { size: 72, tags: ['h1', 'em', 'span'] }, { size: 56, tags: ['h2'] }, { size: 48, tags: ['span', 'p', 'div', 'h4'] }, { size: 32, tags: ['h2', 'p', 'h3'] }, { size: 16, tags: ['p', 'h4'] },
  ] } };
  it('reports "H1 size 48px -> 72px" as minor, not "font size 72 added"', () => {
    const d = diffSnapshots(toSnapshot(before, {}), toSnapshot(after, {}));
    assert.deepEqual(d.changes.map(c => [c.key, c.severity, c.from, c.to]), [['type.size.h1', 'minor', 48, 72]]);
  });
});
