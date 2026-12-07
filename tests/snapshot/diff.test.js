import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { diffSnapshots, changeKeys, summarizeDiff } from '../../src/snapshot/index.js';
import { base, with_, keys, find, suppressedKeys, clone } from './helpers.js';

const none = d => {
  assert.deepEqual(d.changes, []);
  assert.equal(d.severity, 'none');
  assert.equal(d.score, 0);
};

describe('identical input', () => {
  test('reports no changes, no suppressions and score 0', () => {
    const d = diffSnapshots(base(), base());
    none(d);
    assert.deepEqual(d.suppressed, []);
    assert.deepEqual(d.counts, { major: 0, minor: 0, patch: 0 });
  });

  test('ignores capture time, url and engine version', () => {
    const b = with_(s => { s.capturedAt = '2027-01-01T00:00:00.000Z'; s.engine = 'designlang@99'; s.url = 'https://x.test'; });
    none(diffSnapshots(base(), b));
  });

  test('is deterministic and independent of array order', () => {
    const shuffled = with_(s => {
      s.colors.reverse(); s.sizes.reverse(); s.spacing.scale.reverse(); s.radii.reverse();
      s.fonts.reverse(); s.motion.durations.reverse(); s.motion.easings.reverse(); s.shadows.reverse();
    });
    none(diffSnapshots(base(), shuffled));
    const changed = with_(s => { s.roles.primary = '#3a8afd'; s.radii.push(24); });
    const d1 = diffSnapshots(base(), changed);
    const d2 = diffSnapshots(base(), changed);
    assert.deepEqual(d1, d2);
  });

  test('does not mutate its inputs', () => {
    const a = base(), b = with_(s => { s.roles.primary = '#3a8afd'; });
    const before = JSON.stringify([a, b]);
    diffSnapshots(a, b);
    assert.equal(JSON.stringify([a, b]), before);
  });

  test('throws on missing snapshots', () => {
    assert.throws(() => diffSnapshots(null, base()), TypeError);
    assert.throws(() => diffSnapshots(base(), undefined), TypeError);
  });

  test('tolerates sparse snapshots', () => {
    const d = diffSnapshots({ v: 1 }, { v: 1 });
    none(d);
  });
});

