import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractButtonVariants } from '../src/extractors/button-variants.js';

const btn = (o) => ({ tag: 'button', classList: '', width: 120, height: 40, color: 'rgb(255, 255, 255)', backgroundColor: 'rgb(0, 102, 255)',
  borderColor: 'rgb(0, 0, 0)', borderWidth: '0px', borderRadius: '8px', paddingLeft: '16px', fontSize: '14px', fontWeight: '600', ...o });

describe('extractButtonVariants', () => {
  const els = [
    btn({}), btn({}), btn({}),
    btn({ backgroundColor: 'rgba(0, 0, 0, 0)', color: 'rgb(0, 102, 255)', borderColor: 'rgb(0, 102, 255)', borderWidth: '1px', height: 32 }),
    btn({ backgroundColor: 'rgba(0, 0, 0, 0)', borderWidth: '0px', color: 'rgb(20, 20, 20)', height: 48 }),
    btn({ backgroundColor: 'rgb(220, 38, 38)' }),
  ];

  it('assigns roles from paint and ladders sizes', () => {
    const r = extractButtonVariants(els, { primaryHex: '#0066ff' });
    const roles = r.variants.map((v) => v.role);
    assert.deepEqual(roles.slice(0, 1), ['primary']);
    for (const role of ['outline', 'ghost', 'destructive']) assert.ok(roles.includes(role), role);
    assert.deepEqual(r.sizes.map((s) => s.height), [32, 40, 48]);
    assert.equal(r.shape, 'rounded');
  });

  it('attaches hover behaviour from the state probe', () => {
    const states = { controls: [{ kind: 'button', base: { background: '#0066ff', color: '#ffffff' }, hover: { patterns: ['darken'], background: '#0050c8' }, focus: { source: 'outline' } }] };
    const r = extractButtonVariants(els, { primaryHex: '#0066ff', states });
    assert.deepEqual(r.variants[0].hover.patterns, ['darken']);
  });

  it('ignores non-buttons and is empty-safe', () => {
    assert.equal(extractButtonVariants([{ tag: 'div' }]).count, 0);
  });
});
