import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import {
  CVD_TYPES, CVD_MATRICES, simulateRgb, simulateHex, simulatePng, simulateAll, downscalePng,
  deltaE, hexToRgb, confusablePairs, colorOnlyFindings, contrastRgb,
} from '../src/robustness/cvd.js';

const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;

describe('colour-vision matrices', () => {
  it('has the four types, each a 3x3', () => {
    assert.deepEqual([...CVD_TYPES], ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia']);
    for (const t of CVD_TYPES) {
      assert.equal(CVD_MATRICES[t].length, 3);
      for (const row of CVD_MATRICES[t]) assert.equal(row.length, 3);
    }
  });

  it('keeps every row summing to 1, so greys stay grey', () => {
    for (const t of CVD_TYPES) {
      for (const row of CVD_MATRICES[t]) {
        const sum = row[0] + row[1] + row[2];
        assert.ok(near(sum, 1, 0.002), `${t} row sums to ${sum}`);
      }
    }
  });

  it('leaves white, black and neutral greys alone', () => {
    for (const t of CVD_TYPES) {
      assert.deepEqual(simulateRgb([255, 255, 255], t), [255, 255, 255], `${t} white`);
      assert.deepEqual(simulateRgb([0, 0, 0], t), [0, 0, 0], `${t} black`);
      const [r, g, b] = simulateRgb([128, 128, 128], t);
      assert.ok(near(r, 128) && near(g, 128) && near(b, 128), `${t} grey became ${r},${g},${b}`);
    }
  });

  it('pins the primaries to the published matrices', () => {
    const table = {
      protanopia: ['#6d5f00', '#ffe500', '#0059ff'],
      deuteranopia: ['#a39000', '#efd63a', '#003dfb'],
      tritanopia: ['#ff000f', '#00f7d9', '#006b96'],
      achromatopsia: ['#7f7f7f', '#dcdcdc', '#4c4c4c'],
    };
    for (const [type, [r, g, b]] of Object.entries(table)) {
      assert.equal(simulateHex('#ff0000', type), r, `${type} red`);
      assert.equal(simulateHex('#00ff00', type), g, `${type} green`);
      assert.equal(simulateHex('#0000ff', type), b, `${type} blue`);
    }
  });

  it('turns every colour into a grey for achromatopsia', () => {
    for (const hex of ['#ff8800', '#12ab34', '#5b3df5', '#c0392b']) {
      const [r, g, b] = hexToRgb(simulateHex(hex, 'achromatopsia'));
      assert.ok(r === g && g === b, `${hex} -> ${r},${g},${b}`);
    }
  });

  it('shifts red toward olive for protanopia and green toward yellow for deuteranopia', () => {
    const [r, g, b] = hexToRgb(simulateHex('#ff0000', 'protanopia'));
    assert.ok(r < 150 && g > 60 && b < 20, `${r},${g},${b}`);
    const [r2, g2, b2] = hexToRgb(simulateHex('#00ff00', 'deuteranopia'));
    assert.ok(r2 > 200 && g2 > 200 && b2 < 100, `${r2},${g2},${b2}`);
  });

  it('refuses an unknown type and a bad hex', () => {
    assert.throws(() => simulateRgb([1, 2, 3], 'nope'), /unknown colour-vision type/);
    assert.equal(simulateHex('not a colour', 'protanopia'), null);
  });
});

function makePng(w, h, fill) {
  const png = new PNG({ width: w, height: h });
  for (let i = 0; i < w * h; i++) {
    const [r, g, b, a] = fill(i % w, Math.floor(i / w));
    png.data[i * 4] = r; png.data[i * 4 + 1] = g; png.data[i * 4 + 2] = b; png.data[i * 4 + 3] = a;
  }
  return PNG.sync.write(png);
}

describe('simulating a screenshot', () => {
  it('transforms pixels, keeps alpha and size', () => {
    const src = makePng(4, 2, (x) => (x < 2 ? [255, 0, 0, 255] : [0, 255, 0, 200]));
    const out = PNG.sync.read(simulatePng(src, 'deuteranopia'));
    assert.equal(out.width, 4);
    assert.equal(out.height, 2);
    assert.deepEqual([...out.data.slice(0, 4)], [...hexToRgb(simulateHex('#ff0000', 'deuteranopia')), 255]);
    assert.deepEqual([...out.data.slice(8, 12)], [...hexToRgb(simulateHex('#00ff00', 'deuteranopia')), 200]);
  });

  it('downsamples to the requested width', () => {
    const src = makePng(40, 20, () => [10, 200, 30, 255]);
    const out = PNG.sync.read(simulatePng(src, 'protanopia', { maxWidth: 10 }));
    assert.equal(out.width, 10);
    assert.equal(out.height, 5);
    assert.equal(downscalePng(PNG.sync.read(src), 0).width, 40);
  });

  it('returns all four simulations', () => {
    const src = makePng(2, 2, () => [200, 80, 40, 255]);
    const all = simulateAll(src);
    assert.deepEqual(Object.keys(all), [...CVD_TYPES]);
    for (const buf of Object.values(all)) assert.equal(PNG.sync.read(buf).width, 2);
  });
});

describe('telling colours apart', () => {
  it('measures colour difference', () => {
    assert.equal(deltaE([10, 20, 30], [10, 20, 30]), 0);
    assert.ok(deltaE([255, 255, 255], [0, 0, 0]) > 99);
  });

  it('finds red and green that merge under deuteranopia', () => {
    const pairs = confusablePairs(['#d94f3d', '#5a9a3a', '#1565c0'], 'deuteranopia');
    assert.equal(pairs.length, 1);
    assert.deepEqual([pairs[0].a, pairs[0].b].sort(), ['#5a9a3a', '#d94f3d']);
    assert.ok(pairs[0].normal >= 25 && pairs[0].simulated < 12);
    assert.deepEqual(confusablePairs(['#d94f3d', '#1565c0'], 'deuteranopia'), []);
  });

  it('flags a link set apart from its text by colour alone', () => {
    const f = colorOnlyFindings({ links: [
      { selector: 'p a', text: 'terms', color: '#5555aa', surround: '#444444', cue: false },
      { selector: 'p a.u', text: 'privacy', color: '#5555aa', surround: '#444444', cue: true },
      { selector: 'p a.light', text: 'blog', color: '#0000ee', surround: '#ffffff', cue: false },
    ] });
    assert.equal(f.length, 1);
    assert.equal(f[0].kind, 'link');
    assert.equal(f[0].selector, 'p a');
    assert.ok(f[0].ratio < 3);
    assert.ok(f[0].lostFor.includes('achromatopsia'));
  });

  it('flags status colours that merge, unless an icon or word carries the meaning', () => {
    const signals = [
      { selector: '.ok', label: 'Approved', color: '#5a9a3a', cue: false },
      { selector: '.no', label: 'Declined', color: '#d94f3d', cue: false },
    ];
    const f = colorOnlyFindings({ signals });
    assert.equal(f.length, 1);
    assert.equal(f[0].kind, 'state-pair');
    assert.ok(f[0].lostFor.includes('deuteranopia'));
    assert.deepEqual(colorOnlyFindings({ signals: signals.map((s) => ({ ...s, cue: true })) }), []);
    assert.deepEqual(colorOnlyFindings({ signals: [signals[0], { ...signals[1], color: '#1565c0' }] }), []);
  });

  it('computes WCAG contrast between rgb triples', () => {
    assert.ok(near(contrastRgb([0, 0, 0], [255, 255, 255]), 21, 0.01));
  });
});
