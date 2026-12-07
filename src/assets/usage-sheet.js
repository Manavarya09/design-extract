// The one-page logo usage sheet: a self-contained HTML file (inline SVG and
// data URIs, no scripts, no network) laid out as soft rounded cards.
//
// Everything that goes in is either a number we measured or markup that has
// already been through sanitizeSvg, and every text value is escaped, so the
// page is safe to open from a download and to show in a sandboxed frame.

import { escapeAttr, escapeText } from './svg-parse.js';

const e = escapeText;

// A logo as { svg } (sanitised markup) or { src } (a data: URI), at a pixel width.
function logoHtml(l, widthPx, style = '') {
  if (!l) return '';
  const w = Math.max(8, Math.round(widthPx));
  if (l.svg) return `<div class="lg" style="width:${w}px;${style}">${l.svg}</div>`;
  return `<div class="lg" style="width:${w}px;${style}"><img src="${escapeAttr(l.src)}" alt=""></div>`;
}

const px = (n) => `${Math.round(n * 10) / 10}px`;

function clearSpaceDiagram(logo, clear, maxWidth = 340) {
  const scale = Math.min(2, maxWidth / clear.padded.width);
  const u = clear.unit * scale;
  const w = logo.w * scale;
  const h = logo.h * scale;
  const W = clear.padded.width * scale;
  const H = clear.padded.height * scale;
  const tile = (style) => `<span class="x" style="width:${px(u)};height:${px(u)};${style}">x</span>`;
  return `<div class="cs" style="width:${px(W)};height:${px(H)}">
    <div class="cs-logo" style="left:${px(u)};top:${px(u)};width:${px(w)};height:${px(h)}">${logoHtml(logo.mark, w)}</div>
    ${tile(`left:${px(u + w / 2 - u / 2)};top:0`)}
    ${tile(`left:${px(u + w / 2 - u / 2)};bottom:0`)}
    ${tile(`top:${px(u + h / 2 - u / 2)};left:0`)}
    ${tile(`top:${px(u + h / 2 - u / 2)};right:0`)}
  </div>`;
}

const DONTS = [
  ['Stretch or squash it', 'transform:scaleX(1.6) scaleY(.7)'],
  ['Rotate or tilt it', 'transform:rotate(-14deg)'],
  ['Change its colours', 'filter:hue-rotate(150deg) saturate(2.2)'],
  ['Add shadows or effects', 'filter:drop-shadow(4px 5px 3px rgba(0,0,0,.55))'],
  ['Crop it', 'clip-path:inset(0 52% 0 0)'],
  ['Put it on a busy background', 'opacity:.9'],
];

/**
 * data: {
 *   host, generatedAt (ISO), brand: { hex, ink, source },
 *   logo: { mark: {svg|src}, w, h }          page-pixel size
 *   mono: { black: {svg|src}|null, white: {svg|src}|null },
 *   onBrand: {svg|src}|null, dark: {svg|src}|null,
 *   clear: computeClearSpace(...), judged: judgeObserved(...)|null,
 *   minSize: { width, height, basis },
 *   files: [{ name, note }], notes: [string], traced: boolean
 * }
 */
