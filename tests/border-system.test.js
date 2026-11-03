import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractBorderSystem } from '../src/extractors/border-system.js';

const side = (w, c, st = 'solid') => [`${w}px`, st, c];
const box = (w, c) => ({ t: side(w, c), r: side(w, c), b: side(w, c), l: side(w, c) });
const none = ['0px', 'none', 'rgb(0, 0, 0)'];

describe('extractBorderSystem', () => {
  it('separates boxed borders, dividers and per-kind radii', () => {
    const els = [
      { tag: 'input', classList: '', borderRadius: '6px', borderSides: box(1, 'rgb(200, 200, 200)') },
      { tag: 'input', classList: '', borderRadius: '6px', borderSides: box(1, 'rgb(200, 200, 200)') },
      { tag: 'div', classList: 'card', borderRadius: '12px', borderSides: box(1, 'rgb(230, 230, 230)') },
      { tag: 'li', classList: '', borderRadius: '0px', borderSides: { t: none, r: none, l: none, b: side(1, 'rgb(230, 230, 230)') } },
      { tag: 'a', classList: '', outline: ['solid', '2px', 'rgb(0, 102, 255)', '2px'], borderRadius: '0px' },
    ];
    const r = extractBorderSystem(els);
    assert.equal(r.hairline, 1);
    assert.equal(r.boxed[0].color, '#c8c8c8');
    assert.equal(r.boxed[0].count, 2);
    assert.equal(r.dividers[0].edge, 'bottom');
    assert.deepEqual(r.radiusByKind.input, [{ value: 6, count: 2 }]);
    assert.equal(r.radiusByKind.card[0].value, 12);
    assert.equal(r.staticOutlines[0].color, '#0066ff');
    assert.equal(r.style, 'boxed');
    assert.deepEqual(r.defaultControlBorder, { width: 1, style: 'solid', color: '#c8c8c8' });
  });

  it('reports a borderless system and carries the focus ring', () => {
    const r = extractBorderSystem([{ tag: 'div', classList: '', borderRadius: '0px' }], { states: { focusRing: { source: 'outline', color: '#fff' } } });
    assert.equal(r.style, 'borderless');
    assert.equal(r.focusRing.source, 'outline');
  });
});