describe('colour drift', () => {
  const paletteShift = (hex, to, extra = {}) => with_(s => {
    const c = s.colors.find(x => x.hex === hex);
    c.hex = to; Object.assign(c, extra);
  });

  test('role colour under dE 1.0 is not reported', () => {
    // #533afd -> #563cfd is dE 0.59
    none(diffSnapshots(base(), with_(s => { s.roles.primary = '#563cfd'; s.colors.find(c => c.hex === '#533afd').hex = '#563cfd'; })));
  });

  test('role colour over dE 1.0 is major, always reported', () => {
    // #533afd -> #5a40fd is dE 1.53
    const b = with_(s => { s.roles.primary = '#5a40fd'; s.colors.find(c => c.hex === '#533afd').hex = '#5a40fd'; });
    const d = diffSnapshots(base(), b);
    const c = find(d, 'colors.role.primary');
    assert.equal(c.severity, 'major');
    assert.equal(c.kind, 'changed');
    assert.equal(c.from, '#533afd');
    assert.equal(c.to, '#5a40fd');
    assert.ok(c.deltaE > 1.4 && c.deltaE < 1.7);
    assert.equal(d.severity, 'major');
    assert.deepEqual(keys(d), ['colors.role.primary']);   // not repeated as a palette change
  });

  test('every alerting role is major when it moves', () => {
    for (const [role, to] of [['primary', '#3a8afd'], ['secondary', '#00d66f'], ['text', '#333333'], ['background', '#f0f0f0']]) {
      const d = diffSnapshots(base(), with_(s => { s.roles[role] = to; }));
      assert.equal(find(d, `colors.role.${role}`)?.severity, 'major', role);
    }
  });

  test('gaining or losing a role colour is major', () => {
    // The role's colour leaves the page with it.
    const lost = diffSnapshots(base(), with_(s => {
      const hex = s.roles.secondary; s.roles.secondary = null;
      s.colors = s.colors.filter(c => c.hex !== hex);
      for (const r of Object.keys(s.roles)) if (s.roles[r] === hex) s.roles[r] = null;
    }));
    assert.equal(find(lost, 'colors.role.secondary').kind, 'removed');
    assert.equal(find(lost, 'colors.role.secondary').severity, 'major');
    // A colour new to the page takes the role.
    const gained = diffSnapshots(base(), with_(s => { s.roles.accent = '#00b3a4'; s.colors.push({ hex: '#00b3a4', share: 0.01, count: 20 }); }));
    assert.equal(find(gained, 'colors.role.accent').kind, 'added');
    assert.equal(find(gained, 'colors.role.accent').severity, 'major');
  });

  // booking.com, captured twice minutes apart: a shorter page variant made the
  // ranking hand secondary to the yellow and accent to the old secondary blue.
  // Both colours were painted in both captures.
  test('secondary/accent handed between colours already on the page is a minor reassignment', () => {
    const a = with_(s => {
      s.roles.secondary = '#003b95'; s.roles.accent = null;
      s.colors.push({ hex: '#003b95', share: 0.038, count: 40 }, { hex: '#ffb700', share: 0.005, count: 110 });
    });
    const b = with_(s => {
      s.roles.secondary = '#ffb700'; s.roles.accent = '#003b95';
      s.colors.push({ hex: '#003b95', share: 0.053, count: 13 }, { hex: '#ffb700', share: 0.006, count: 2 });
    });
    const d = diffSnapshots(a, b);
    for (const k of ['colors.role.secondary', 'colors.role.accent']) {
      assert.equal(find(d, k).severity, 'minor', k);
      assert.equal(find(d, k).reassigned, true, k);
    }
    assert.ok(!d.changes.some(c => c.severity === 'major'));
  });

  test('primary is never treated as a reassignment', () => {
    const d = diffSnapshots(base(), with_(s => { s.roles.primary = s.colors.find(c => c.hex !== s.roles.primary && c.share > 0.01).hex; }));
    assert.equal(find(d, 'colors.role.primary').severity, 'major');
  });

  test('surface moves are minor or patch, never major', () => {
    const big = diffSnapshots(base(), with_(s => { s.roles.surface = '#d0dbe8'; }));
    assert.equal(find(big, 'colors.role.surface').severity, 'minor');
    const small = diffSnapshots(base(), with_(s => { s.roles.surface = '#e0e9f2'; }));
    assert.equal(find(small, 'colors.role.surface').severity, 'patch');
  });

  test('palette colour under dE 1.0 is equal', () => {
    // #808080 -> #818181 is dE 0.34
    none(diffSnapshots(base(), paletteShift('#808080', '#818181')));
  });

  test('palette tweak (dE 1 to 3) is a patch only when the colour has 0.5% share', () => {
    // #ff6118 -> #ff6a22 is dE 1.57; share 1% in the base
    const shown = diffSnapshots(base(), paletteShift('#ff6118', '#ff6a22'));
    // role secondary is #ff6118, so move it too to isolate the palette rule
    const a = with_(s => { s.roles.secondary = null; });
    const b = with_(s => { s.roles.secondary = null; s.colors.find(c => c.hex === '#ff6118').hex = '#ff6a22'; });
    const d = diffSnapshots(a, b);
    assert.equal(find(d, 'colors.palette:#ff6118').severity, 'patch');
    assert.equal(find(d, 'colors.palette:#ff6118').kind, 'changed');
    assert.ok(shown.changes.length >= 1);

    const small = with_(s => { s.roles.secondary = null; s.colors.find(c => c.hex === '#ff6118').share = 0.002; });
    const smallMoved = with_(s => { s.roles.secondary = null; const c = s.colors.find(x => x.hex === '#ff6118'); c.hex = '#ff6a22'; c.share = 0.002; });
    const dd = diffSnapshots(small, smallMoved);
    assert.deepEqual(dd.changes, []);
    assert.deepEqual(suppressedKeys(dd), ['colors.palette:#ff6118']);
    assert.equal(dd.suppressed[0].reason, 'tweak-below-share-threshold');
  });

  test('palette colour changed (dE 3 to 10) is minor', () => {
    // #533afd -> #6a52fd is dE 5.81 (primary role excluded to test the palette rule)
    const a = with_(s => { s.roles.primary = null; });
    const b = with_(s => { s.roles.primary = null; s.colors.find(c => c.hex === '#533afd').hex = '#6a52fd'; });
    const d = diffSnapshots(a, b);
    const c = find(d, 'colors.palette:#533afd');
    assert.equal(c.kind, 'changed');
    assert.equal(c.severity, 'minor');
    assert.ok(c.deltaE > 5 && c.deltaE < 6.5);
    assert.equal(d.severity, 'minor');
  });

  test('a hue shift of one swatch is one change, not one removed plus one added', () => {
    const a = with_(s => { s.roles.primary = null; });
    const b = with_(s => { s.roles.primary = null; s.colors.find(c => c.hex === '#533afd').hex = '#6a52fd'; });
    const d = diffSnapshots(a, b);
    assert.equal(d.changes.length, 1);
    assert.equal(d.changes[0].kind, 'changed');
  });

  test('a colour farther than dE 10 reads as one removed plus one added', () => {
    // #533afd -> #3a8afd is dE 16.5
    const a = with_(s => { s.roles.primary = null; });
    const b = with_(s => { s.roles.primary = null; s.colors.find(c => c.hex === '#533afd').hex = '#3a8afd'; });
    const d = diffSnapshots(a, b);
    assert.deepEqual(d.changes.map(c => [c.key, c.kind, c.severity]).sort(), [
      ['colors.palette:#3a8afd', 'added', 'minor'],
      ['colors.palette:#533afd', 'removed', 'minor'],
    ]);
  });

  test('an added colour with tiny share and count is noise', () => {
    const b = with_(s => { s.colors.push({ hex: '#12ab34', share: 0.0004, count: 4 }); });
    const d = diffSnapshots(base(), b);
    none(d);
    assert.deepEqual(d.suppressed, [{ key: 'colors.palette:#12ab34', reason: 'below-share-threshold' }]);
  });

  test('an added colour passes on share >= 0.5% or count >= 5', () => {
    const byShare = diffSnapshots(base(), with_(s => { s.colors.push({ hex: '#12ab34', share: 0.006, count: 1 }); }));
    assert.equal(find(byShare, 'colors.palette:#12ab34').kind, 'added');
    const byCount = diffSnapshots(base(), with_(s => { s.colors.push({ hex: '#12ab34', share: 0, count: 5 }); }));
    assert.equal(find(byCount, 'colors.palette:#12ab34').severity, 'minor');
  });

  test('a removed palette colour is reported when it mattered', () => {
    const d = diffSnapshots(base(), with_(s => { s.colors = s.colors.filter(c => c.hex !== '#64748d'); }));
    assert.equal(find(d, 'colors.palette:#64748d').kind, 'removed');
  });

  test('colour changes alone stay within the colour weight (<= 35)', () => {
    const d = diffSnapshots(base(), with_(s => { s.roles.primary = '#3a8afd'; s.roles.background = '#101010'; s.roles.text = '#f0f0f0'; s.colors = s.colors.map((c, i) => ({ ...c, hex: ['#101010', '#202030', '#f0f0f0', '#3a8afd', '#00d66f', '#111111', '#222222'][i] })); }));
    assert.ok(d.score > 0 && d.score <= 35, `score ${d.score}`);
  });
});

