import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanTokenValue, inertText } from './dssite/token-values.js';
import { buildDoc } from './dssite/doc.js';
import { buildDownloads } from './dssite/downloads.js';
import { docOf, snapshotOf } from './dssite/test-fixture.js';
import { assembleSite } from './dssite/zip.js';

// Token values as a hostile website could make them.
const HOSTILE = {
  'primitive.color.a': { type: 'color', value: 'red; } body{display:none} /*' },
  'primitive.color.b': { type: 'color', value: "#fff'); evil(); //" },
  'primitive.color.c': { type: 'color', value: 'url(javascript:evil)' },
  'primitive.color.ok': { type: 'color', value: '#8a4fe0' },
  'primitive.color.fn': { type: 'color', value: 'rgba(0, 0, 0, 0.5)' },
  'primitive.spacing.a': { type: 'dimension', value: '4px; } x{evil:1' },
  'primitive.spacing.ok': { type: 'dimension', value: '8px' },
  'primitive.fontFamily.a': { type: 'fontFamily', value: 'Inter"; } body{display:none} .x{' },
  'primitive.fontFamily.b': { type: 'fontFamily', value: "Inter'); evil(); ('" },
  'primitive.fontFamily.ok': { type: 'fontFamily', value: 'Inter, sans-serif' },
  'primitive.shadow.a': { type: 'shadow', value: '0 0 0 red; } x{evil:1' },
  'primitive.shadow.b': { type: 'shadow', value: '0 0 0 url(javascript:evil)' },
  'primitive.shadow.ok': { type: 'shadow', value: '0 4px 12px rgba(0,0,0,0.12)' },
  'semantic.color.ref': { type: 'color', value: '{primitive.color.ok}' },
  'semantic.color.badref': { type: 'color', value: '{primitive.color.ok}; evil' },
  'semantic.typography.body': { type: 'typography', value: { fontFamily: 'Inter"; evil', fontSize: '16px; evil', fontWeight: '400', lineHeight: '1.5', extra: 'evil' } },
  'semantic.mystery.x': { type: 'script', value: 'evil' },
  '__proto__.x': { type: 'color', value: '#000000' },
  'bad name; x': { type: 'color', value: '#000000' },
};
const BAD = ['evil', 'display:none', 'javascript', '} body', 'body{', 'url('];

test('each token type is checked against a strict pattern', () => {
  assert.equal(cleanTokenValue('color', '#8a4fe0'), '#8a4fe0');
  assert.equal(cleanTokenValue('color', 'hsl(270 70% 60%)'), 'hsl(270 70% 60%)');
  assert.equal(cleanTokenValue('color', 'red'), null, 'named colours are not accepted');
  assert.equal(cleanTokenValue('color', 'red; }'), null);
  assert.equal(cleanTokenValue('dimension', '1.5rem'), '1.5rem');
  assert.equal(cleanTokenValue('dimension', 16), '16px');
  assert.equal(cleanTokenValue('dimension', '1px 2px'), null);
  assert.equal(cleanTokenValue('fontFamily', 'Inter, system-ui'), 'Inter, system-ui');
  assert.equal(cleanTokenValue('fontFamily', 'Inter"; x'), null);
  assert.equal(cleanTokenValue('shadow', '0 1px 2px #000'), '0 1px 2px #000');
  const layered = 'inset 0 1px 0 rgba(255,255,255,.2), 0 8px 24px rgba(0,0,0,.2)';
  assert.equal(cleanTokenValue('shadow', layered), layered);
  assert.equal(cleanTokenValue('shadow', '0 0 red;'), null);
  assert.equal(cleanTokenValue('shadow', 'foo'), null);
  assert.equal(cleanTokenValue('duration', '200ms'), '200ms');
  assert.equal(cleanTokenValue('duration', '200ms; x'), null);
  assert.equal(cleanTokenValue('script', 'x'), null);
  assert.equal(cleanTokenValue('color', { a: 1 }), null);
  assert.equal(cleanTokenValue('color', '{a.b}; x'), null);
  assert.deepEqual(cleanTokenValue('typography', { fontFamily: 'Inter', fontSize: '16px', x: 'y; z' }), { fontFamily: 'Inter', fontSize: '16px' });
  assert.equal(inertText('a;b{c}"d\'e\\f/*g*/'), 'abcdefg');
  // Removing a character must not join a comment opener out of the halves.
  for (const split of ['/;/x', '/;*x', '*;/x', '/{/x', '//;/*x', '/"/"/x']) {
    assert.doesNotMatch(inertText(split), /\/\/|\/\*|\*\//, split);
  }
});

test('hostile token values are dropped when the document is built', () => {
  const doc = buildDoc({ ...snapshotOf('#8a4fe0'), tokens: HOSTILE }, { title: 'T' });
  assert.deepEqual(Object.keys(doc.tokens).sort(), [
    'primitive.color.fn', 'primitive.color.ok', 'primitive.fontFamily.ok', 'primitive.shadow.ok',
    'primitive.spacing.ok', 'semantic.color.ref', 'semantic.typography.body',
  ]);
  assert.deepEqual(doc.tokens['semantic.typography.body'].value, { fontWeight: '400', lineHeight: '1.5' });
  const json = JSON.stringify(doc);
  for (const b of BAD) assert.ok(!json.includes(b), `doc contains ${b}`);
});

for (const [label, make] of [
  ['a document built from a hostile snapshot', () => buildDoc({ ...snapshotOf('#8a4fe0'), tokens: HOSTILE }, { title: 'T' })],
  ['an older stored document that was never cleaned', () => ({ ...docOf('#8a4fe0'), tokens: HOSTILE })],
]) {
  test(`no download format carries a hostile value: ${label}`, () => {
    const files = buildDownloads(make());
    assert.ok(Object.keys(files).length >= 8, 'formats were still built');
    for (const [name, body] of Object.entries(files)) {
      for (const b of BAD) assert.ok(!body.includes(b), `${name} contains ${b}`);
    }
    assert.match(files['variables.css'], /--primitive-color-ok: #8a4fe0;/);
    assert.match(files['variables.css'], /--semantic-color-ref: var\(--primitive-color-ok\);/);
    assert.match(files['tokens.scss'], /\$primitive-spacing-ok: 8px;/);
    assert.ok(!files['variables.css'].includes('badref'));
  });
}

test('the exported site holds no hostile value either', () => {
  const doc = { ...docOf('#8a4fe0'), tokens: HOSTILE };
  const files = assembleSite({ title: 'T', doc, brand: {}, downloads: buildDownloads(doc) });
  for (const [name, body] of Object.entries(files)) {
    if (name.startsWith('assets/')) continue;
    for (const b of ['evil', 'display:none', '} body']) assert.ok(!body.includes(b), `${name} contains ${b}`);
  }
});
