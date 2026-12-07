import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseXml, serializeXml } from '../src/assets/svg-parse.js';
import { sanitizeSvg } from '../src/assets/svg-sanitize.js';
import { canonicalPath, collectShapes, parsePath, shapeToPath, shapesKey, flattenShapes, bboxOf } from '../src/assets/svg-path.js';
import { dedupeIcons, detectIconStyle, normalizeIcon, summarizeIconStyle, nameIcons } from '../src/assets/icon-set.js';
import { buildSprite, extractSymbol, slugify, uniqueName } from '../src/assets/svg-sprite.js';
import { monoSvg, fitViewBox, onBackgroundSvg, contentBox } from '../src/assets/svg-recolor.js';
import { svgTone } from '../src/assets/svg-tone.js';
import { imageInfo } from '../src/assets/image-info.js';

const svg = (inner, attrs = 'viewBox="0 0 24 24"') => `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${inner}</svg>`;

// ---- path normalisation ----

test('relative, absolute and spaced-out path data share one canonical form', () => {
  const a = canonicalPath('M20 6 9 17l-5-5');
  const b = canonicalPath('M 20.00 6.0 L 9 17 L 4 12');
  const c = canonicalPath('m20,6 -11,11 -5,-5');
  assert.equal(a, b);
  assert.equal(a, c);
  assert.equal(a, 'M20 6L9 17L4 12');
});

test('H, V, S and T become L, C and Q; precision is rounded', () => {
  assert.equal(canonicalPath('M0 0H10V10H0Z'), 'M0 0L10 0L10 10L0 10Z');
  assert.equal(canonicalPath('M0 0C1 1 2 2 3 3S5 5 6 6'), 'M0 0C1 1 2 2 3 3C4 4 5 5 6 6');
  assert.equal(canonicalPath('M0 0Q1 1 2 0T4 0'), 'M0 0Q1 1 2 0Q3 -1 4 0');
  assert.equal(canonicalPath('M0.001 0.004L1.2349 2'), 'M0 0L1.23 2');
});

test('arc flags written without separators parse', () => {
  const segs = parsePath('M0 0a8 8 0 01-11.32 0');
  assert.equal(segs[1].c, 'A');
  assert.equal(segs[1].large, 0);
  assert.equal(segs[1].sweep, 1);
  assert.equal(segs[1].x, -11.32);
});

test('bad path data stops at the error and keeps what came before; no moveto means nothing', () => {
  assert.equal(canonicalPath('M0 0L5 5L oops'), 'M0 0L5 5');
  assert.deepEqual(parsePath('L5 5'), []);
  assert.deepEqual(parsePath(''), []);
});

test('shapes become paths', () => {
  assert.equal(shapeToPath({ tag: 'line', attrs: { x1: 1, y1: 2, x2: 3, y2: 4 } }), 'M1 2L3 4');
  assert.equal(shapeToPath({ tag: 'polygon', attrs: { points: '0,0 4,0 4,4' } }), 'M0 0L4 0L4 4Z');
  assert.equal(shapeToPath({ tag: 'rect', attrs: { width: 4, height: 2 } }), 'M0 0H4V2H0Z');
  assert.match(shapeToPath({ tag: 'circle', attrs: { cx: 5, cy: 5, r: 2 } }), /^M3 5A2 2 0 1 0 7 5A2 2 0 1 0 3 5Z$/);
  assert.equal(shapeToPath({ tag: 'circle', attrs: { r: 0 } }), null);
});

test('transforms are applied to flattened geometry', () => {
  const tree = parseXml(svg('<g transform="translate(10 20) scale(2)"><path d="M0 0L5 0L5 5"/></g>'));
  const box = bboxOf(flattenShapes(collectShapes(tree)));
  assert.deepEqual([box.x, box.y, box.w, box.h], [10, 20, 10, 10]);
});

test('a shape that paints nothing (an icon set bounding box) is not an icon shape', () => {
  const tree = parseXml(svg('<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l5 5l10-10"/>', 'viewBox="0 0 24 24" fill="none" stroke="currentColor"'));
  assert.equal(collectShapes(tree).length, 1);
});

test('class based fills from a <style> block are honoured', () => {
  const tree = parseXml(svg('<style>.a{fill:#ff0000}.b{fill:none;stroke:#00f}</style><path class="a" d="M0 0h4v4z"/><path class="b" d="M0 0h4"/>'));
  const shapes = collectShapes(tree);
  assert.equal(shapes[0].fill, '#ff0000');
  assert.equal(shapes[1].fill, 'none');
  assert.equal(shapes[1].stroke, '#00f');
});

// ---- sanitiser ----