describe('fonts and type scale', () => {
  test('heading or body family change is major', () => {
    const h = diffSnapshots(base(), with_(s => { s.roles.fontHeading = 'geist'; }));
    assert.equal(find(h, 'font.heading').severity, 'major');
    assert.equal(find(h, 'font.heading').from, 'sohne');
    assert.equal(find(h, 'font.heading').to, 'geist');
    const bd = diffSnapshots(base(), with_(s => { s.roles.fontBody = 'geist'; }));
    assert.equal(find(bd, 'font.body').severity, 'major');
  });

  test('a font set addition under 2% share is ignored; at 2% it is minor', () => {
    const small = diffSnapshots(base(), with_(s => { s.fonts.push({ family: 'caveat', share: 0.015 }); }));
    none(small);
    assert.deepEqual(small.suppressed, [{ key: 'font.family:caveat', reason: 'below-share-threshold' }]);
    const big = diffSnapshots(base(), with_(s => { s.fonts.push({ family: 'caveat', share: 0.02 }); }));
    assert.equal(find(big, 'font.family:caveat').severity, 'minor');
    assert.equal(find(big, 'font.family:caveat').kind, 'added');
  });

  test('a removed font over 2% share is minor', () => {
    const d = diffSnapshots(base(), with_(s => { s.fonts = s.fonts.filter(f => f.family !== 'berkeley mono'); }));
    assert.equal(find(d, 'font.family:berkeley mono').kind, 'removed');
  });

  test('a role font swap is not repeated in the font set', () => {
    const d = diffSnapshots(base(), with_(s => {
      s.roles.fontHeading = 'geist'; s.roles.fontBody = 'geist';
      s.fonts = [{ family: 'geist', share: 0.9 }, { family: 'berkeley mono', share: 0.1 }];
    }));
    assert.deepEqual(keys(d).sort(), ['font.body', 'font.heading']);
    assert.ok(suppressedKeys(d).includes('font.family:geist'));
  });

  test('font-size scale: values within max(1px, 3%) match', () => {
    none(diffSnapshots(base(), with_(s => { s.sizes = [12.5, 14, 16, 20, 24, 32, 49]; })));
    const d = diffSnapshots(base(), with_(s => { s.sizes = [12, 14, 16, 20, 24, 32, 52]; }));
    assert.deepEqual(d.changes.map(c => [c.key, c.kind]).sort(), [['sizes.value:48', 'removed'], ['sizes.value:52', 'added']]);
    assert.ok(d.changes.every(c => c.severity === 'patch'));
  });

  test('type changes move the score through the type weight', () => {
    const d = diffSnapshots(base(), with_(s => { s.roles.fontHeading = 'geist'; s.roles.fontBody = 'geist'; s.fonts = [{ family: 'geist', share: 1 }]; s.sizes = [11, 13, 15, 18, 22, 36, 60]; }));
    assert.ok(d.score > 10 && d.score <= 25, `score ${d.score}`);
  });
});