export function buildUsageSheet(data) {
  const { host, brand, logo, mono = {}, clear, judged, minSize, files = [], notes = [] } = data;
  const when = data.generatedAt ? new Date(data.generatedAt).toISOString().slice(0, 10) : '';
  const markW = Math.min(260, Math.max(90, logo.w));
  const tiles = [
    { label: 'Primary', bg: '#ffffff', logo: logo.mark },
    { label: 'One colour, black', bg: '#eceaf6', logo: mono.black },
    { label: 'Reversed, on dark', bg: '#16182f', logo: data.dark || mono.white, note: data.dark ? 'The site\'s own dark version' : null },
    { label: 'On the brand colour', bg: brand.hex, logo: data.onBrand || mono.white, plate: !!data.onBrand },
  ].filter((t) => t.logo);

  const observedLine = !judged || judged.honoured === null
    ? 'The live page leaves open space on every side, so no neighbouring content was close enough to measure.'
    : judged.honoured
      ? `The live page keeps to it: the nearest content sits ${Math.round(judged.observed.min)}px away (${judged.ratio}x).`
      : `The live page is tighter than this rule: the nearest content sits ${Math.round(judged.observed.min)}px away (${judged.ratio}x).`;

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>Logo usage sheet, ${e(host)}</title>
<style>
:root{--navy:#1b1d3a;--ink:#1c1f3b;--ink2:#4a4e6a;--bg:#f4f3fa;--card:#fff;--purple:#ece2fc;--purple-ink:#6d3fc4;--lime:#d4f56b;--line:rgba(28,31,59,.12)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 -apple-system,'Segoe UI',system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{max-width:900px;margin:0 auto;padding:28px 20px 40px}
h1{margin:0;font-size:30px;letter-spacing:-.03em;line-height:1.1}h1 b{font-weight:800}
h2{margin:0 0 4px;font-size:15px;letter-spacing:-.01em}
p{margin:0}.sub{margin-top:6px;color:var(--ink2);font-size:14px}
.grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px;margin-top:20px}
.card{background:var(--card);border-radius:22px;padding:20px;min-width:0}
.c12{grid-column:span 12}.c7{grid-column:span 7}.c5{grid-column:span 5}.c6{grid-column:span 6}.c4{grid-column:span 4}.c3{grid-column:span 3}
.purple{background:var(--purple)}.lime{background:var(--lime)}.navy{background:var(--navy);color:#fff}.navy .sub,.navy p{color:#cfd2ee}
.tag{display:inline-block;margin-bottom:10px;padding:3px 10px;border-radius:999px;background:var(--navy);color:#fff;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.lime .tag,.purple .tag{background:var(--navy)}
.lg{display:block;max-width:100%}.lg svg,.lg img{display:block;width:100%;height:auto}
.stage{display:grid;place-items:center;min-height:150px;border-radius:16px;padding:18px;overflow:hidden}
.cs{position:relative;margin:6px auto 0;border:1.5px dashed #8a4fe0;border-radius:6px;background:repeating-linear-gradient(45deg,rgba(138,79,224,.07) 0 6px,transparent 6px 12px)}
.cs-logo{position:absolute;background:#fff;outline:1px solid var(--line)}
.x{position:absolute;display:grid;place-items:center;background:rgba(138,79,224,.2);color:var(--purple-ink);font:700 11px/1 system-ui;border-radius:3px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.tile{border-radius:16px;min-height:130px;display:grid;place-items:center;padding:18px;position:relative;overflow:hidden}
.tile small{position:absolute;left:12px;bottom:8px;font-size:11px;font-weight:600;opacity:.75}
.dont{display:grid;gap:8px;justify-items:center;text-align:center;font-size:12px;color:var(--ink2)}
.dont .box{position:relative;width:100%;height:92px;border-radius:14px;background:#fff;border:1px solid var(--line);display:grid;place-items:center;overflow:hidden}
.dont .box.busy{background:repeating-linear-gradient(45deg,#f43f5e 0 12px,#fde047 12px 24px,#22d3ee 24px 36px)}
.dont .box::after{content:"";position:absolute;inset:0;background:linear-gradient(to top right,transparent calc(50% - 1px),rgba(220,38,38,.8) 50%,transparent calc(50% + 1px))}
.sw{display:flex;align-items:center;gap:14px}.sw i{display:block;width:64px;height:64px;border-radius:18px;border:1px solid var(--line)}
code{font:12px ui-monospace,Menlo,monospace}
ul{margin:8px 0 0;padding-left:18px;color:var(--ink2);font-size:13px}
.foot{margin-top:18px;font-size:12px;color:var(--ink2)}
@media (max-width:640px){.c7,.c5,.c6,.c4,.c3{grid-column:span 12}.dont{grid-column:span 6}}
@page{size:A4;margin:12mm}
@media print{body{background:#fff}.page{padding:0}.card{break-inside:avoid}}
</style></head><body><main class="page">
<h1>Logo usage, <b>${e(host)}</b></h1>
<p class="sub">Measured from the public site on ${e(when)}. ${data.traced ? 'The source logo was a raster image; the vector here is a trace of it.' : ''}</p>
<div class="grid">
  <section class="card c7"><span class="tag">Primary</span>
    <div class="stage" style="background:#fff;border:1px solid var(--line)">${logoHtml(logo.mark, markW)}</div>
    <p class="sub">${Math.round(logo.w)} x ${Math.round(logo.h)} px on the page. Shape: ${e(clear.kind)}.</p>
  </section>
  <section class="card c5 purple"><span class="tag">Colour</span>
    <div class="sw"><i style="background:${escapeAttr(brand.hex)}"></i><div><h2>${e(brand.hex)}</h2><p class="sub">${brand.neutral ? 'The site declares no brand colour and the logo is one colour, so the plate is black.' : `From ${e(brand.source)}.`} Text on it: <code>${e(brand.ink)}</code></p></div></div>
  </section>
  <section class="card c7"><span class="tag">Clear space</span>
    <h2>Keep ${px(clear.unit)} (x) free on every side</h2>
    <p class="sub">${e(clear.rule)}. ${e(observedLine)}</p>
    ${clearSpaceDiagram(logo, clear)}
  </section>
  <section class="card c5 lime"><span class="tag">Minimum size</span>
    <h2>${minSize.width}px wide${minSize.basis === 'estimated' ? ' (estimate)' : ''}</h2>
    <p class="sub">${minSize.basis === 'measured' ? 'Smaller than this the thinnest details stop reading on screen.' : minSize.basis === 'site' ? 'The smallest size the site itself uses. Fine details start to fill in below the size it is shown at, so do not go smaller.' : 'Estimated from the logo size; no render was measured.'}</p>
    <div class="stage" style="margin-top:12px;background:rgba(255,255,255,.65)">${logoHtml(logo.mark, minSize.width)}</div>
  </section>
  <section class="card c12"><span class="tag">Versions</span>
    <div class="tiles">${tiles.map((t) => `<div class="tile" style="background:${escapeAttr(t.bg)}">${logoHtml(t.logo, t.plate ? 150 : Math.min(150, markW))}<small style="color:${t.bg === '#ffffff' || t.bg === '#eceaf6' ? '#4a4e6a' : '#fff'}">${e(t.label)}${t.note ? `, ${e(t.note)}` : ''}</small></div>`).join('')}</div>
  </section>
  <section class="card c12"><span class="tag">Do not</span>
    <div class="grid" style="margin-top:6px">${DONTS.map(([label, css], i) => `<div class="dont c4"><div class="box${i === 5 ? ' busy' : ''}">${logoHtml(logo.mark, 84, css)}</div>${e(label)}</div>`).join('')}</div>
  </section>
  ${files.length ? `<section class="card c6 navy"><span class="tag">Files</span><ul style="color:#cfd2ee">${files.map((f) => `<li><code>${e(f.name)}</code>${f.note ? `, ${e(f.note)}` : ''}</li>`).join('')}</ul></section>` : ''}
  ${notes.length ? `<section class="card ${files.length ? 'c6' : 'c12'}"><span class="tag">Notes</span><ul>${notes.map((n) => `<li>${e(n)}</li>`).join('')}</ul></section>` : ''}
</div>
<p class="foot">Packaged by designlang from ${e(host)}&rsquo;s public pages for the owner&rsquo;s use. The logo is a trademark of its owner; this sheet is a measured description, not a licence.</p>
</main></body></html>`;
}