test('sanitiser removes scripts, handlers, external references and metadata', () => {
  const dirty = `<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x "boom">]>
    <svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://x" onload="alert(1)" viewBox="0 0 10 10">
      <metadata>junk</metadata>
      <script>alert(2)</script>
      <foreignObject><div>hi</div></foreignObject>
      <image href="https://evil.test/a.png"/>
      <a href="javascript:alert(3)"><path onclick="alert(4)" inkscape:label="x" data-x="1" fill="url(https://evil.test/x#g)" d="M0 0h5v5z"/></a>
      <use href="https://evil.test/s.svg#x"/>
      <path style="fill:red;background:url(https://evil.test/b.png);behavior:url(x.htc)" d="M1 1h2"/>
      <style>@import url(https://evil.test/x.css); .a{fill:url(https://evil.test/y)} .ok{fill:#fff}</style>
    </svg>`;
  const r = sanitizeSvg(dirty);
  assert.equal(r.ok, true);
  assert.doesNotMatch(r.svg, /script|onload|onclick|javascript|evil\.test|foreignObject|metadata|inkscape|data-x|<image|ENTITY|@import|behavior/i);
  assert.match(r.svg, /<path[^>]*d="M0 0h5v5z"/);
  // A style attribute or sheet with one bad part is dropped whole, not edited.
  assert.doesNotMatch(r.svg, /fill:red|\.ok\{fill:#fff\}|<style/);
  assert.ok(r.removed > 0);
});

test('sanitiser: markup and CSS escapes inside <style> cannot survive', () => {
  // An <img onerror> in an inline <svg>'s style breaks out into HTML; a <script>
  // in it is an element once the file is parsed as XML.
  const r = sanitizeSvg(svg('<style>.a{fill:red}<img src=x onerror=alert(1)><script>alert(2)</script></style><path class="a" d="M0 0h4v4z"/>'));
  assert.equal(r.ok, true);
  assert.doesNotMatch(r.svg, /<img|<script|<style|onerror/i);

  // A clean sheet stays, escaped as XML text, with no element under <style>.
  const ok = sanitizeSvg(svg('<style>.b>.c{fill:#fff}.d{fill:url(#g)}</style><path class="c" d="M0 0h4v4z"/>'));
  assert.match(ok.svg, /\.b&gt;\.c\{fill:#fff\}\.d\{fill:url\(#g\)\}/);
  const style = parseXml(ok.svg).children.find((c) => c.tag === 'style');
  assert.ok(style.children.every((c) => c.text !== undefined));

  // \75rl( is url( and @im\port is @import to a CSS parser.
  const esc = sanitizeSvg(svg('<style>@im\\port "//evil.test/x.css";.a{background:\\75rl(//evil.test/y)}</style><path d="M0 0h4" style="background:\\75rl(//evil.test/z)" fill="\\75rl(//evil.test/w)"/>'));
  assert.equal(esc.ok, true);
  assert.doesNotMatch(esc.svg, /\\|@import|url\(|evil|style/i);
  assert.doesNotMatch(esc.svg, /fill="/);
});

test('sanitiser: nested and split payloads cannot rebuild themselves', () => {
  const payloads = [
    '@im@import;port "//evil.test/a.css";',
    '@im@import url(x);port url(//evil.test/b.css);',
    '.a{background:uurl(x)rl(//evil.test/c)}',
    '.a{background:url(#ok) url(//evil.test/d)}',
    '.a{fill:red;behavbehavior:ior:url(x.htc)}',
    '.a{width:exprexpression(1)ession(alert(1))}',
    '.a{background:image-set("//evil.test/e.png" 1x)}',
    '@font-@font-face{}face{src:url(//evil.test/f.woff)}',
    '.a{background:url( "#x" ) url("//evil.test/g")}',
  ];
  for (const css of payloads) {
    const sheet = sanitizeSvg(svg(`<style>${css}</style><path d="M0 0h4"/>`));
    assert.equal(sheet.ok, true, css);
    assert.doesNotMatch(sheet.svg, /<style|evil|@import|behavior|expression|image-set/i, css);
    const attr = sanitizeSvg(svg(`<path d="M0 0h4" style='${css.replace(/'/g, '')}'/>`));
    assert.doesNotMatch(attr.svg, /style=|evil|@import|behavior|expression/i, css);
  }
  for (const v of ['javajavascript:script:alert(1)', 'jav&#x61;script:alert(1)', 'url(javascript:x)', 'url(//evil.test/h)', 'url(#a)url(//evil.test/i)']) {
    const r = sanitizeSvg(svg(`<path d="M0 0h4" fill="${v}"/><use href="${v}"/>`));
    assert.doesNotMatch(r.svg, /javascript|evil|fill=|<use/i, v);
  }
  // Fragment references for gradients still work.
  const grad = sanitizeSvg(svg('<defs><linearGradient id="g-1"/></defs><path d="M0 0h4" fill="url(#g-1)" style="stroke:url(#g-1)"/>'));
  assert.match(grad.svg, /fill="url\(#g-1\)"/);
  assert.match(grad.svg, /style="stroke:url\(#g-1\)"/);
});

test('sanitiser keeps local references and rejects non-svg, empty and oversized input', () => {
  const ok = sanitizeSvg(svg('<defs><linearGradient id="g"><stop offset="0" stop-color="#000"/></linearGradient></defs><rect width="4" height="4" fill="url(#g)"/><use xlink:href="#g"/>'));
  assert.equal(ok.ok, true);
  assert.match(ok.svg, /url\(#g\)/);
  assert.match(ok.svg, /<linearGradient id="g"/);
  assert.equal(sanitizeSvg('<html><body/></html>').reason, 'not_svg');
  assert.equal(sanitizeSvg('').reason, 'empty');
  assert.equal(sanitizeSvg('<svg>' + 'x'.repeat(300 * 1024) + '</svg>').reason, 'too_big');
  assert.equal(sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><desc>nothing drawn</desc></svg>').reason, 'nothing_drawn');
});

test('the parser caps depth so a hostile file cannot exhaust it', () => {
  const deep = '<svg>' + '<g>'.repeat(200) + '<path d="M0 0h1"/>' + '</g>'.repeat(200) + '</svg>';
  assert.equal(parseXml(deep), null);
  assert.equal(sanitizeSvg(deep).ok, false);
});

test('serialise then parse is stable', () => {
  const r = sanitizeSvg(svg('<path d="M0 0h5v5z" fill="#fff"/><text>A &amp; B</text>'));
  assert.equal(serializeXml(parseXml(r.svg)), r.svg);
});

// ---- icon de-duplication ----

const check = (extra = '') => svg('<path d="M20 6 9 17l-5-5"/>', `viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}`);

test('the same icon written three ways is one icon with three uses', () => {
  const rawIcons = [
    { svg: check(), source: 'inline', rect: { w: 16, h: 16 } },
    { svg: svg('<path d="M20.00 6.0L9 17L4 12" />', 'viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'), source: 'inline', rect: { w: 20, h: 20 } },
    { svg: svg('<polyline points="20 6 9 17 4 12"/>', 'viewBox="0 0 24 24" fill="none" stroke="currentColor"'), source: 'sprite', rect: { w: 24, h: 24 } },
    { svg: svg('<circle cx="12" cy="12" r="5"/>'), source: 'inline' },
  ];
  const out = dedupeIcons(rawIcons);
  assert.equal(out.total, 4);
  assert.equal(out.unique, 2);
  assert.equal(out.icons[0].uses, 3);
  assert.deepEqual(out.icons[0].sizes, [16, 20, 24]);
  assert.deepEqual(out.icons[0].sources.sort(), ['inline', 'sprite']);
  assert.equal(out.icons[1].uses, 1);
});

test('dedupe skips unusable markup and respects the cap', () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ svg: svg(`<path d="M0 0h${i + 1}v${i + 1}z"/>`) }));
  const out = dedupeIcons([...many, { svg: 'not svg' }, { svg: '<svg xmlns="http://www.w3.org/2000/svg"/>' }], { max: 5 });
  assert.equal(out.icons.length, 5);
  assert.equal(out.unique, 12);
  assert.equal(out.dropped, 7);
  assert.equal(out.skipped, 2);
});

test('an icon keeps a viewBox and loses fixed width and height', () => {
  const n = normalizeIcon({ svg: svg('<path d="M2 2h10v10z"/>', 'width="40" height="40" viewBox="0 0 24 24"') });
  assert.match(n.svg, /viewBox="0 0 24 24"/);
  assert.doesNotMatch(n.svg, /\swidth=|\sheight=/);
  const noVb = normalizeIcon({ svg: svg('<path d="M2 2h10v10z"/>', 'width="40" height="40"') });
  assert.deepEqual(noVb.viewBox, [0, 0, 40, 40]);
  const fitted = normalizeIcon({ svg: '<svg xmlns="http://www.w3.org/2000/svg"><path d="M2 2h10v10z"/></svg>' });
  assert.deepEqual(fitted.viewBox, [2, 2, 10, 10]);
});

// ---- icon style ----

test('style: stroke icons report width at a 24 grid, caps and corners', () => {
  const n = normalizeIcon({ svg: svg('<path d="M3 3h10v10"/>', 'viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.33" stroke-linecap="round" stroke-linejoin="round"') });
  assert.equal(n.style.mode, 'stroke');
  assert.equal(n.style.strokeWidth, 1.33);
  assert.equal(n.style.strokeWidth24, 2);
  assert.equal(n.style.corner, 'rounded');
  assert.equal(n.style.grid, 16);
});

test('style: fill icons, square caps, and non-standard viewBoxes', () => {
  const solid = normalizeIcon({ svg: svg('<path d="M0 0h10v10H0z"/>', 'viewBox="0 0 20 20"') });
  assert.equal(solid.style.mode, 'fill');
  assert.equal(solid.style.strokeWidth, null);
  assert.equal(solid.style.corner, 'sharp');
  assert.equal(solid.style.grid, 20);
  const sharp = normalizeIcon({ svg: svg('<path d="M3 3h10v10"/>', 'viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="butt" stroke-linejoin="miter"') });
  assert.equal(sharp.style.corner, 'sharp');
  const odd = normalizeIcon({ svg: svg('<path d="M3 3h10v10"/>', 'viewBox="0 0 17 11"') });
  assert.equal(odd.style.grid, null);
  assert.equal(odd.style.square, false);
  const round = normalizeIcon({ svg: svg('<path d="M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z"/>') });
  assert.equal(round.style.corner, 'rounded');
});

test('style summary: dominant mode, 24-grid stroke width and a sentence', () => {
  const mk = (sw, vb = 24) => normalizeIcon({ svg: svg('<path d="M3 3h10v10"/>', `viewBox="0 0 ${vb} ${vb}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`) });
  const icons = [mk(1.5), mk(1.5), mk(2)].map((n, i) => ({ id: `i${i}`, style: n.style }));
  const s = summarizeIconStyle(icons);
  assert.equal(s.mode, 'stroke');
  assert.equal(s.strokeWidth24, 1.5);
  assert.equal(s.grid, 24);
  assert.match(s.guidance, /Outline \(stroke\) icons, 1\.5px stroke at a 24px grid, round caps and joins/);
  assert.equal(summarizeIconStyle([]).count, 0);
});

test('style detection works from shapes directly', () => {
  const style = detectIconStyle([{ d: 'M0 0L5 5', fill: 'none', stroke: '#000', strokeWidth: 2, linecap: 'round', linejoin: 'round' }], [0, 0, 24, 24]);
  assert.equal(style.mode, 'stroke');
  assert.equal(style.strokeWidth24, 2);
});

test('icons are named from an exact library match, else the page hint, else a hash', () => {
  const icons = [
    { id: 'a', hint: 'ignored', hash: 'aaaa1111' },
    { id: 'b', hint: 'Shopping cart', hash: 'bbbb2222' },
    { id: 'c', hint: '', hash: 'cccc3333' },
    { id: 'd', hint: 'shopping cart', hash: 'dddd4444' },
  ];
  const names = nameIcons(icons, new Map([['a', { tier: 'exact', name: 'arrow-right' }]]));
  assert.deepEqual(names, ['arrow-right', 'shopping-cart', 'icon-cccc3333', 'shopping-cart-2']);
});

// ---- sprite ----

test('sprite: one symbol per icon, unique names, ids kept apart', () => {
  const g = (id) => svg(`<defs><linearGradient id="g"><stop offset="0" stop-color="#${id}"/></linearGradient></defs><rect width="4" height="4" fill="url(#g)"/>`);
  const { sprite, names } = buildSprite([{ name: 'Home', svg: g('111') }, { name: 'Home', svg: g('222') }, { name: '', svg: check() }]);
  assert.deepEqual(names, ['home', 'home-2', 'icon-3']);
  assert.match(sprite, /<symbol id="home" viewBox="0 0 24 24">/);
  assert.match(sprite, /id="home--g"/);
  assert.match(sprite, /fill="url\(#home-2--g\)"/);
  assert.match(sprite, /stroke-width="2"/);
  assert.equal(parseXml(sprite).children.length, 3);
});

test('extractSymbol pulls one icon out of a sprite file and carries the host paint', () => {
  const sheet = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="a" viewBox="0 0 16 16"><path d="M0 0h8v8z"/></symbol><symbol id="b" viewBox="0 0 24 24"><path d="M1 1h2"/></symbol></svg>';
  const out = extractSymbol(sheet, 'a', { fill: 'currentColor' });
  assert.match(out, /viewBox="0 0 16 16"/);
  assert.match(out, /fill="currentColor"/);
  assert.match(out, /d="M0 0h8v8z"/);
  assert.doesNotMatch(out, /M1 1h2/);
  assert.equal(extractSymbol(sheet, 'zzz'), null);
  assert.equal(extractSymbol('nope', 'a'), null);
});

test('slugify and uniqueName', () => {
  assert.equal(slugify('  Arrow → Right! '), 'arrow-right');
  assert.equal(slugify('', 'x'), 'x');
  const taken = new Set(['a']);
  assert.equal(uniqueName('a', taken), 'a-2');
  assert.equal(uniqueName('a', taken), 'a-3');
});

// ---- recolour and fit ----

test('monoSvg paints everything one colour and leaves none alone', () => {
  const r = sanitizeSvg(svg('<style>.a{fill:#f00}</style><path class="a" d="M0 0h4v4z"/><path fill="#0f0" stroke="none" d="M5 5h2" style="fill:blue;stroke:none"/><circle fill="url(#g)" r="2"/>'));
  const out = monoSvg(r.root, '#000000');
  assert.doesNotMatch(out, /#f00|#0f0|blue/);
  assert.match(out, /stroke="none"/);
  assert.match(out, /\.a\{fill:#000000\}/);
  assert.match(out, /style="fill:#000000;stroke:none"/);
  assert.match(out, /<svg[^>]* fill="#000000"/);
});

test('fitViewBox tightens the view to the drawing', () => {
  const r = sanitizeSvg(svg('<path d="M10 10h20v8z"/>', 'viewBox="0 0 100 100" width="100" height="100"'));
  const fit = fitViewBox(r.root);
  assert.deepEqual(fit.viewBox, [10, 10, 20, 8]);
  assert.doesNotMatch(fit.svg, /\swidth=/);
  const padded = fitViewBox(r.root, { margin: 0.1 });
  assert.deepEqual(padded.viewBox, [8, 8, 24, 12]);
  // Strokes add half their width on each side.
  const stroked = sanitizeSvg(svg('<path d="M10 10h20" fill="none" stroke="#000" stroke-width="4" stroke-linejoin="round"/>', 'viewBox="0 0 100 100"'));
  const b = contentBox(stroked.root);
  assert.equal(b.y, 8);
  assert.equal(b.h, 4);
});

test('onBackgroundSvg sits the logo on a plate with the clear space around it', () => {
  const r = sanitizeSvg(svg('<path d="M0 0h20v10z"/>', 'viewBox="0 0 20 10"'));
  const out = onBackgroundSvg(r.svg, [0, 0, 20, 10], { color: '#6c47ff', padding: 5 });
  assert.match(out, /viewBox="0 0 30 20"/);
  assert.match(out, /<rect width="100%" height="100%" fill="#6c47ff"\/>/);
  assert.match(out, /<svg[^>]* x="5" y="5" width="20" height="10" viewBox="0 0 20 10">/);
});

test('tone: light marks, dark marks, colour and adaptive', () => {
  const tone = (inner, attrs) => svgTone(sanitizeSvg(svg(inner, attrs)).root).tone;
  assert.equal(tone('<path fill="#ffffff" d="M0 0h10v10z"/>'), 'light');
  assert.equal(tone('<path fill="#111" d="M0 0h10v10z"/>'), 'dark');
  assert.equal(tone('<path fill="#6c47ff" d="M0 0h10v10z"/>'), 'colour');
  assert.equal(tone('<path fill="currentColor" d="M0 0h10v10z"/>'), 'adaptive');
  assert.equal(tone('<rect width="20" height="20" fill="#6c47ff"/><path fill="#fff" d="M0 0h2v2z"/>'), 'colour');
});

// ---- image bytes ----

test('imageInfo reads type and size from the first bytes', () => {
  const png = Buffer.alloc(32);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png);
  png.writeUInt32BE(1200, 16);
  png.writeUInt32BE(630, 20);
  assert.deepEqual(imageInfo(png), { type: 'image/png', ext: 'png', width: 1200, height: 630 });
  const ico = Buffer.from([0, 0, 1, 0, 2, 0, 16, 16, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 0, 0, 0, 0, 32, 32, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(imageInfo(ico), { type: 'image/x-icon', ext: 'ico', width: 32, height: 32 });
  assert.deepEqual(imageInfo(Buffer.from(svg('<path d="M0 0h1"/>', 'viewBox="0 0 48 24"'))), { type: 'image/svg+xml', ext: 'svg', width: 48, height: 24 });
  assert.equal(imageInfo(Buffer.from('<html><body>not an image at all</body></html>')), null);
  assert.equal(imageInfo(Buffer.alloc(4)), null);
});