describe('spacing scale', () => {
  test('lengths within max(1px, 3%) are the same value', () => {
    none(diffSnapshots(base(), with_(s => { s.spacing.scale = [4.5, 8, 12, 16, 24.5, 32, 49, 65]; })));
  });

  test('a single stray value is held back', () => {
    const d = diffSnapshots(base(), with_(s => { s.spacing.scale = [4, 8, 12, 16, 24, 32, 48, 64, 72]; }));
    none(d);
    assert.deepEqual(d.suppressed, [{ key: 'spacing.value:72', reason: 'single-spacing-value' }]);
  });

  test('a single value that moved (one out, one in) is also held back', () => {
    const d = diffSnapshots(base(), with_(s => { s.spacing.scale = [4, 8, 12, 16, 28, 32, 48, 64]; }));
    none(d);
    assert.equal(d.suppressed.length, 2);
  });

  test('two or more differing values are reported', () => {
    const d = diffSnapshots(base(), with_(s => { s.spacing.scale = [4, 8, 12, 16, 24, 32, 48, 64, 72, 80]; }));
    assert.deepEqual(keys(d), ['spacing.value:72', 'spacing.value:80']);
    assert.ok(d.changes.every(c => c.kind === 'added' && c.severity === 'patch'));
    assert.ok(d.score > 0);
  });

  test('a base unit change is major and releases held-back values', () => {
    const d = diffSnapshots(base(), with_(s => { s.spacing.base = 8; s.spacing.scale = [4, 8, 12, 16, 24, 32, 48, 64, 72]; }));
    const c = find(d, 'spacing.base');
    assert.equal(c.severity, 'major');
    assert.equal(c.from, 4);
    assert.equal(c.to, 8);
    assert.ok(keys(d).includes('spacing.value:72'));
  });

  test('losing the detected base unit is minor, not major', () => {
    const d = diffSnapshots(base(), with_(s => { s.spacing.base = null; }));
    assert.equal(find(d, 'spacing.base').severity, 'minor');
  });

  test('a whole new scale scores higher than a nudged one', () => {
    const nudged = diffSnapshots(base(), with_(s => { s.spacing.scale = [4, 8, 12, 16, 24, 32, 48, 64, 72, 80]; }));
    const redone = diffSnapshots(base(), with_(s => { s.spacing.base = 5; s.spacing.scale = [5, 10, 15, 20, 30, 40, 60, 80]; }));
    assert.ok(redone.score > nudged.score);
  });
});

