import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateTargetSize, evaluateFocusStop, evaluateFocus, evaluateContrast,
} from '../src/robustness/wcag22.js';
import {
  CONDITIONS, CONDITION_IDS, FREE_CONDITION_IDS, conditionScore, conditionStatus, scoreMatrix, gradeFor,
  robustnessSignal,
} from '../src/robustness/score.js';

const t = (selector, x, y, w, h, extra = {}) => ({ selector, text: selector, x, y, w, h, inline: false, ...extra });

describe('WCAG 2.5.8 target size', () => {
  it('passes a 24x24 target and fails a small one with a neighbour inside its circle', () => {
    const ok = evaluateTargetSize([t('a', 0, 0, 24, 24), t('b', 30, 0, 40, 40)]);
    assert.equal(ok.pass, true);
    const bad = evaluateTargetSize([t('a', 0, 0, 16, 16), t('b', 18, 0, 16, 16)]);
    assert.equal(bad.pass, false);
    assert.equal(bad.failed, 2);
    assert.equal(bad.failures[0].rule, '2.5.8');
  });

  it('lets an undersized target pass when it has room around it', () => {
    const r = evaluateTargetSize([t('a', 0, 0, 16, 16), t('b', 100, 0, 16, 16)]);
    assert.equal(r.pass, true);
    assert.equal(r.undersized, 2);
    assert.equal(r.spaced, 2);
  });

  it('counts a large neighbour only when the 24px circle touches it', () => {
    // Circle radius 12 around (8,8); a big button starting at x=19 is 11px away, inside the circle.
    assert.equal(evaluateTargetSize([t('a', 0, 0, 16, 16), t('big', 19, 0, 60, 40)]).pass, false);
    // At x=20 it only touches the circle's edge, which is not an intersection.
    assert.equal(evaluateTargetSize([t('a', 0, 0, 16, 16), t('big', 20, 0, 60, 40)]).pass, true);
  });

  it('exempts inline links inside a sentence', () => {
    const r = evaluateTargetSize([t('a', 0, 0, 40, 14, { inline: true }), t('b', 0, 16, 40, 14, { inline: true })]);
    assert.equal(r.pass, true);
    assert.equal(r.undersized, 0);
  });

  it('is empty-safe', () => {
    assert.equal(evaluateTargetSize([]).pass, true);
    assert.equal(evaluateTargetSize(null).checked, 0);
  });
});

const style = (over = {}) => ({
  outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', outlineOffset: '0px',
  boxShadow: 'none', borderColor: 'rgb(0, 0, 0)', borderWidth: '0px', borderStyle: 'none',
  backgroundColor: 'rgba(0, 0, 0, 0)', color: 'rgb(0, 0, 0)', textDecorationLine: 'none', ...over,
});
const stop = (focused, unfocused, extra = {}) => ({
  selector: 'button', text: 'Go', focused: style(focused), unfocused: style(unfocused),
  adjacentBackground: 'rgb(255, 255, 255)', obscured: false, ...extra,
});

describe('WCAG focus checks', () => {
  it('rates a 3px high-contrast outline as ok', () => {
    const j = evaluateFocusStop(stop({ outlineStyle: 'solid', outlineWidth: '3px', outlineColor: 'rgb(91, 61, 245)' }, {}));
    assert.equal(j.level, 'ok');
    assert.equal(j.source, 'outline');
    assert.ok(j.contrast >= 3);
  });

  it('finds no indicator when nothing changes', () => {
    assert.equal(evaluateFocusStop(stop({}, {})).level, 'none');
    // An outline that is always there is not a focus indicator.
    const same = { outlineStyle: 'solid', outlineWidth: '2px', outlineColor: 'rgb(0, 0, 0)' };
    assert.equal(evaluateFocusStop(stop(same, same)).level, 'none');
  });

  it('calls a thin or pale indicator weak (2.4.13, AAA)', () => {
    assert.equal(evaluateFocusStop(stop({ outlineStyle: 'solid', outlineWidth: '1px', outlineColor: 'rgb(0, 0, 0)' }, {})).level, 'weak');
    assert.equal(evaluateFocusStop(stop({ outlineStyle: 'solid', outlineWidth: '3px', outlineColor: 'rgb(230, 230, 230)' }, {})).level, 'weak');
  });

  it('reads a box-shadow ring and counts the browser default ring', () => {
    const shadow = evaluateFocusStop(stop({ boxShadow: 'rgb(20, 20, 200) 0px 0px 0px 3px' }, {}));
    assert.equal(shadow.source, 'box-shadow');
    assert.equal(shadow.thickness, 3);
    const auto = evaluateFocusStop(stop({ outlineStyle: 'auto', outlineWidth: '1px', outlineColor: 'rgb(16, 16, 16)' }, {}));
    assert.equal(auto.source, 'browser default');
    assert.equal(auto.level, 'ok');
  });

  it('rolls stops up: none and obscured fail, weak only warns', () => {
    const r = evaluateFocus([
      stop({}, {}),
      stop({ outlineStyle: 'solid', outlineWidth: '1px', outlineColor: 'rgb(0, 0, 0)' }, {}, { selector: 'a.thin' }),
      stop({ outlineStyle: 'solid', outlineWidth: '3px', outlineColor: 'rgb(0, 0, 0)' }, {}, { selector: 'a.covered', obscured: true }),
    ]);
    assert.equal(r.none, 1);
    assert.equal(r.weak, 1);
    assert.equal(r.obscured, 1);
    assert.equal(r.pass, false);
    assert.deepEqual(r.issues.map((i) => i.rule).sort(), ['2.4.11', '2.4.13', '2.4.7']);
    assert.equal(r.issues.find((i) => i.rule === '2.4.13').severity, 'warn');
    assert.equal(evaluateFocus([]).pass, true);
  });
});

