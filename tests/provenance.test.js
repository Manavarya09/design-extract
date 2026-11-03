import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { launchChromium } from '../src/browser.js';
import {
  specificityOf, compareSpecificity, stripImportant, declaredIn, candidatesAt, pickWinner, explainProperty,
  resolveVarChain, locateRange, tokensFromDesign, mergeExplanations, applySourceMaps, captureProvenance, findDeclaration, explanationAgrees,
} from '../src/deep/provenance.js';
import {
  decodeVlq, parseSourceMap, originalPositionFor, resolveMapUrl, readDataUrlMap,
} from '../src/deep/sourcemap.js';

// ---- specificity ----

test('specificity counts ids, classes and types the way the cascade does', () => {
  assert.deepEqual(specificityOf('.btn'), [0, 1, 0]);
  assert.deepEqual(specificityOf('button'), [0, 0, 1]);
  assert.deepEqual(specificityOf('#b.btn'), [1, 1, 0]);
  assert.deepEqual(specificityOf('button.btn:hover'), [0, 2, 1]);
  assert.deepEqual(specificityOf('a[href^="http"]::after'), [0, 1, 2]);
  assert.deepEqual(specificityOf('.card .btn > span'), [0, 2, 1]);
  assert.deepEqual(specificityOf(':where(.a, #b) .c'), [0, 1, 0]);
  assert.deepEqual(specificityOf(':is(.a, #b) .c'), [1, 1, 0]);
  assert.deepEqual(specificityOf(':not(.a) p'), [0, 1, 1]);
  assert.deepEqual(specificityOf('*'), [0, 0, 0]);
  assert.deepEqual(specificityOf('[data-x="#not-an-id .nor-class"]'), [0, 1, 0]);
  assert.ok(compareSpecificity([1, 0, 0], [0, 9, 9]) > 0);
  assert.equal(compareSpecificity([0, 1, 0], [0, 1, 0]), 0);
});

test('!important is split from the value', () => {
  assert.deepEqual(stripImportant('green !important'), { value: 'green', important: true });
  assert.deepEqual(stripImportant('#fff'), { value: '#fff', important: false });
  assert.deepEqual(stripImportant('red!important'), { value: 'red', important: true });
});

// ---- var() chains ----

const vars = (table) => (name) => (table[name] ? { value: table[name], source: { name } } : null);

test('a var chain is followed to the end: --btn-bg -> --color-primary -> #533afd', () => {
  const r = resolveVarChain('var(--btn-bg)', vars({ '--btn-bg': 'var(--color-primary)', '--color-primary': '#533afd' }));
  assert.deepEqual(r.chain, ['--btn-bg', '--color-primary']);
  assert.equal(r.value, '#533afd');
  assert.equal(r.display, '--btn-bg → --color-primary → #533afd');
  assert.equal(r.complete, true);
  assert.deepEqual(r.steps.map((s) => s.name), ['--btn-bg', '--color-primary']);
  assert.equal(r.steps[0].declared, 'var(--color-primary)');
});

test('a fallback is used and reported when the variable is not set', () => {
  const r = resolveVarChain('var(--missing, #f3f1ff)', vars({}));
  assert.equal(r.value, '#f3f1ff');
  assert.equal(r.fallbackUsed, true);
  assert.deepEqual(r.unresolved, ['--missing']);
  assert.deepEqual(r.chain, []);
  // A fallback that is itself a variable is followed.
  const nested = resolveVarChain('var(--a, var(--b))', vars({ '--b': '4px' }));
  assert.equal(nested.value, '4px');
  assert.deepEqual(nested.chain, ['--b']);
});

test('a variable that is not set and has no fallback is unresolved, not invented', () => {
  const r = resolveVarChain('var(--nope)', vars({}));
  assert.equal(r.complete, false);
  assert.deepEqual(r.unresolved, ['--nope']);
  assert.equal(r.value, '');
});

