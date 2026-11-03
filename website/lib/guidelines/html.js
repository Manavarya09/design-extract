// The guidelines as one self-contained HTML document: the shared page and the
// source of the PDF. No scripts, no external requests (system fonts, a logo
// as a data URI). Every string goes through esc(); colours and sizes that reach
// a style attribute are checked first.

import { inkOn } from '../agency/brand.js';
import { chapterNumber } from './chapters.js';
import { exampleOf, figuresFor } from './figures.js';
import { runsOf } from './validate.js';

const HEX = /^#[0-9a-f]{6}$/i;
const FONT = /^[A-Za-z0-9][A-Za-z0-9 _-]{0,39}$/;
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = (v, fallback) => (HEX.test(String(v)) ? String(v).toLowerCase() : fallback);
const n = (v, lo, hi, fb = 0) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fb);
const family = (name) => (FONT.test(String(name)) ? `'${name}', ui-sans-serif, system-ui, sans-serif` : 'ui-sans-serif, system-ui, sans-serif');

export const css = (primary, accent) => `
:root{--primary:${primary};--on-primary:${inkOn(primary)};--accent:${accent};--on-accent:${inkOn(accent)};--lime:#d4f56b;--bg:#ececee;--card:#fff;--ink:#1c1f3b;--ink2:#4a4e6a;--line:rgba(28,31,59,.12);--soft:color-mix(in srgb,var(--accent) 12%,#fff)}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,h3,p,ul,ol,figure{margin:0}
.shell{max-width:1120px;margin:0 auto;padding:24px 20px 56px;display:grid;grid-template-columns:220px minmax(0,1fr);gap:32px}
@media(max-width:860px){.shell{grid-template-columns:1fr}.toc{position:static!important}}
.cover{grid-column:1/-1;background:var(--primary);color:var(--on-primary);border-radius:28px;padding:clamp(28px,6vw,64px);display:flex;flex-direction:column;gap:18px;min-height:300px;justify-content:flex-end;position:relative;overflow:hidden}
.cover:after{content:"";position:absolute;right:-60px;top:-60px;width:260px;height:260px;border-radius:50%;background:var(--accent);opacity:.85}
.cover img{height:40px;max-width:180px;object-fit:contain;align-self:flex-start;position:relative;z-index:1}
.cover .org{font-weight:700;position:relative;z-index:1}
.cover h1{font-size:clamp(34px,7vw,68px);letter-spacing:-.04em;line-height:1;font-weight:800;overflow-wrap:anywhere;position:relative;z-index:1;max-width:14ch}
.cover p{opacity:.8;position:relative;z-index:1}
.cover .tag{display:inline-block;background:var(--lime);color:#1b1d3a;border-radius:999px;padding:3px 12px;font-size:13px;font-weight:700;align-self:flex-start;position:relative;z-index:1}
.toc{position:sticky;top:20px;align-self:start;font-size:14px}
.toc b{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink2);margin-bottom:10px}
.toc a{display:flex;gap:10px;padding:7px 12px;border-radius:12px;color:var(--ink);text-decoration:none}
.toc a:hover{background:#fff}.toc a span{color:var(--ink2);font-variant-numeric:tabular-nums}
main{display:flex;flex-direction:column;gap:20px;min-width:0}
.chapter{background:var(--card);border-radius:28px;padding:clamp(22px,4vw,44px);scroll-margin-top:16px}
.chapter .num{font-size:13px;font-weight:700;letter-spacing:.08em;color:var(--accent)}
.chapter h2{font-size:clamp(26px,4vw,40px);letter-spacing:-.035em;line-height:1.1;font-weight:800;margin:4px 0 18px}
.lead{font-size:clamp(18px,2.2vw,22px);line-height:1.45;letter-spacing:-.01em;margin-bottom:16px}
.chapter p{margin:0 0 12px;max-width:68ch}
.rules{list-style:none;padding:0;margin:8px 0 12px;display:grid;gap:8px}
.rules li{background:var(--soft);border-radius:16px;padding:12px 16px;max-width:68ch}
.chip{display:inline-flex;align-items:center;gap:6px;background:var(--soft);color:var(--ink);border:1px solid color-mix(in srgb,var(--accent) 28%,transparent);border-radius:999px;padding:0 9px;font:600 .86em/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:nowrap;vertical-align:baseline}
.chip i{width:.8em;height:.8em;border-radius:50%;border:1px solid var(--line);display:inline-block}
.empty{color:var(--ink2);background:var(--soft);border-radius:16px;padding:14px 18px}
.fig{margin:22px 0 4px}.fig h3{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink2);margin-bottom:10px;font-weight:700}
.sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px}
.sw div{border-radius:18px;overflow:hidden;border:1px solid var(--line);font-size:12.5px}
.sw .c{height:76px;display:flex;align-items:flex-end;padding:8px 10px;font:700 13px ui-monospace,monospace}
.sw .l{padding:8px 10px;color:var(--ink2)}
.stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.stats div{background:var(--soft);border-radius:18px;padding:14px 16px}.stats b{display:block;font-size:22px;letter-spacing:-.02em}.stats span{font-size:12.5px;color:var(--ink2)}
.bars{display:grid;gap:8px}.bar{display:grid;grid-template-columns:150px 1fr 54px;gap:12px;align-items:center;font-size:13px}
.bar .t{height:12px;border-radius:99px;background:#ececf2;overflow:hidden}.bar .t i{display:block;height:100%;background:var(--accent);border-radius:99px}
.ratio{display:flex;height:44px;border-radius:16px;overflow:hidden}.ratio span{display:flex;align-items:center;padding:0 12px;font:700 13px ui-monospace,monospace}
.legend{display:flex;gap:16px;flex-wrap:wrap;margin-top:8px;font-size:13px;color:var(--ink2)}
.specimen{border-radius:20px;border:1px solid var(--line);padding:22px;display:grid;gap:10px}
.specimen .big{font-size:clamp(32px,6vw,56px);line-height:1.05;letter-spacing:-.02em;font-weight:700}
.specimen .ladder{display:grid;gap:4px}.specimen .ladder div{display:flex;justify-content:space-between;gap:12px;align-items:baseline;border-top:1px solid var(--line);padding-top:4px;white-space:nowrap;overflow:hidden}
.cs{display:inline-block;background:repeating-linear-gradient(45deg,var(--soft),var(--soft) 6px,#fff 6px,#fff 12px);border:1px dashed var(--accent)}
.cs .logo{background:var(--primary);color:var(--on-primary);display:grid;place-items:center;font:700 12px ui-monospace,monospace;text-align:center}
.pairs{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.pair{border-radius:18px;border:1px solid var(--line);overflow:hidden}.pair .s{padding:14px;font-weight:700;font-size:18px}.pair .m{padding:8px 12px;font-size:12.5px;color:var(--ink2);display:flex;justify-content:space-between;gap:8px}
.ok{color:#1b6b2f;font-weight:700}.no{color:#8a1c12;font-weight:700}
.dd{display:grid;gap:14px}.dd .row{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:700px){.dd .row{grid-template-columns:1fr}}
.card{border-radius:20px;padding:18px;border:1px solid var(--line);display:grid;gap:12px;align-content:start}
.card.do{background:#f3fbd6;border-color:#cfe987}.card.dont{background:#fdecea;border-color:#f3c3be}
.card .k{font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.card.do .k{color:#41610a}.card.dont .k{color:#8a1c12}
.ex{border-radius:14px;padding:14px;font-size:15px}
.foot{grid-column:1/-1;text-align:center;color:var(--ink2);font-size:13px;margin-top:8px}
@media print{body{background:#fff}.shell{display:block;padding:0}.toc{display:none}.cover{border-radius:0;min-height:240px;break-after:page}.chapter{border-radius:0;padding:0;margin-bottom:28px;break-inside:avoid-page}.chapter+.chapter{break-before:auto}.fig,.card,.sw div,.stats div{break-inside:avoid}}
`;