describe('WCAG contrast from measured groups', () => {
  it('fails pairs under 4.5:1 (3:1 for large text) and counts elements', () => {
    const r = evaluateContrast({ measured: 12, uncertain: 1, groups: [
      { fg: '#bbbbbb', bg: '#ffffff', large: false, count: 3, selector: 'p.dim', text: 'Fine print' },
      { fg: '#767676', bg: '#ffffff', large: false, count: 5, selector: 'p', text: 'Body' },
      { fg: '#999999', bg: '#ffffff', large: true, count: 1, selector: 'h1', text: 'Big' },
      { fg: '#949494', bg: '#ffffff', large: true, count: 2, selector: 'h2', text: 'Heading' },
    ] });
    assert.equal(r.pass, false);
    assert.equal(r.failures.length, 2);
    assert.equal(r.failed, 4);
    assert.equal(r.passing, 7);
    assert.equal(r.failures[0].foreground, '#bbbbbb');
    assert.equal(r.failures[0].severity, 'error');
    assert.equal(r.failures[1].severity, 'warn');
    assert.equal(r.uncertain, 1);
  });
});

describe('the robustness score', () => {
  const r = (id, issues) => ({ id, status: conditionStatus(issues), score: conditionScore(issues), counts: { errors: issues.filter((i) => i.severity === 'error').length, warns: issues.filter((i) => i.severity === 'warn').length } });
  const err = { severity: 'error' }, warn = { severity: 'warn' };

  it('defines the eight conditions, with reflow in the free set', () => {
    assert.deepEqual([...CONDITION_IDS], ['rtl', 'zoom200', 'reflow320', 'forcedColors', 'reducedMotion', 'contrastMore', 'dark', 'longText']);
    assert.deepEqual([...FREE_CONDITION_IDS], ['reflow320']);
    for (const c of CONDITIONS) assert.ok(c.label && c.blurb && c.weight > 0);
  });

  it('scores a condition: 14 per error up to 70, 5 per warning up to 30', () => {
    assert.equal(conditionScore([]), 100);
    assert.equal(conditionScore([err]), 86);
    assert.equal(conditionScore([warn, warn]), 90);
    assert.equal(conditionScore(Array(9).fill(err)), 30);
    assert.equal(conditionScore([...Array(9).fill(err), ...Array(9).fill(warn)]), 0);
    assert.equal(conditionStatus([]), 'pass');
    assert.equal(conditionStatus([warn]), 'warn');
    assert.equal(conditionStatus([warn, err]), 'fail');
  });

  it('weights conditions and leaves skipped ones out', () => {
    const m = scoreMatrix([r('reflow320', [err]), r('dark', []), { id: 'rtl', status: 'skipped', score: null, counts: { errors: 0, warns: 0 } }]);
    // reflow 86 at weight 1.5, dark 100 at weight 1: (129 + 100) / 2.5 = 91.6
    assert.equal(m.score, 92);
    assert.equal(m.grade, 'A');
    assert.equal(m.ran, 2);
    assert.equal(m.skipped, 1);
    assert.equal(m.grid.length, 3);
    assert.equal(m.grid[0].label, '320px reflow');
    assert.equal(m.grid[2].status, 'skipped');
  });

  it('has no score when nothing ran, and grades', () => {
    assert.equal(scoreMatrix([]).score, null);
    assert.equal(scoreMatrix([{ id: 'rtl', status: 'error', score: null }]).grade, null);
    assert.deepEqual([95, 85, 75, 65, 10].map(gradeFor), ['A', 'B', 'C', 'D', 'F']);
  });
});