test('cycles stop instead of looping', () => {
  const r = resolveVarChain('var(--a)', vars({ '--a': 'var(--b)', '--b': 'var(--a)' }));
  assert.equal(r.cycle, true);
  assert.equal(r.complete, false);
  assert.ok(r.chain.length <= 3);
});

test('several variables in one value each get a chain', () => {
  const r = resolveVarChain('1px solid var(--line)', vars({ '--line': 'var(--grey-3)', '--grey-3': '#ddd' }));
  assert.equal(r.value, '1px solid #ddd');
  assert.deepEqual(r.chains, [['--line', '--grey-3']]);
  const two = resolveVarChain('var(--x) var(--y)', vars({ '--x': '1px', '--y': '2px' }));
  assert.equal(two.value, '1px 2px');
  assert.deepEqual(two.chains, [['--x'], ['--y']]);
  assert.equal(resolveVarChain('#fff', vars({})).chain.length, 0);
});

test('a runaway chain is cut at the depth cap', () => {
  const table = {};
  for (let i = 0; i < 40; i++) table[`--v${i}`] = `var(--v${i + 1})`;
  const r = resolveVarChain('var(--v0)', vars(table), { maxDepth: 5 });
  assert.ok(r.chain.length <= 6);
  assert.equal(r.complete, false);
});

// ---- the cascade, from CDP-shaped data ----

let sheetCounter = 0;
const rule = (selector, decls, over = {}) => ({
  matchingSelectors: [0],
  rule: {
    origin: over.origin || 'regular',
    selectorList: { text: selector, selectors: [{ text: selector }] },
    style: {
      styleSheetId: over.sheet || 's1',
      cssProperties: Object.entries(decls).map(([name, value], i) => ({ name, value, important: /!important/.test(value), range: { startLine: over.line ?? sheetCounter++, startColumn: i * 10, endLine: 0, endColumn: 0 } })),
    },
    layers: over.layer ? [{ text: over.layer }] : [],
    media: over.media ? [{ text: over.media }] : [],
  },
});

test('the last rule wins, ties go to later source, and the others say why they lost', () => {
  const matched = {
    matchedCSSRules: [
      rule('button', { background: '#eee' }, { line: 1 }),
      rule('.btn', { background: '#ccc' }, { line: 2 }),
      rule('.btn', { background: 'var(--btn-bg)' }, { line: 3 }),
    ],
  };
  const c = candidatesAt('background', matched);
  const pick = pickWinner(c);
  assert.equal(pick.winner.declared, 'var(--btn-bg)');
  const reasons = Object.fromEntries(pick.overridden.map((o) => [o.selector + o.declared, o.reason]));
  assert.match(reasons['button#eee'], /^lower specificity \(0,0,1\) against \(0,1,0\)$/);
  assert.equal(reasons['.btn#ccc'], 'earlier in the source');
});

test('!important beats a more specific rule and an inline style', () => {
  const matched = {
    inlineStyle: { styleSheetId: 's1', cssProperties: [{ name: 'color', value: 'blue', range: { startLine: 0, startColumn: 0, endLine: 0, endColumn: 0 } }] },
    matchedCSSRules: [rule('.note', { color: 'green !important' }, { line: 4 }), rule('#n.note', { color: 'red' }, { line: 5 })],
  };
  const pick = pickWinner(candidatesAt('color', matched));
  assert.equal(pick.winner.declared, 'green');
  assert.equal(pick.winner.important, true);
  assert.deepEqual(pick.overridden.map((o) => o.reason).sort(), ['not !important', 'not !important']);
});

