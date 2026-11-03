import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeComponentConsistency } from '../src/component-consistency.js';
import { mapPool } from '../src/site.js';

const page = (url, radius, bg = 'rgb(0, 102, 255)') => ({ url, design: { components: { buttons: { baseStyle: { borderRadius: radius, backgroundColor: bg } } } } });

describe('computeComponentConsistency', () => {
  it('scores agreement per property and names the outlier page', () => {
    const r = computeComponentConsistency([page('/a', '8px'), page('/b', '8px'), page('/c', '8px'), page('/d', '999px')]);
    assert.equal(r.families.buttons.properties.borderRadius.consensus, '8px');
    assert.equal(r.families.buttons.properties.borderRadius.agreement, 0.75);
    assert.equal(r.families.buttons.properties.backgroundColor.agreement, 1);
    assert.deepEqual(r.outliers, [{ url: '/d', properties: 1 }]);
    assert.equal(r.score, 88);
  });

  it('needs two pages with the component', () => {
    assert.equal(computeComponentConsistency([page('/a', '8px')]).score, null);
    assert.deepEqual(computeComponentConsistency([]).families, {});
  });
});

describe('mapPool', () => {
  it('keeps order and respects the concurrency limit', async () => {
    let live = 0, peak = 0;
    const out = await mapPool([1, 2, 3, 4, 5, 6], 2, async (n) => {
      live++; peak = Math.max(peak, live);
      await new Promise((r) => setTimeout(r, 5));
      live--;
      return n * 2;
    });
    assert.deepEqual(out, [2, 4, 6, 8, 10, 12]);
    assert.equal(peak, 2);
  });
});