describe('radii, shadows and component radius', () => {
  test('a radius added or removed is minor', () => {
    const d = diffSnapshots(base(), with_(s => { s.radii = [4, 8, 24]; }));
    assert.deepEqual(d.changes.map(c => [c.key, c.kind, c.severity]).sort(), [
      ['radii.value:16', 'removed', 'minor'], ['radii.value:24', 'added', 'minor'],
    ]);
  });

  test('radius within tolerance is equal', () => {
    none(diffSnapshots(base(), with_(s => { s.radii = [4, 8.5, 16]; })));
  });

  test('button radius 8px to 12px is reported and summarised', () => {
    const d = diffSnapshots(base(), with_(s => { s.componentStyles.buttons.radius = 12; }));
    const c = find(d, 'components.buttons.radius');
    assert.equal(c.kind, 'changed');
    assert.equal(c.severity, 'minor');
    assert.equal(c.category, 'shape');
    assert.deepEqual([c.from, c.to], [8, 12]);
    assert.deepEqual(summarizeDiff(d), ['button radius 8px → 12px']);
  });

  test('shadows within 1px and dE 3 are equal', () => {
    const b = with_(s => { s.shadows[0].layers[0].blur = 7; s.shadows[0].layers[0].y = 4; });
    none(diffSnapshots(base(), b));
  });

  test('a shadow whose blur changed beyond tolerance is one changed shadow', () => {
    const d = diffSnapshots(base(), with_(s => { s.shadows[0].layers[0].blur = 12; }));
    assert.equal(d.changes.length, 1);
    assert.equal(d.changes[0].kind, 'changed');
    assert.equal(d.changes[0].severity, 'minor');
    assert.equal(d.changes[0].category, 'shape');
  });

  test('a shadow with a different layer count is removed plus added', () => {
    const d = diffSnapshots(base(), with_(s => { s.shadows[0].layers.push({ x: 0, y: 1, blur: 1, spread: 0, color: '#000000', a: 0.1 }); }));
    assert.deepEqual(d.changes.map(c => c.kind).sort(), ['added', 'removed']);
  });

  test('a shadow colour past dE 3 is a change', () => {
    const d = diffSnapshots(base(), with_(s => { s.shadows[0].layers[0].color = '#8a8a8a'; }));
    assert.equal(d.changes.length, 1);
  });

  test('a new shadow is added, a lost one removed', () => {
    const added = diffSnapshots(base(), with_(s => { s.shadows.push({ layers: [{ x: 0, y: 40, blur: 80, spread: 8, color: '#000000', a: 0.3 }] }); }));
    assert.equal(added.changes[0].kind, 'added');
    const removed = diffSnapshots(base(), with_(s => { s.shadows.pop(); }));
    assert.equal(removed.changes[0].kind, 'removed');
  });
});

describe('motion', () => {
  test('durations within max(20ms, 10%) match; same easing string matches', () => {
    none(diffSnapshots(base(), with_(s => { s.motion.durations = [110, 215, 320]; })));
  });

  test('a new duration or easing is a patch', () => {
    const d = diffSnapshots(base(), with_(s => { s.motion.durations = [100, 200, 300, 800]; s.motion.easings.push('linear'); }));
    assert.deepEqual(d.changes.map(c => [c.key, c.severity]).sort(), [['motion.duration:800', 'patch'], ['motion.easing:linear', 'patch']]);
    assert.equal(d.severity, 'patch');
  });

  test('motion alone has a small score', () => {
    const d = diffSnapshots(base(), with_(s => { s.motion = { durations: [500, 900], easings: ['linear'] }; }));
    assert.ok(d.score > 0 && d.score <= 5, `score ${d.score}`);
  });
});