test('an inline style beats rules, and an unlayered rule beats a layered one', () => {
  const inline = {
    inlineStyle: { cssProperties: [{ name: 'color', value: 'blue', range: { startLine: 0, startColumn: 0, endLine: 0, endColumn: 0 } }] },
    matchedCSSRules: [rule('#x', { color: 'red' }, { line: 1 })],
  };
  const a = pickWinner(candidatesAt('color', inline));
  assert.equal(a.winner.declared, 'blue');
  assert.equal(a.overridden[0].reason, 'inline style');
  const layered = { matchedCSSRules: [rule('.a', { color: 'red' }, { layer: 'base', line: 1 }), rule('.a', { color: 'green' }, { line: 2 })] };
  const b = pickWinner(candidatesAt('color', layered));
  assert.equal(b.winner.declared, 'green');
  assert.equal(b.overridden[0].reason, 'cascade layer order');
  // Important reverses it: the layered rule beats the unlayered one.
  const flipped = { matchedCSSRules: [rule('.a', { color: 'red !important' }, { layer: 'base', line: 1 }), rule('.a', { color: 'green !important' }, { line: 2 })] };
  assert.equal(pickWinner(candidatesAt('color', flipped)).winner.declared, 'red');
});

test('shorthands count for their longhands, and user-agent rules never win over author rules', () => {
  const m = { matchedCSSRules: [rule('button', { 'background-color': 'buttonface' }, { origin: 'user-agent' }), rule('.x', { background: '#123456' }, { line: 7 })] };
  m.matchedCSSRules[0].rule.style.cssProperties[0].range = undefined;
  const d = declaredIn(m.matchedCSSRules[1].rule.style, 'background-color');
  assert.equal(d.value, '#123456');
  assert.equal(d.fromShorthand, 'background');
  assert.equal(pickWinner(candidatesAt('background-color', m)).winner.declared, '#123456');
  const radius = declaredIn(rule('.r', { 'border-radius': '8px' }).rule.style, 'border-top-left-radius');
  assert.equal(radius.value, '8px');
});

test('explainProperty ties the winner, its var chain and the overridden rules together', () => {
  const matched = {
    matchedCSSRules: [
      rule('button', { background: '#eee' }, { line: 1 }),
      rule('.btn', { background: 'var(--btn-bg)' }, { line: 3, media: '(min-width: 600px)' }),
    ],
    inherited: [
      { matchedCSSRules: [rule('body', { color: '#111' }, { line: 9 })] },
      { matchedCSSRules: [rule(':root', { '--btn-bg': 'var(--color-primary)', '--color-primary': '#533afd' }, { line: 0 })] },
    ],
  };
  const locate = (sheet, range) => ({ url: `https://x.test/${sheet}.css`, line: range.startLine + 1, column: range.startColumn + 1 });
  const ex = explainProperty('background-color', matched, { locate });
  assert.equal(ex.declared, 'var(--btn-bg)');
  assert.equal(ex.winner.selector, '.btn');
  assert.equal(ex.winner.media, '(min-width: 600px)');
  assert.equal(ex.winner.file.line, 4);
  assert.equal(ex.chain.display, '--btn-bg → --color-primary → #533afd');
  assert.equal(ex.chain.steps[1].source.file.line, 1);
  assert.equal(ex.overridden[0].selector, 'button');
  assert.equal(ex.inheritedLevel, 0);
  // A text colour with no rule on the node comes from an ancestor.
  const inherited = explainProperty('color', matched, { locate });
  assert.equal(inherited.winner.selector, 'body');
  assert.equal(inherited.inheritedLevel, 1);
  // A property that does not inherit does not walk up.
  assert.equal(explainProperty('border-top-left-radius', matched, { locate }), null);
});

// github.com: `.Product[data-rounded-corners] { --product-border-radius: unset }`
// with `border-radius: var(--product-border-radius, 6px)`. The chain read
// "--product-border-radius → unset"; the value is the 6px fallback.
test('CSS-wide keywords on custom properties defer to the parent or the fallback', () => {
  const matched = {
    matchedCSSRules: [
      rule('.product', { 'border-top-left-radius': 'var(--product-border-radius, 6px)', '--product-border-radius': 'unset', '--tone': 'inherit' }, { line: 2 }),
    ],
    inherited: [
      { matchedCSSRules: [rule('.page', { '--tone': '#0f7a52', color: 'inherit' }, { line: 5 })] },
      { matchedCSSRules: [rule('body', { color: '#111' }, { line: 9 })] },
    ],
  };
  const radius = explainProperty('border-top-left-radius', matched);
  assert.equal(radius.chain.value, '6px');
  assert.equal(radius.chain.fallbackUsed, true);
  assert.deepEqual(radius.chain.unresolved, ['--product-border-radius']);
  const tone = explainProperty('background-color', { matchedCSSRules: [rule('.chip', { 'background-color': 'var(--tone)', '--tone': 'inherit' }, { line: 1 })], inherited: matched.inherited });
  assert.equal(tone.chain.display, '--tone → #0f7a52');
  // `color: inherit` on .page hands it on to body.
  const color = explainProperty('color', { matchedCSSRules: [], inherited: matched.inherited });
  assert.equal(color.winner.selector, 'body');
});

