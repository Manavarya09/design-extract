import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeResponsive, parseWidthConditions } from '../src/extractors/responsive-tokens.js';

describe('responsive tokens', () => {
  it('parses legacy, em and range syntax', () => {
    assert.deepEqual(parseWidthConditions('(min-width: 48em)'), [{ px: 768, kind: 'min' }]);
    assert.deepEqual(parseWidthConditions('screen and (max-width: 640px)'), [{ px: 640, kind: 'max' }]);
    assert.deepEqual(parseWidthConditions('(width >= 1024px)'), [{ px: 1024, kind: 'min' }]);
    assert.deepEqual(parseWidthConditions('(640px <= width < 1024px)'), [{ px: 640, kind: 'min' }, { px: 1024, kind: 'max' }]);
  });

  it('infers a mobile-first Tailwind ladder with usage counts', () => {
    const qs = [];
    for (const px of [640, 768, 1024, 1280]) for (let i = 0; i < 3; i++) qs.push(`(min-width: ${px}px)`);
    qs.push('(prefers-color-scheme: dark)', '(prefers-reduced-motion: reduce)', '(hover: hover)');
    const r = analyzeResponsive(qs);
    assert.equal(r.strategy, 'mobile-first');
    assert.equal(r.scale.name, 'tailwind');
    assert.equal(r.breakpoints.length, 4);
    assert.equal(r.breakpoints[0].count, 3);
    assert.equal(r.features.colorScheme, 1);
    assert.equal(r.features.reducedMotion, 1);
    assert.equal(r.desktopMin, 1280);
  });

  it('flags desktop-first and normalises the Bootstrap .98 idiom', () => {
    const r = analyzeResponsive(['(max-width: 767.98px)', '(max-width: 991.98px)', '(max-width: 575.98px)']);
    assert.equal(r.strategy, 'desktop-first');
    assert.deepEqual(r.breakpoints.map((b) => b.px), [576, 768, 992]);
  });

  it('folds the max-width: N-1 twin into the min-width breakpoint', () => {
    const r = analyzeResponsive(['(min-width: 640px)', '(max-width: 639px)', '(min-width: 640px)']);
    assert.deepEqual(r.breakpoints, [{ px: 640, count: 3, kind: 'min' }]);
  });

  it('is empty-safe', () => {
    const r = analyzeResponsive([]);
    assert.equal(r.strategy, 'none');
    assert.deepEqual(r.breakpoints, []);
  });
});
