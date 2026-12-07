import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { summarizeStates, probeControlStates } from '../src/extractors/state-probe.js';
import { launchChromium } from '../src/browser.js';

const base = { color: 'rgb(255, 255, 255)', backgroundColor: 'rgb(0, 102, 255)', borderColor: 'rgb(0, 102, 255)', borderWidth: '0px',
  boxShadow: 'none', outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', outlineOffset: '0px',
  textDecorationLine: 'none', transform: 'none', opacity: '1', cursor: 'pointer' };

describe('summarizeStates', () => {
  it('classifies hover patterns and finds a custom focus ring', () => {
    const s = summarizeStates({ controls: [
      { kind: 'button', label: 'Go', base,
        hover: { ...base, backgroundColor: 'rgb(0, 80, 200)' },
        focus: { ...base, outlineStyle: 'solid', outlineWidth: '2px', outlineOffset: '2px', outlineColor: 'rgb(0, 102, 255)' } },
      { kind: 'link', label: 'More', base: { ...base, backgroundColor: 'rgba(0, 0, 0, 0)', textDecorationLine: 'none' },
        hover: { ...base, backgroundColor: 'rgba(0, 0, 0, 0)', textDecorationLine: 'underline' },
        focus: null },
    ] });
    assert.deepEqual(s.controls[0].hover.patterns, ['darken']);
    assert.deepEqual(s.controls[1].hover.patterns, ['underline-in']);
    assert.equal(s.focusRing.source, 'outline');
    assert.equal(s.focusRing.default, false);
    assert.equal(s.focusRing.color, '#0066ff');
    assert.equal(s.focusGaps, 1);
  });

  it('treats an auto outline as the browser default and is empty-safe', () => {
    const s = summarizeStates({ controls: [{ kind: 'button', base, hover: null,
      focus: { ...base, outlineStyle: 'auto', outlineWidth: '1px', outlineColor: 'rgb(16, 16, 16)' } }] });
    assert.equal(s.focusRing.default, true);
    assert.equal(summarizeStates(null).sampled, 0);
  });
});

describe('probeControlStates in a real page', () => {
  it('reads hover and focus-visible styles', async (t) => {
    let browser;
    try { browser = await launchChromium({ headless: true }); } catch { t.skip('no browser'); return; }
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>
        .b{background:#06f;color:#fff;border:0;padding:10px 20px;transition:background 1s}
        .b:hover{background:#0050c8}
        .b:focus-visible{outline:3px solid #f60;outline-offset:2px}
      </style><button class="b">Go</button>`);
      const probe = await probeControlStates(page);
      const s = summarizeStates(probe);
      assert.equal(s.sampled >= 1, true);
      assert.deepEqual(s.controls[0].hover.patterns, ['darken']);
      assert.equal(s.focusRing.color, '#ff6600');
    } finally { await browser.close(); }
  });
});