// gov.uk: a node set in Arial was explained by an ancestor's "GDS Transport"
// rule. An explanation that resolves to something else is dropped.
test('explanationAgrees drops a winner that resolves to a different value', () => {
  assert.equal(explanationAgrees({ kind: 'font', key: 'arial' }, { declared: '"GDS Transport",arial,sans-serif' }), false);
  assert.equal(explanationAgrees({ kind: 'font', key: 'gds transport' }, { declared: '"GDS Transport",arial,sans-serif' }), true);
  assert.equal(explanationAgrees({ kind: 'color', key: '29,112,184' }, { declared: 'var(--brand)', chain: { value: '#1d70b8' } }), true);
  assert.equal(explanationAgrees({ kind: 'color', key: '0,0,0' }, { declared: '#fff' }), false);
  // Nothing to compare: kept.
  assert.equal(explanationAgrees({ kind: 'color', key: '0,0,0' }, { declared: 'currentColor' }), true);
  assert.equal(explanationAgrees({ kind: 'radius', key: '8px' }, { declared: '.5rem' }), true);
});

// A gov.uk-style minified sheet, for rules Chromium kept no range for.
test('findDeclaration finds a rule in minified text by selector, property and value', () => {
  const css = '.govuk-link{color:#000}.govuk-link:link{color:var(--govuk-link-colour, #1a65a6)}\n.x .govuk-body{color:red}.govuk-body{margin:0;color:var(--govuk-text-colour,#0b0c0c)}';
  assert.deepEqual(findDeclaration(css, { selector: '.govuk-link:link', prop: 'color', declared: 'var(--govuk-link-colour, #1a65a6)' }), { startLine: 0, startColumn: 40 });
  // Not the longer selector that ends the same, and spaces in the value do not matter.
  assert.deepEqual(findDeclaration(css, { selector: '.govuk-body', prop: 'color', declared: 'var(--govuk-text-colour, #0b0c0c)' }), { startLine: 1, startColumn: 46 });
  assert.equal(findDeclaration(css, { selector: '.nope', prop: 'color', declared: 'x' }), null);
});

test('mergeExplanations takes the winner most nodes agree on and lists the others', () => {
  const ex = (selector, line) => ({ declared: 'x', winner: { selector, file: { url: 'a.css', line }, declared: 'x' }, chain: null, overridden: [], inheritedLevel: 0 });
  const merged = mergeExplanations({ id: 'colors.primary', kind: 'color', role: 'background', prop: 'background-color', display: '#533afd' }, [ex('.btn', 4), ex('.btn', 4), ex('.cta', 9)]);
  assert.equal(merged.winner.selector, '.btn');
  assert.equal(merged.nodes, 3);
  assert.deepEqual(merged.alsoFrom.map((a) => a.selector), ['.cta']);
});

test('token specs come from an extracted design, defensively', () => {
  const specs = tokensFromDesign({
    colors: { primary: { hex: '#533afd' }, secondary: '#1c1f3b', accent: null, backgrounds: ['#ffffff'], text: [{ hex: '#111111' }] },
    typography: { families: [{ name: 'Inter' }] },
    borders: { radii: [{ value: '0px' }, { value: '12px' }] },
    shadows: { values: [{ raw: '0 1px 2px rgba(0,0,0,.1)' }] },
  });
  assert.deepEqual(specs.map((s) => s.id), ['colors.primary', 'colors.secondary', 'colors.background', 'colors.text', 'typography.family', 'borders.radius', 'shadows.first']);
  assert.equal(specs.find((s) => s.id === 'borders.radius').value, '12px');
  assert.deepEqual(tokensFromDesign(null), []);
});