describe('components', () => {
  test('counts within max(1, 10%) are equal', () => {
    none(diffSnapshots(base(), with_(s => { s.components.buttons = 21; s.components.cards = 33; s.components.inputs = 7; })));
  });

  test('a count shift beyond tolerance is a patch', () => {
    const d = diffSnapshots(base(), with_(s => { s.components.cards = 60; }));
    assert.equal(find(d, 'components.cards').severity, 'patch');
    assert.equal(find(d, 'components.cards').kind, 'changed');
  });

  test('a component type vanishing or appearing is major', () => {
    const gone = diffSnapshots(base(), with_(s => { delete s.components.cards; delete s.componentStyles.cards; }));
    assert.equal(find(gone, 'components.cards').kind, 'removed');
    assert.equal(find(gone, 'components.cards').severity, 'major');
    assert.equal(gone.severity, 'major');
    const appeared = diffSnapshots(base(), with_(s => { s.components.modals = 12; }));
    assert.equal(find(appeared, 'components.modals').kind, 'added');
    assert.equal(find(appeared, 'components.modals').severity, 'major');
  });

  test('a component seen only once or twice is incidental', () => {
    const d = diffSnapshots(base(), with_(s => { s.components.tooltips = 2; }));
    none(d);
    assert.deepEqual(d.suppressed, [{ key: 'components.tooltips', reason: 'incidental-component' }]);
  });
});

describe('named tokens: renamed versus removed', () => {
  test('a renamed token (same value, new name) is not a change', () => {
    const b = with_(s => {
      s.tokens['primitive.fontSize.title-1'] = s.tokens['primitive.fontSize.h1'];
      delete s.tokens['primitive.fontSize.h1'];
    });
    const d = diffSnapshots(base(), b);
    none(d);
    assert.deepEqual(d.suppressed, [{ key: 'tokens.primitive.fontSize.h1', reason: 'renamed-to:primitive.fontSize.title-1' }]);
  });

  test('a removed token (no token with the same value remains) is reported', () => {
    const b = with_(s => { delete s.tokens['primitive.fontSize.h1']; });
    const d = diffSnapshots(base(), b);
    assert.deepEqual(d.changes.map(c => [c.key, c.kind, c.severity]), [['tokens.primitive.fontSize.h1', 'removed', 'patch']]);
    assert.equal(d.changes[0].from, '48px');
  });

  test('a renamed colour token matches by perceived colour, not string', () => {
    const b = with_(s => {
      s.tokens['semantic.color.surface.card'] = { type: 'color', value: '#e5edf6' };
      delete s.tokens['semantic.color.surface.raised'];
    });
    const d = diffSnapshots(base(), b);
    assert.deepEqual(d.changes, []);
    assert.equal(d.suppressed.length, 1);
  });

  test('a renamed token with a different value is a removal plus an addition', () => {
    const b = with_(s => {
      s.tokens['primitive.fontSize.title-1'] = { type: 'dimension', value: '56px' };
      delete s.tokens['primitive.fontSize.h1'];
    });
    const d = diffSnapshots(base(), b);
    assert.deepEqual(d.changes.map(c => c.kind).sort(), ['added', 'removed']);
  });

  test('token aliases and index-keyed tokens are not compared', () => {
    const b = with_(s => { delete s.tokens['semantic.color.action.primary']; s.tokens['primitive.spacing.s9'] = { type: 'dimension', value: '99px' }; });
    none(diffSnapshots(base(), b));
  });

  test('three tokens removed read as "3 tokens removed"', () => {
    const a = with_(s => {
      s.tokens['primitive.fontSize.h2'] = { type: 'dimension', value: '36px' };
      s.tokens['primitive.fontSize.h3'] = { type: 'dimension', value: '28px' };
    });
    const b = with_(s => { for (const k of ['h1', 'h2', 'h3']) delete s.tokens[`primitive.fontSize.${k}`]; });
    const d = diffSnapshots(a, b);
    assert.equal(d.changes.length, 3);
    assert.deepEqual(summarizeDiff(d), ['3 tokens removed']);
  });
});

