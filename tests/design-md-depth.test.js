import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatDesignMd } from '../src/formatters/design-md.js';

describe('DESIGN.md extraction-depth sections', () => {
  const design = {
    meta: { url: 'https://x.com', title: 'X' },
    colors: { primary: { hex: '#533afd', evidence: { declaredBy: ['--brand'], interactiveBackgrounds: 4, uses: 20, runnerUp: '#ff6118' } }, all: [], neutrals: [], text: [], backgrounds: [] },
    semanticVars: { roles: { primary: { variable: '--brand', hex: '#533afd', dark: '#7a66ff' } } },
    brandAssets: { found: true, svgFavicon: { href: 'https://x.com/i.svg' }, manifest: { themeColor: '#533afd' } },
    responsiveTokens: { strategy: 'mobile-first', scale: { name: 'tailwind' }, breakpoints: [{ px: 640 }], ladder: [{ name: 'sm', px: 640, count: 9 }], features: { colorScheme: 2 } },
    borderSystem: { style: 'boxed', hairline: 1, strokeColors: ['#ddd'], focusRing: { source: 'outline', width: '2px', style: 'solid', offset: '2px', color: '#533afd' } },
    buttonVariants: { variants: [{ role: 'primary', background: '#533afd', color: '#ffffff', radius: 8, height: 40, hover: { patterns: ['darken'] } }], sizes: [{ name: 'md', height: 40 }], shape: 'rounded' },
    controlStates: { hoverPatterns: [{ pattern: 'darken', count: 2 }] },
  };

  it('explains the primary, lists roles, breakpoints, borders and button variants', () => {
    const md = formatDesignMd(design);
    assert.match(md, /Why #533afd is primary:\*\* declared by `--brand`; fills 4 interactive elements/);
    assert.match(md, /\| primary \| `--brand` \| #533afd \| #7a66ff \|/);
    assert.match(md, /Breakpoints\*\* \(mobile-first, matches the tailwind scale\): sm 640px/);
    assert.match(md, /Focus ring:\*\* outline 2px solid, offset 2px, #533afd/);
    assert.match(md, /\| primary \| #533afd \| #ffffff \| 8px \| 40px \| darken \|/);
    assert.match(md, /Hover behaviour across probed controls: darken \(2\)/);
  });

  it('adds nothing when the data is absent', () => {
    const md = formatDesignMd({ meta: { url: 'https://x.com' }, colors: { all: [], neutrals: [], text: [], backgrounds: [] } });
    assert.doesNotMatch(md, /Why .* is primary|Button variants|Focus ring/);
  });
});