// ---- locations and source maps ----

test('an inline <style> reports the page and a document line; a linked sheet reports its URL', () => {
  const inline = locateRange({ isInline: true, sourceURL: '', startLine: 5, startColumn: 7 }, { startLine: 2, startColumn: 4 }, 'https://x.test/');
  assert.deepEqual({ url: inline.url, inline: inline.inline, line: inline.line, column: inline.column }, { url: 'https://x.test/', inline: true, line: 8, column: 5 });
  const first = locateRange({ isInline: true, sourceURL: '', startLine: 5, startColumn: 7 }, { startLine: 0, startColumn: 4 }, 'https://x.test/');
  assert.equal(first.column, 12);
  // Chrome names the document as the source of an inline <style>.
  const named = locateRange({ isInline: true, sourceURL: 'https://x.test/', startLine: 7, startColumn: 0 }, { startLine: 1, startColumn: 0 }, 'https://x.test/');
  assert.deepEqual({ inline: named.inline, line: named.line, url: named.url }, { inline: true, line: 9, url: 'https://x.test/' });
  const linked = locateRange({ sourceURL: 'https://x.test/app.css', startLine: 0, startColumn: 0 }, { startLine: 3, startColumn: 5 }, 'https://x.test/');
  assert.deepEqual({ url: linked.url, inline: linked.inline, line: linked.line, genLine: linked.genLine, genColumn: linked.genColumn }, { url: 'https://x.test/app.css', inline: false, line: 4, genLine: 3, genColumn: 5 });
  assert.equal(locateRange(null, { startLine: 0 }, 'x'), null);
});

// A small VLQ encoder so maps in the tests are built, not hand-typed.
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function vlq(n) {
  let v = n < 0 ? ((-n) << 1) | 1 : n << 1;
  let out = '';
  do {
    let digit = v & 31;
    v >>>= 5;
    if (v) digit |= 32;
    out += B64[digit];
  } while (v);
  return out;
}
const segment = (...fields) => fields.map(vlq).join('');

test('VLQ decodes signed numbers, including multi-digit ones', () => {
  assert.deepEqual(decodeVlq('AAgBC'), [0, 0, 16, 1]);
  assert.deepEqual(decodeVlq('D'), [-1]);
  assert.deepEqual(decodeVlq('wC'), [40]);
  for (const n of [0, 1, -1, 15, 16, -16, 31, 32, 1000, -1000, 123456]) assert.deepEqual(decodeVlq(vlq(n)), [n], String(n));
  assert.throws(() => decodeVlq('A$'));
});

test('a position in the served file maps to the original file and line', () => {
  // generated line 0 col 0 -> a.scss line 10; line 1 col 0 -> a.scss line 20, col 4; line 1 col 30 -> b.scss line 3
  const mappings = [segment(0, 0, 9, 0), `${segment(0, 0, 10, 4)},${segment(30, 1, -16, -4)}`].join(';');
  const map = parseSourceMap(JSON.stringify({ version: 3, sources: ['a.scss', 'b.scss'], names: [], mappings }));
  assert.deepEqual(originalPositionFor(map, 0, 12), { source: 'a.scss', line: 10, column: 0 });
  assert.deepEqual(originalPositionFor(map, 1, 0), { source: 'a.scss', line: 20, column: 4 });
  assert.deepEqual(originalPositionFor(map, 1, 29), { source: 'a.scss', line: 20, column: 4 });
  assert.deepEqual(originalPositionFor(map, 1, 30), { source: 'b.scss', line: 4, column: 0 });
  assert.equal(originalPositionFor(map, 5, 0), null);
  assert.equal(originalPositionFor(null, 0, 0), null);
});

