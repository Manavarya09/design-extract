import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractColors } from '../src/extractors/colors.js';

function el(o) {
  return { tag: 'div', classList: '', role: '', area: 1000, hasText: true, width: 100, height: 40,
    color: 'rgb(20, 20, 20)', backgroundColor: 'rgba(0, 0, 0, 0)', borderColor: 'rgba(0, 0, 0, 0)',
    backgroundImage: 'none', ...o };
}

describe('colour evidence and brand hints', () => {
  const styles = [
    ...Array.from({ length: 6 }, () => el({ tag: 'button', backgroundColor: 'rgb(0, 102, 255)' })),
    el({ backgroundColor: 'rgb(255, 120, 0)', area: 400 }),
  ];

  it('records evidence and token confidence on the primary', () => {
    const c = extractColors(styles);
    assert.equal(c.primary.hex, '#0066ff');
    assert.ok(c.primary.evidence.interactiveBackgrounds >= 6);
    assert.ok(['high', 'medium', 'low'].includes(c.all[0].tokenConfidence.level));
  });

  it('lets a published theme colour name the brand when usage is ambiguous', () => {
    const tie = [
      el({ tag: 'a', classList: 'btn', backgroundColor: 'rgb(0, 102, 255)' }),
      el({ tag: 'a', classList: 'btn', backgroundColor: 'rgb(255, 120, 0)' }),
    ];
    const hinted = extractColors(tie, { brandHints: [{ source: 'manifest.theme_color', hex: '#ff7800', weight: 0.9 }] });
    assert.equal(hinted.primary.hex, '#ff7800');
    assert.deepEqual(hinted.primary.evidence.declaredBy, ['manifest.theme_color']);
  });
});