function chip(doc, id) {
  const f = doc.ledger.facts[id];
  if (!f) return '';
  const dot = HEX.test(f.swatch || '') ? `<i style="background:${hex(f.swatch, '#ccc')}"></i>` : '';
  return `<span class="chip" title="${esc(f.label)} (${esc(id)})">${dot}${esc(f.text)}</span>`;
}

export function renderRuns(doc, text) {
  return runsOf(text, doc.ledger).map((r) => (r.t === 'chip' ? chip(doc, r.id) : esc(r.v))).join('');
}

function figure(doc, fig) {
  const title = fig.title ? `<h3>${esc(fig.title)}</h3>` : '';
  if (fig.type === 'swatches') {
    return `<div class="fig">${title}<div class="sw">${fig.items.map((s) => {
      const h = hex(s.hex, '#cccccc');
      return `<div><div class="c" style="background:${h};color:${inkOn(h)}">${esc(s.text.toUpperCase())}</div><div class="l">${esc(s.label)}</div></div>`;
    }).join('')}</div></div>`;
  }
  if (fig.type === 'stats') {
    return `<div class="fig">${title}<div class="stats">${fig.items.map((s) => `<div><b>${esc(s.text)}</b><span>${esc(s.label)}</span></div>`).join('')}</div></div>`;
  }
  if (fig.type === 'palette') {
    const max = Math.max(1, ...fig.items.map((i) => i.pct));
    return `<div class="fig">${title}<div class="bars">${fig.items.map((i) => `<div class="bar"><span class="mono"><span class="chip"><i style="background:${hex(i.hex, '#ccc')}"></i>${esc(i.hex)}</span></span><div class="t"><i style="width:${n((i.pct / max) * 100, 2, 100)}%;background:${hex(i.hex, '#8a4fe0')}"></i></div><b>${esc(i.text)}</b></div>`).join('')}</div></div>`;
  }
  if (fig.type === 'ratio') {
    const tones = ['#1b1d3a', '#8a4fe0', '#d4f56b'];
    return `<div class="fig">${title}<div class="ratio">${fig.items.map((i, k) => `<span style="width:${n(i.pct, 4, 100)}%;background:${tones[k % 3]};color:${inkOn(tones[k % 3])}">${esc(i.text)}</span>`).join('')}</div><div class="legend">${fig.items.map((i) => `<span>${esc(i.label)}</span>`).join('')}</div></div>`;
  }
  if (fig.type === 'specimen') {
    const hf = fig.heading ? family(fig.heading.text) : family('');
    const bf = fig.body ? family(fig.body.text) : family('');
    return `<div class="fig"><h3>Specimen</h3><div class="specimen">
      ${fig.heading ? `<div class="big" style="font-family:${hf}">Aa Bb Cc 123</div><div>${chip(doc, 'font.heading')} <span style="color:var(--ink2);font-size:13px">heading</span></div>` : ''}
      ${fig.body ? `<div style="font-family:${bf}">The quick brown fox jumps over the lazy dog.</div><div>${chip(doc, 'font.body')} <span style="color:var(--ink2);font-size:13px">body</span></div>` : ''}
      ${fig.sizes.length ? `<div class="ladder">${[...fig.sizes].reverse().slice(0, 9).map((s) => `<div><span style="font-family:${bf};font-size:${n(s.px, 8, 64, 16)}px;line-height:1.2">Type size</span><span class="chip">${esc(s.text)}</span></div>`).join('')}</div>` : ''}
    </div><p style="color:var(--ink2);font-size:12.5px;margin-top:6px">Drawn in each font where it is installed on the reader's device.</p></div>`;
  }
  if (fig.type === 'scale') {
    const max = Math.max(1, ...fig.items.map((i) => i.px));
    return `<div class="fig">${title}<div class="bars">${fig.items.map((i) => `<div class="bar"><span class="chip">${esc(i.text)}</span><div class="t"><i style="width:${n((i.px / max) * 100, 2, 100)}%"></i></div><span></span></div>`).join('')}</div></div>`;
  }
  if (fig.type === 'radii') {
    return `<div class="fig"><h3>Corner radius</h3><div class="row" style="display:flex;gap:16px;flex-wrap:wrap">${fig.items.map((i) => `<div style="text-align:center"><div style="width:72px;height:72px;border:3px solid var(--accent);background:var(--soft);border-radius:${n(i.px, 0, 36)}px"></div><div style="margin-top:6px"><span class="chip">${esc(i.text)}</span></div></div>`).join('')}</div></div>`;
  }
  if (fig.type === 'durations') {
    const max = Math.max(1, ...fig.items.map((i) => i.ms));
    return `<div class="fig"><h3>Durations</h3><div class="bars">${fig.items.map((i) => `<div class="bar"><span>${esc(i.label)}</span><div class="t"><i style="width:${n((i.ms / max) * 100, 2, 100)}%"></i></div><b>${esc(i.text)}</b></div>`).join('')}</div></div>`;
  }
  if (fig.type === 'clearspace') {
    const s = Object.fromEntries(fig.sides.map((x) => [x.side, n(x.px, 0, 120)]));
    const w = n(fig.width.px, 16, 260);
    const h = n(fig.height.px, 12, 120);
    return `<div class="fig"><h3>Logo clear space</h3><div class="cs" style="padding:${s.top ?? 0}px ${s.right ?? 0}px ${s.bottom ?? 0}px ${s.left ?? 0}px"><div class="logo" style="width:${w}px;height:${h}px">${esc(fig.width.text)} × ${esc(fig.height.text)}</div></div>
      <div class="legend">${fig.sides.map((x) => `<span>${esc(x.side)} <span class="chip">${esc(x.text)}</span></span>`).join('')}</div></div>`;
  }
  if (fig.type === 'pairs') {
    return `<div class="fig"><h3>Contrast pairs</h3><div class="pairs">${fig.items.map((p) => `<div class="pair"><div class="s" style="background:${hex(p.bg, '#fff')};color:${hex(p.fg, '#000')}">Aa sample text</div><div class="m"><span>${esc(p.label)}</span><span class="${p.pass ? 'ok' : 'no'}">${esc(p.text)} ${p.pass ? 'pass' : 'fail'}</span></div></div>`).join('')}</div></div>`;
  }
  return '';
}