test('sourceRoot is applied, unusable maps give null, and the XSSI prefix is stripped', () => {
  const m = parseSourceMap(JSON.stringify({ version: 3, sourceRoot: 'src', sources: ['x.scss', 'https://cdn.test/y.scss'], mappings: segment(0, 0, 0, 0) }));
  assert.deepEqual(m.sources, ['src/x.scss', 'https://cdn.test/y.scss']);
  assert.equal(parseSourceMap('not json'), null);
  assert.equal(parseSourceMap(JSON.stringify({ version: 2, sources: [], mappings: '' })), null);
  assert.equal(parseSourceMap(JSON.stringify({ version: 3, sections: [], sources: [], mappings: '' })), null);
  assert.ok(parseSourceMap(`)]}'\n${JSON.stringify({ version: 3, sources: ['a'], mappings: 'AAAA' })}`));
});

test('map URLs resolve against the stylesheet, and data URLs are read in place', () => {
  assert.equal(resolveMapUrl('app.css.map', 'https://x.test/assets/app.css', 'https://x.test/'), 'https://x.test/assets/app.css.map');
  assert.equal(resolveMapUrl('/m.map', '', 'https://x.test/a/b'), 'https://x.test/m.map');
  assert.equal(resolveMapUrl('', 'https://x.test/a.css', 'https://x.test/'), null);
  const json = JSON.stringify({ version: 3, sources: ['a'], mappings: 'AAAA' });
  assert.equal(readDataUrlMap(`data:application/json;base64,${Buffer.from(json).toString('base64')}`), json);
  assert.equal(readDataUrlMap(`data:application/json,${encodeURIComponent(json)}`), json);
  assert.equal(readDataUrlMap('https://x.test/a.map'), null);
});

test('applySourceMaps annotates only locations whose sheet has a map', () => {
  const map = parseSourceMap(JSON.stringify({ version: 3, sources: ['a.scss'], mappings: `;${segment(0, 0, 40, 2)}` }));
  const withMap = { sheetId: 's1', genLine: 1, genColumn: 5 };
  const without = { sheetId: 's2', genLine: 1, genColumn: 5 };
  assert.equal(applySourceMaps([withMap, without], new Map([['s1', map]])), 1);
  assert.deepEqual(withMap.original, { source: 'a.scss', line: 41, column: 3 });
  assert.equal(without.original, undefined);
});

// ---- browser (skipped when no Chromium is installed) ----

let server;
let url;
let canRun = false;
let hits = [];

const dir = (f) => readFileSync(new URL(`./fixtures/provenance/${f}`, import.meta.url));