describe('monitor signal', () => {
  const run = (score, rows) => ({ score, conditions: Object.entries(rows).map(([id, status]) => ({ id, status })) });

  it('stays quiet on the first run and when nothing changed', () => {
    assert.equal(robustnessSignal(null, run(80, { dark: 'pass' })).level, 'none');
    assert.equal(robustnessSignal(null, run(80, { dark: 'pass' })).first, true);
    const s = robustnessSignal(run(80, { dark: 'pass' }), run(80, { dark: 'pass' }));
    assert.equal(s.level, 'none');
    assert.equal(s.summary, 'No change.');
  });

  it('is major on a drop of 10, or reflow or text zoom going to fail', () => {
    assert.equal(robustnessSignal(run(90, { dark: 'pass' }), run(78, { dark: 'pass' })).level, 'major');
    const s = robustnessSignal(run(90, { reflow320: 'pass', dark: 'pass' }), run(88, { reflow320: 'fail', dark: 'pass' }));
    assert.equal(s.level, 'major');
    assert.deepEqual(s.regressed, ['reflow320']);
    assert.match(s.summary, /320px/);
    assert.equal(robustnessSignal(run(90, { zoom200: 'warn' }), run(89, { zoom200: 'fail' })).level, 'major');
  });

  it('is minor on a smaller drop or a condition getting worse, and reports fixes', () => {
    assert.equal(robustnessSignal(run(90, { dark: 'pass' }), run(85, { dark: 'pass' })).level, 'minor');
    const s = robustnessSignal(run(80, { dark: 'pass', rtl: 'fail' }), run(81, { dark: 'warn', rtl: 'pass' }));
    assert.equal(s.level, 'minor');
    assert.deepEqual(s.regressed, ['dark']);
    assert.deepEqual(s.fixed, ['rtl']);
    assert.equal(robustnessSignal(run(70, { dark: 'fail' }), run(90, { dark: 'pass' })).level, 'none');
  });
});

describe('focus and conditions, from real pages', () => {
  // gov.uk links, as sampleFocus read them: a transparent 3px outline (so
  // Windows high contrast keeps a ring), a yellow fill and a 4px black bar.
  const gov = {
    focused: {
      outlineStyle: 'solid', outlineWidth: '3px', outlineColor: 'rgba(0, 0, 0, 0)',
      boxShadow: 'rgb(255, 221, 0) 0px -2px 0px 0px, rgb(11, 12, 12) 0px 4px 0px 0px',
      backgroundColor: 'rgb(255, 221, 0)', borderStyle: 'none', borderWidth: '0px', borderColor: 'rgb(11, 12, 12)', textDecorationLine: 'none', color: 'rgb(11, 12, 12)',
    },
    unfocused: {
      outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(29, 112, 184)', boxShadow: 'none',
      backgroundColor: 'rgba(0, 0, 0, 0)', borderStyle: 'none', borderWidth: '0px', borderColor: 'rgb(29, 112, 184)', textDecorationLine: 'underline', color: 'rgb(29, 112, 184)',
    },
    adjacentBackground: 'rgb(255, 255, 255)',
  };

  it('a transparent outline does not hide the shadows and fill that draw gov.uk\'s focus', () => {
    const j = evaluateFocusStop(gov);
    assert.equal(j.level, 'ok', JSON.stringify(j));
    assert.ok(j.thickness >= 4);
    assert.ok(j.contrast >= 15);
  });

  it('a transparent outline alone is no indicator', () => {
    const j = evaluateFocusStop({ ...gov, focused: { ...gov.unfocused, outlineStyle: 'solid', outlineWidth: '3px', outlineColor: 'rgba(0, 0, 0, 0)' } });
    assert.equal(j.level, 'none');
  });

  it('a ring drawn on the wrapper (:focus-within) counts', () => {
    const plain = { outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: 'none', backgroundColor: 'rgb(240, 240, 240)', borderStyle: 'none', borderWidth: '0px', borderColor: 'rgb(0, 0, 0)', textDecorationLine: 'none', color: 'rgb(0, 0, 0)' };
    const stop = {
      focused: plain, unfocused: plain, adjacentBackground: 'rgb(255, 255, 255)',
      ancestors: [{ focused: { ...plain, boxShadow: 'rgb(0, 113, 133) 0px 0px 0px 3px' }, unfocused: plain }],
    };
    const j = evaluateFocusStop(stop);
    assert.equal(j.level, 'ok', JSON.stringify(j));
    assert.match(j.source, /wrapper/);
  });

  it('an obscured stop names what covers it', () => {
    const f = evaluateFocus([{ ...gov, selector: 'a.under', text: 'x', obscured: true, obscuredBy: 'div.cookie-bar' }]);
    assert.equal(f.obscured, 1);
    assert.match(f.issues.find((i) => i.type === 'focus-obscured').detail, /div\.cookie-bar/);
  });
});