function example(ex) {
  const e = exampleOf(ex);
  if (!e) return '';
  if (e.type === 'contrast') return `<div class="ex" style="background:${hex(e.bg, '#fff')};color:${hex(e.fg, '#000')};font-weight:600">Readable on the page? ${esc(e.ratio)}</div>`;
  if (e.type === 'font') return `<div class="ex" style="background:#fff;border:1px solid var(--line)"><div style="font-family:${family(e.heading)};font-weight:700;font-size:22px">Heading sample</div><div style="font-family:${family(e.body)}">Body copy sample for the page.</div></div>`;
  if (e.type === 'space') return `<div class="ex" style="background:#fff;border:1px solid var(--line);display:flex;align-items:flex-end;gap:6px">${e.px.map((p) => `<div style="width:${n(p, 2, 120)}px;height:${n(p, 2, 120)}px;background:var(--accent);border-radius:3px"></div>`).join('')}</div>`;
  if (e.type === 'radius') return `<div class="ex" style="background:#fff;border:1px solid var(--line)"><div style="width:120px;height:40px;background:var(--accent);color:var(--on-accent);display:grid;place-items:center;font-weight:700;border-radius:${n(e.px, 0, 40)}px">Button</div></div>`;
  if (e.type === 'motion') return `<div class="ex" style="background:#fff;border:1px solid var(--line)"><div style="height:8px;border-radius:99px;background:#ececf2"><div style="width:100%;height:100%;border-radius:99px;background:var(--accent)"></div></div></div>`;
  return '';
}