before(async () => {
  try {
    const b = await launchChromium({ headless: true });
    await b.close();
    canRun = true;
  } catch { canRun = false; }
  // .btn's winning rule is on line 4 of app.css (zero-based line 3); the map sends it to scss/_button.scss line 41.
  const map = JSON.stringify({ version: 3, sources: ['scss/_button.scss'], names: [], mappings: `;;;${segment(0, 0, 40, 0)}` });
  server = http.createServer((req, res) => {
    hits.push(`${req.method} ${req.url}`);
    if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(dir('site.html')); return; }
    if (req.url === '/app.css') { res.writeHead(200, { 'content-type': 'text/css' }); res.end(dir('app.css')); return; }
    if (req.url === '/app.css.map') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(map); return; }
    res.writeHead(404); res.end('');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}/`;
});

after(() => { server?.close(); });

test('provenance finds the winning rule, the var chain, the overridden rules and the original line', { timeout: 90_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  hits = [];
  const r = await captureProvenance(url, {
    tokens: [
      { id: 'colors.primary', kind: 'color', value: '#533afd' },
      { id: 'colors.note', kind: 'color', value: '#008000' },
      { id: 'colors.panel', kind: 'color', value: '#f3f1ff' },
      { id: 'typography.family', kind: 'font', value: 'Inter' },
      { id: 'borders.radius', kind: 'radius', value: '12px' },
    ],
  });
  assert.deepEqual(r.errors, []);
  const by = Object.fromEntries(r.tokens.map((x) => [x.id, x]));

  const primary = by['colors.primary'];
  assert.equal(primary.value, '#533afd');
  assert.equal(primary.prop, 'background-color');
  assert.equal(primary.winner.selector, '.btn');
  assert.deepEqual(primary.winner.specificity, [0, 1, 0]);
  assert.equal(primary.declared, 'var(--btn-bg)');
  assert.ok(primary.winner.file.url.endsWith('/app.css'));
  assert.equal(primary.winner.file.line, 4);
  assert.equal(primary.winner.file.inline, false);
  assert.equal(primary.chain.display, '--btn-bg → --color-primary → #533afd');
  assert.equal(primary.chain.steps[1].source.selector, ':root');
  assert.equal(primary.chain.steps[1].source.file.line, 1);
  // The two rules it beat, with the reason for each.
  const lost = Object.fromEntries(primary.overridden.map((o) => [o.selector + '|' + o.declared, o]));
  assert.match(lost['button|#eee'].reason, /lower specificity/);
  assert.equal(lost['button|#eee'].file.line, 2);
  assert.equal(lost['.btn|#ccc'].reason, 'earlier in the source');
  assert.equal(lost['.btn|#ccc'].file.line, 3);
  // Source map: the minified line maps back to the stylesheet it came from.
  assert.deepEqual(primary.winner.file.original, { source: 'scss/_button.scss', line: 41, column: 1 });
  assert.equal(r.sheets.find((s) => s.url.endsWith('/app.css')).sourceMap, 'mapped');

  // !important beats the inline style.
  const note = by['colors.note'];
  assert.equal(note.winner.selector, '.note');
  assert.equal(note.winner.important, true);
  assert.equal(note.overridden[0].selector, 'style attribute');
  assert.equal(note.overridden[0].reason, 'not !important');

  // A fallback is reported rather than hidden.
  const panel = by['colors.panel'];
  assert.equal(panel.winner.selector, '.panel');
  assert.equal(panel.chain.fallbackUsed, true);
  assert.deepEqual(panel.chain.unresolved, ['--missing']);

  // A rule in the page's own <style> is located in the document, not a file.
  const font = by['typography.family'];
  assert.equal(font.winner.selector, 'body');
  assert.equal(font.winner.file.inline, true);
  assert.equal(font.winner.file.url, url);
  assert.equal(font.winner.file.line, 8);
  assert.equal(font.winner.file.original, undefined);

  // The radius comes through a variable too.
  assert.equal(by['borders.radius'].chain.chain[0], '--radius');
  assert.ok(hits.every((h) => h.startsWith('GET ')));
  assert.ok(r.usage.nodes <= 40);
});

// github.com under load spent the whole budget on tokens and read no source
// map. The token loop now stops early enough to leave time for the maps.
test('the token loop leaves the map reserve unspent', { timeout: 90_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  const r = await captureProvenance(url, { limits: { totalMs: 60_000, mapReserveMs: 59_999 } });
  assert.ok(r.errors.some((e) => e.stage === 'tokens' && e.error === 'time cap'), JSON.stringify(r.errors));
  assert.equal(r.tokens.length, 0);
});

test('without named tokens it ranks what the page uses', { timeout: 90_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  const r = await captureProvenance(url, {});
  assert.ok(r.tokens.length > 0 && r.tokens.length <= 14);
  assert.ok(r.tokens.every((x) => x.winner && x.winner.selector));
  assert.ok(r.tokens.some((x) => x.role === 'text'));
});

// Real sites behind the hosted guard (gov.uk, stripe.com) came back with no
// tokens at all: every request is intercepted, so Chromium kept no stylesheet
// text and a CSS agent switched on after the load saw rules without source
// ranges. A sheet answered by route.fulfill reproduces that deterministically.
test('provenance still locates rules when every request is intercepted', { timeout: 90_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  // A host that only exists inside the route, so nothing can fetch the sheet a second time.
  const r = await captureProvenance('http://provenance.test/', {
    tokens: [{ id: 'colors.primary', kind: 'color', value: '#533afd' }],
    beforeLoad: (page) => page.route('**/*', (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/') return route.fulfill({ contentType: 'text/html', body: dir('site.html').toString() });
      if (path === '/app.css') return route.fulfill({ contentType: 'text/css', body: dir('app.css').toString() });
      return route.abort();
    }),
  });
  const primary = r.tokens.find((x) => x.id === 'colors.primary');
  assert.ok(primary, 'the primary colour is explained');
  assert.equal(primary.winner.selector, '.btn');
  assert.equal(primary.winner.file.line, 4);
  assert.equal(primary.chain.display, '--btn-bg → --color-primary → #533afd');
});

// vercel.com and notion.so declare a source map and then refuse it (403, 404).
// The sheet note says so, so the page can tell a team what to change.
test('a declared map the server refuses is reported with the status', { timeout: 90_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  const srv = http.createServer((req, res) => {
    if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(dir('site.html')); return; }
    if (req.url === '/app.css') { res.writeHead(200, { 'content-type': 'text/css' }); res.end(dir('app.css')); return; }
    res.writeHead(403); res.end('');
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const r = await captureProvenance(`http://127.0.0.1:${srv.address().port}/`, { tokens: [{ id: 'colors.primary', kind: 'color', value: '#533afd' }] });
    const sheet = r.sheets.find((s) => s.url.endsWith('/app.css'));
    assert.equal(sheet.sourceMap, 'unavailable');
    assert.match(sheet.mapProblem, /answers 403/);
    assert.ok(sheet.mapUrl.endsWith('/app.css.map'));
  } finally { srv.close(); }
});

