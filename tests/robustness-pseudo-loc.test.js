import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pseudoLocalize, PSEUDO_SOURCE, EXPANSION } from '../src/robustness/pseudo-loc.js';

const len = (s) => [...s].length;

describe('pseudoLocalize', () => {
  it('lengthens strings by at least 40%', () => {
    assert.equal(EXPANSION, 0.4);
    for (const s of ['Sign in', 'Get started for free today', 'OK', 'Save changes', 'A', 'The quick brown fox jumps over the lazy dog']) {
      const out = pseudoLocalize(s);
      assert.ok(len(out) >= Math.ceil(len(s) * 1.4), `${s} -> ${out} (${len(out)})`);
      assert.ok(len(out) <= Math.ceil(len(s) * 1.4) + 1, `${s} grew too much: ${len(out)}`);
    }
  });

  it('accents letters, so it is still readable but not ASCII', () => {
    const out = pseudoLocalize('Save');
    assert.ok(/^\p{L}+$/u.test(out));
    assert.ok(/[^\x00-\x7f]/.test(out));
    assert.ok(!/[a-z]/.test(out), `${out} still has plain ASCII letters`);
  });

  it('keeps word breaks where they were, so wrapping is realistic', () => {
    const src = 'Get started for free';
    const out = pseudoLocalize(src);
    assert.equal(out.split(' ').length, src.split(' ').length);
  });

  it('leaves placeholders alone', () => {
    const out = pseudoLocalize('Hello {name}, you have {{count}} items and %d more %s');
    for (const p of ['{name}', '{{count}}', '%d', '%s']) assert.ok(out.includes(p), `${p} missing in ${out}`);
  });

  it('leaves strings without letters unchanged', () => {
    for (const s of ['', '   ', '123', '$12.50', '— / —']) assert.equal(pseudoLocalize(s), s);
    assert.equal(pseudoLocalize(null), '');
  });

  it('honours a different expansion and optional markers', () => {
    const out = pseudoLocalize('Settings', { expansion: 1 });
    assert.ok(len(out) >= 16);
    const marked = pseudoLocalize('Save', { markers: true });
    assert.ok(marked.startsWith('[') && marked.endsWith(']'));
    assert.ok(len(marked) >= Math.ceil(4 * 1.4));
  });

  it('is deterministic', () => {
    assert.equal(pseudoLocalize('Pricing and plans'), pseudoLocalize('Pricing and plans'));
  });

  it('ships as self-contained source for the browser', () => {
    // Evaluated with no access to this module's scope, like inside a page.
    const inPage = new Function(`return (${PSEUDO_SOURCE})`)();
    assert.equal(inPage('Pricing and plans'), pseudoLocalize('Pricing and plans'));
    assert.equal(inPage('Hi {x}', { expansion: 0.4 }), pseudoLocalize('Hi {x}', { expansion: 0.4 }));
  });
});