// The figures of one chapter as HTML (the app draws its edit view around these).
export function renderFigures(doc, c) {
  return c.status === 'rules' || c.status === 'empty' ? '' : figuresFor(doc, c.id).map((f) => figure(doc, f)).join('');
}

export function renderChapter(doc, c) {
  const num = chapterNumber(doc, c.id);
  let body = '';
  if (!c.blocks.length) body = `<p class="empty">${esc(c.note || 'Nothing was measured for this chapter.')}</p>`;
  else if (c.status === 'rules') {
    const pairs = [];
    let cur = null;
    for (const b of c.blocks) {
      if (b.kind === 'do') { cur = { do: b, dont: null }; pairs.push(cur); } else if (b.kind === 'dont' && cur) cur.dont = b;
    }
    body = `<div class="dd">${pairs.map((p) => `<div class="row"><div class="card do"><span class="k">Do</span><div>${renderRuns(doc, p.do.text)}</div>${example(p.do.example)}</div>${p.dont ? `<div class="card dont"><span class="k">Don’t</span><div>${renderRuns(doc, p.dont.text)}</div>${example(p.dont.example)}</div>` : '<div></div>'}</div>`).join('')}</div>`;
  } else {
    const parts = [];
    let rules = [];
    const flush = () => { if (rules.length) parts.push(`<ul class="rules">${rules.join('')}</ul>`); rules = []; };
    for (const b of c.blocks) {
      if (b.kind === 'rule') { rules.push(`<li>${renderRuns(doc, b.text)}</li>`); continue; }
      flush();
      parts.push(b.kind === 'lead' ? `<p class="lead">${renderRuns(doc, b.text)}</p>` : `<p>${renderRuns(doc, b.text)}</p>`);
    }
    flush();
    body = parts.join('');
  }
  const figs = renderFigures(doc, c);
  return `<section class="chapter" id="${esc(c.id)}"><div class="num">${esc(num)}</div><h2>${esc(c.title)}</h2>${body}${figs}</section>`;
}