// bbc.co.uk sends visitors outside the UK to bbc.com by script, and airbnb.com
// hands them to their country's domain with a POST form on load. Both used to
// leave provenance on an error page with nothing to read.
test('a script redirect while loading is followed; a POST form on load does not go', { timeout: 120_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  const seen = [];
  const page = (extra) => dir('site.html').toString().replace('</body>', `${extra}</body>`);
  const srv = http.createServer((req, res) => {
    seen.push(`${req.method} ${req.url}`);
    if (req.method !== 'GET') { res.writeHead(200); res.end('posted'); return; }
    if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><script>location.replace("/international")</script>'); return; }
    if (req.url === '/international') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(dir('site.html')); return; }
    if (req.url === '/handoff') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(page('<form id="h" method="post" action="/domain_switch/handoff"></form><script>document.getElementById("h").submit()</script>')); return; }
    if (req.url === '/holding') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><body><div></div><script>fetch("/validate", { method: "POST" })</script></body>'); return; }
    if (req.url === '/app.css') { res.writeHead(200, { 'content-type': 'text/css' }); res.end(dir('app.css')); return; }
    res.writeHead(404); res.end('');
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    const moved = await captureProvenance(`${base}/`, { tokens: [{ id: 'colors.primary', kind: 'color', value: '#533afd' }] });
    assert.equal(moved.finalUrl, `${base}/international`);
    assert.equal(moved.tokens.find((x) => x.id === 'colors.primary')?.winner.selector, '.btn');
    const handoff = await captureProvenance(`${base}/handoff`, { tokens: [{ id: 'colors.primary', kind: 'color', value: '#533afd' }] });
    assert.equal(handoff.tokens.find((x) => x.id === 'colors.primary')?.winner.selector, '.btn');
    // A holding page that waits for a POST says why there is nothing to read.
    const holding = await captureProvenance(`${base}/holding`, {});
    assert.ok(holding.errors.some((e) => /rendered almost nothing/.test(e.error)), JSON.stringify(holding.errors));
    assert.ok(seen.every((h) => h.startsWith('GET ')), seen.join(', '));
  } finally { srv.close(); }
});

test('the request guard applies to provenance too', { timeout: 60_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  await assert.rejects(captureProvenance(url, { requestGuard: async () => false }));
});