describe('volatile keys', () => {
  test('flapping keys are shown as suppressed and never count', () => {
    const b = with_(s => { s.roles.primary = '#3a8afd'; });
    const raw = diffSnapshots(base(), b);
    assert.equal(raw.severity, 'major');
    const d = diffSnapshots(base(), b, { volatileKeys: ['colors.role.primary'] });
    none(d);
    assert.deepEqual(d.suppressed, [{ key: 'colors.role.primary', reason: 'volatile' }]);
    assert.deepEqual(changeKeys(d), []);
  });

  test('only the listed keys are filtered', () => {
    const b = with_(s => { s.roles.primary = '#3a8afd'; s.roles.fontBody = 'geist'; });
    const d = diffSnapshots(base(), b, { volatileKeys: ['colors.role.primary'] });
    assert.deepEqual(changeKeys(d), ['font.body']);
    assert.ok(d.score > 0);
  });
});

describe('severity, score and keys', () => {
  test('overall severity is the highest change severity', () => {
    assert.equal(diffSnapshots(base(), with_(s => { s.motion.durations = [100, 200, 300, 800]; })).severity, 'patch');
    assert.equal(diffSnapshots(base(), with_(s => { s.radii = [4, 8, 24]; })).severity, 'minor');
    assert.equal(diffSnapshots(base(), with_(s => { s.roles.text = '#333333'; })).severity, 'major');
  });

  test('changes are ordered major first, then by category and key', () => {
    const d = diffSnapshots(base(), with_(s => {
      s.motion.durations = [100, 200, 300, 800];
      s.radii = [4, 8, 24];
      s.roles.text = '#333333';
    }));
    assert.deepEqual(d.changes.map(c => c.severity), ['major', 'minor', 'minor', 'patch']);
  });

  test('score is clamped to 0..100 and grows with the size of the change', () => {
    const small = diffSnapshots(base(), with_(s => { s.radii = [4, 8, 24]; }));
    const huge = diffSnapshots(base(), {
      ...clone(base()),
      roles: { primary: '#00ff00', secondary: null, accent: '#ff00ff', text: '#ffffff', background: '#000000', surface: '#111111', fontHeading: 'comic', fontBody: 'comic' },
      colors: [{ hex: '#000000', share: 0.8, count: 100 }, { hex: '#00ff00', share: 0.2, count: 100 }],
      fonts: [{ family: 'comic', share: 1 }], sizes: [9, 99], spacing: { base: 7, scale: [7, 14, 21] }, radii: [0.5, 50],
      shadows: [], motion: { durations: [1500], easings: ['linear'] }, components: { tabs: 10 }, componentStyles: {},
    });
    assert.ok(small.score > 0 && small.score < huge.score);
    assert.ok(huge.score <= 100 && huge.score > 60, `score ${huge.score}`);
  });

  test('changeKeys returns sorted unique keys', () => {
    const d = diffSnapshots(base(), with_(s => { s.roles.text = '#333333'; s.radii = [4, 8, 24]; }));
    assert.deepEqual(changeKeys(d), ['colors.role.text', 'radii.value:16', 'radii.value:24']);
    assert.deepEqual(changeKeys(null), []);
  });

  test('every change has the documented shape', () => {
    const d = diffSnapshots(base(), with_(s => { s.roles.primary = '#3a8afd'; s.radii = [4, 8, 24]; s.components.modals = 9; }));
    for (const c of d.changes) {
      assert.equal(typeof c.key, 'string');
      assert.ok(['colors', 'type', 'spacing', 'shape', 'motion', 'components', 'tokens'].includes(c.category));
      assert.ok(['added', 'removed', 'changed'].includes(c.kind));
      assert.ok(['patch', 'minor', 'major'].includes(c.severity));
      assert.ok('from' in c && 'to' in c);
    }
  });
});

describe('summarizeDiff', () => {
  test('describes a primary colour change with its distance', () => {
    const d = diffSnapshots(base(), with_(s => { s.roles.primary = '#3a8afd'; }));
    assert.match(summarizeDiff(d)[0], /^primary colour changed \(#533afd → #3a8afd, ΔE \d+(\.\d)?\)$/);
  });

  test('collapses repeated add/remove changes', () => {
    const d = diffSnapshots(base(), with_(s => { s.spacing.scale = [4, 8, 12, 16, 24, 32, 48, 64, 72, 80, 90]; }));
    assert.deepEqual(summarizeDiff(d), ['3 spacing values added']);
  });

  test('is empty for no changes', () => {
    assert.deepEqual(summarizeDiff(diffSnapshots(base(), base())), []);
  });
});