/**
 * @param doc    the stored guidelines document
 * @param opts   { brand, title } brand is an agency brand (white label) or null
 */
export function renderGuidelinesHtml(doc, { brand = null, title = null } = {}) {
  const primary = hex(brand?.primary_color, '#1b1d3a');
  const accent = hex(brand?.accent_color, '#8a4fe0');
  const logo = typeof brand?.logo === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(brand.logo) ? brand.logo : null;
  const name = brand?.name || '';
  const heading = title || `Brand guidelines${doc.host ? ` for ${doc.host}` : ''}`;
  const shown = doc.chapters.filter((c) => c.blocks.length || c.note);
  const date = doc.capturedAt ? String(doc.capturedAt).slice(0, 10) : '';
  const footer = brand
    ? [name && `Prepared by <b>${esc(name)}</b>`, brand.footer && esc(brand.footer), brand.show_credit && 'Made with designlang'].filter(Boolean).join(' · ')
    : 'Made with <b>designlang</b>';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${esc(heading)}</title><style>${css(primary, accent)}</style></head>
<body><div class="shell">
  <header class="cover">${logo ? `<img src="${logo}" alt="">` : name ? `<span class="org">${esc(name)}</span>` : ''}<span class="tag">Every claim cites a measured value</span><h1>${esc(heading)}</h1><p>${date ? `Measured ${esc(date)}` : ''}</p></header>
  <nav class="toc" aria-label="Contents"><b>Contents</b>${shown.map((c) => `<a href="#${esc(c.id)}"><span>${esc(chapterNumber(doc, c.id))}</span>${esc(c.title)}</a>`).join('')}</nav>
  <main>${shown.map((c) => renderChapter(doc, c)).join('')}</main>
  <p class="foot">${footer}</p>
</div></body></html>`;
}

export function pdfFooter(brand, host) {
  const text = brand ? [brand.name, brand.footer].filter(Boolean).join(' · ') + (brand.show_credit ? ' · Made with designlang' : '') : `designlang · ${host || ''} brand guidelines`;
  return `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:9px;color:#888;width:100%;padding:0 18mm;display:flex;justify-content:space-between"><span>${esc(text)}</span><span><span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`;
}

export const SHARE_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
};

// Prefix every selector of a stylesheet with `scope`, so the document styles
// can sit inside the app without touching the rest of the page. :root and
// body become the scope itself; html is dropped.
export function scopeCss(sheet, scope) {
  const scopeRules = (text) => {
    const parts = [];
    let k = 0;
    while (k < text.length) {
      const open = text.indexOf('{', k);
      if (open < 0) break;
      const sel = text.slice(k, open).trim();
      let depth = 0;
      let end = open;
      for (; end < text.length; end++) {
        if (text[end] === '{') depth++;
        else if (text[end] === '}' && --depth === 0) break;
      }
      const inner = text.slice(open + 1, end);
      if (sel.startsWith('@media') || sel.startsWith('@supports')) parts.push(`${sel}{${scopeRules(inner)}}`);
      else {
        const sels = sel.split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
          if (x === ':root' || x === 'body') return scope;
          if (x === 'html') return null;
          if (x === '*') return `${scope} *`;
          return `${scope} ${x}`;
        }).filter(Boolean);
        if (sels.length) parts.push(`${sels.join(',')}{${inner}}`);
      }
      k = end + 1;
    }
    return parts.join('\n');
  };
  return scopeRules(sheet);
}
