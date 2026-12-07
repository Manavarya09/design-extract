// The client report as one self-contained HTML document. The same HTML is the
// web page and the source of the PDF. No scripts, no external requests (system
// fonts, the logo is a data URI), and every string from the data or the brand
// goes through esc(). Colours are checked against a hex pattern before they
// reach the stylesheet.

import { inkOn } from './brand.js';

const HEX = /^#[0-9a-f]{6}$/i;
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = (v, fallback) => (HEX.test(String(v)) ? String(v).toLowerCase() : fallback);
const fmtDate = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10); };

function swatch(h, size = 28) {
  const c = hex(h, '#cccccc');
  return `<span class="sw" style="width:${size}px;height:${size}px;background:${c}" title="${esc(c)}"></span>`;
}

function spark(series) {
  const pts = (series || []).filter((p) => Number.isFinite(p.overall));
  if (pts.length < 2) return '';
  const w = 220, h = 48;
  const min = Math.min(...pts.map((p) => p.overall)), max = Math.max(...pts.map((p) => p.overall));
  const span = max - min || 1;
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${round2(i * (w / (pts.length - 1)))},${round2(h - 4 - ((p.overall - min) / span) * (h - 8))}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" role="img" aria-label="Score over time"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const round2 = (n) => Math.round(n * 100) / 100;

function pill(text, tone = '') {
  return `<span class="pill ${tone}">${esc(text)}</span>`;
}

const css = (primary, accent) => `
:root{--primary:${primary};--on-primary:${inkOn(primary)};--accent:${accent};--on-accent:${inkOn(accent)};--bg:#f1f1f4;--card:#fff;--ink:#1c1f3b;--ink2:#4a4e6a;--line:rgba(28,31,59,.12);--soft:color-mix(in srgb,var(--accent) 14%,#fff)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.wrap{max-width:1040px;margin:0 auto;padding:28px 20px 40px}
.pdfbar{max-width:1040px;margin:0 auto;padding:20px 20px 0;text-align:right}
.pdfbar a{display:inline-block;padding:9px 16px;border-radius:999px;background:var(--card);color:var(--ink);border:1px solid var(--line);font-weight:600;font-size:14px;text-decoration:none}
.pdfbar a:hover{background:var(--soft)}
@media print{.pdfbar{display:none}}
h1,h2,h3,p{margin:0}
.top{display:flex;align-items:center;gap:14px;margin-bottom:18px}
.top img{height:40px;max-width:160px;object-fit:contain}
.top b{font-size:17px;letter-spacing:-.01em}
.grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px}
.card{background:var(--card);border-radius:22px;padding:22px;min-width:0;break-inside:avoid}
.span12{grid-column:span 12}.span8{grid-column:span 8}.span7{grid-column:span 7}.span6{grid-column:span 6}.span5{grid-column:span 5}.span4{grid-column:span 4}
@media(max-width:760px){.span8,.span7,.span6,.span5,.span4{grid-column:span 12}}
.hero{background:var(--primary);color:var(--on-primary);display:flex;gap:20px;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;padding:30px}
.hero h1{font-size:clamp(28px,5vw,44px);letter-spacing:-.035em;line-height:1.05;font-weight:800;overflow-wrap:anywhere}
.hero p{opacity:.8;margin-top:8px}
.grade{background:var(--accent);color:var(--on-accent);border-radius:20px;padding:12px 22px;text-align:center;min-width:112px}
.grade b{display:block;font-size:44px;line-height:1;letter-spacing:-.04em}.grade span{font-size:13px;font-weight:600}
.tint{background:var(--soft)}
h2{font-size:18px;font-weight:800;letter-spacing:-.02em;margin-bottom:4px}
.sub{color:var(--ink2);font-size:13px;margin-bottom:14px}
.sw{display:inline-block;border-radius:9px;border:1px solid var(--line);flex:none}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:10px}
.pal div{font-size:12px;color:var(--ink2)}.pal .sw{display:block;width:100%;height:54px;border-radius:14px;margin-bottom:4px}
.pill{display:inline-block;border-radius:999px;padding:2px 11px;font-size:12px;font-weight:700;background:#ececf2;color:var(--ink2);white-space:nowrap}
.pill.high{background:var(--primary);color:var(--on-primary)}.pill.medium{background:var(--soft);color:var(--ink)}.pill.low{background:#ececf2}.pill.pass{background:#d4f56b;color:#1b1d3a}.pill.fail{background:#fde7e4;color:#8a1c12}
table{width:100%;border-collapse:collapse;font-size:13.5px}th{text-align:left;color:var(--ink2);font-weight:600;font-size:12px;padding:0 8px 6px 0}td{padding:8px 8px 8px 0;border-top:1px solid var(--line);vertical-align:top;overflow-wrap:anywhere}
.bar{height:8px;border-radius:99px;background:#e8e8ef;overflow:hidden}.bar i{display:block;height:100%;background:var(--accent);border-radius:99px}
.cat{display:grid;grid-template-columns:120px 1fr 44px;gap:10px;align-items:center;margin:8px 0;font-size:13.5px}
ul.plain{list-style:none;margin:0;padding:0}ul.plain li{padding:12px 0;border-top:1px solid var(--line)}ul.plain li:first-child{border-top:0}
.step h3{font-size:15px;margin:4px 0}.step p{color:var(--ink2);font-size:13.5px}
.arrow{color:var(--ink2);font-size:13px}
.stat{font-size:30px;font-weight:800;letter-spacing:-.03em;line-height:1.1}
.foot{margin-top:22px;text-align:center;color:var(--ink2);font-size:12.5px}
.foot b{color:var(--ink)}
.spark{width:220px;height:48px;display:block}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px}
@media print{body{background:#fff}.wrap{padding:0}.card{border:1px solid var(--line)}.hero{break-after:avoid}}
`;

function sectionOverview(r) {
  const o = r.overview;
  if (!o) return '';
  const roles = ['primary', 'secondary', 'accent', 'text', 'background'].filter((k) => HEX.test(o.roles?.[k] || ''));
  return `
  <section class="card span7"><h2>Design system overview</h2><p class="sub">What the site actually uses, read from its live pages.</p>
    <div class="pal">${(o.palette || []).slice(0, 12).map((c) => `<div><span class="sw" style="background:${hex(c.hex, '#cccccc')}"></span><span class="mono">${esc(hex(c.hex, ''))}</span></div>`).join('')}</div>
  </section>
  <section class="card span5"><h2>Foundations</h2><p class="sub">Type, space and shape.</p>
    <table><tbody>
      <tr><td>Fonts</td><td>${esc((o.fonts || []).map((f) => f.family).join(', ') || 'none detected')}</td></tr>
      <tr><td>Text sizes</td><td>${esc((o.sizes || []).join(', ') || 'none')}${o.sizes?.length ? ' px' : ''}</td></tr>
      <tr><td>Spacing</td><td>${o.spacing?.base ? `${esc(o.spacing.base)}px base, ` : ''}${esc((o.spacing?.scale || []).length)} values</td></tr>
      <tr><td>Corner radii</td><td>${esc((o.radii || []).join(', ') || 'none')}${o.radii?.length ? ' px' : ''}</td></tr>
      <tr><td>Shadows</td><td>${esc(o.shadows)}</td></tr>
      <tr><td>Roles</td><td><span class="row">${roles.map((k) => `${swatch(o.roles[k], 18)}<span>${esc(k)}</span>`).join(' ')}</span></td></tr>
    </tbody></table>
  </section>`;
}

function sectionA11y(r) {
  const a = r.a11y;
  const issues = a.issues || [];
  return `
  <section class="card span12"><div class="row" style="justify-content:space-between"><div><h2>Accessibility</h2><p class="sub">Contrast checks on the site's main colour pairs (WCAG AA).</p></div>
    <div class="row">${a.score != null ? `<span class="stat">${esc(a.score)}<small style="font-size:14px;color:var(--ink2)">/100</small></span>` : ''}${pill(`${a.passed} pass`, 'pass')}${pill(`${a.failed} fail`, a.failed ? 'fail' : '')}</div></div>
    ${issues.length ? `<ul class="plain">${issues.map((i) => `<li>${pill(i.severity, i.severity)} <b>${esc(i.title)}</b><p class="sub" style="margin:2px 0 0">${esc(i.detail)}${i.fix ? ` ${esc(i.fix)}` : ''}${i.pages?.length ? ` <span class="mono">${esc(i.pages.slice(0, 3).join(', '))}</span>` : ''}</p></li>`).join('')}</ul>` : '<p>No contrast failures found in the main colour pairs.</p>'}
  </section>`;
}

function sectionConsistency(r) {
  const c = r.consistency;
  if (c.score == null) {
    return `<section class="card span6"><h2>Consistency across pages</h2><p class="sub">Only ${esc(c.pages_compared)} page has been read, so there is nothing to compare yet. Capture more pages to see how consistent the site is.</p></section>`;
  }
  return `
  <section class="card span6"><h2>Consistency across pages</h2><p class="sub">${esc(c.pages_compared)} pages compared. How much of each token set the pages share.</p>
    <p class="stat" style="margin-bottom:8px">${esc(c.score)}%</p>
    ${c.categories.map((k) => `<div class="cat"><span>${esc(k.label)}</span><div class="bar"><i style="width:${Math.max(2, Math.min(100, Number(k.score) || 0))}%"></i></div><b>${esc(k.score)}%</b></div>`).join('')}
    ${c.outliers.length ? `<p class="sub" style="margin-top:12px">Used on one page only</p><div class="row">${c.outliers.map((o) => `<span class="pill">${o.kind === 'colour' ? swatch(o.value, 12) : ''} ${esc(o.value)} · ${esc(o.page)}</span>`).join('')}</div>` : ''}
  </section>`;
}

function sectionDrift(r) {
  const d = r.drift;
  return `
  <section class="card span6"><h2>Drift history</h2><p class="sub">Changes between saved versions of the main page.</p>
    ${spark(d.series)}
    ${d.entries.length ? `<ul class="plain">${d.entries.map((e) => `<li><div class="row">${pill(e.severity, e.severity === 'major' ? 'high' : e.severity === 'minor' ? 'medium' : 'low')}<b>${esc(fmtDate(e.to))}</b><span class="sub" style="margin:0">drift ${esc(e.score)}</span></div><p class="sub" style="margin:4px 0 0">${e.lines.map(esc).join('; ')}</p></li>`).join('')}</ul>` : `<p>No design changes recorded yet across ${esc(d.snapshots)} saved version${d.snapshots === 1 ? '' : 's'}.</p>`}
  </section>`;
}

function sectionCleanup(r) {
  const c = r.cleanup;
  return `
  <section class="card tint span12"><h2>Recommended cleanup plan</h2><p class="sub">${esc(c.summary)}</p>
    ${c.steps.length ? `<ul class="plain">${c.steps.map((s, i) => `<li class="step"><div class="row">${pill(s.priority, s.priority)}${pill(`effort ${s.effort}`)}<span class="arrow">${esc(s.before)} → ${esc(s.after)}</span></div>
      <h3>${i + 1}. ${esc(s.title)}</h3><p>${esc(s.detail)}</p>
      ${s.swatches?.length ? `<div class="row" style="margin-top:8px">${s.swatches.map((w) => `<span class="row" style="gap:3px">${w.from.map((h) => swatch(h, 20)).join('')}<span class="arrow">→</span>${swatch(w.to, 20)}</span>`).join('<span style="width:10px"></span>')}</div>` : ''}</li>`).join('')}</ul>` : ''}
  </section>`;
}

function sectionPages(r) {
  return `
  <section class="card span12"><h2>Pages reviewed</h2><p class="sub">The newest saved version of each page.</p>
    <table><thead><tr><th>Page</th><th>Captured</th><th>Design score</th><th>Accessibility</th></tr></thead><tbody>
    ${r.pages.map((p) => `<tr><td class="mono">${esc(p.path)}</td><td>${esc(fmtDate(p.captured_at))}</td><td>${p.overall ?? '-'}</td><td>${p.a11y ?? '-'}</td></tr>`).join('')}
    </tbody></table></section>`;
}

/**
 * @param report  buildAuditReport() output
 * @param brand   { name, logo, primary_color, accent_color, footer, show_credit }
 * @param opts    { title, clientName, expiresAt }
 */
export function renderReportHtml(report, brand, { title, clientName, expiresAt } = {}) {
  const primary = hex(brand?.primary_color, '#1b1d3a');
  const accent = hex(brand?.accent_color, '#8a4fe0');
  const logo = typeof brand?.logo === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(brand.logo) ? brand.logo : null;
  const name = brand?.name || '';
  const heading = title || `Design audit for ${report.project.host}`;
  const grade = report.grade
    ? `<div class="grade"><b>${esc(report.grade.letter)}</b><span>${esc(report.grade.score)} / 100</span></div>` : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${esc(heading)}</title><style>${css(primary, accent)}</style></head>
<body><div class="wrap">
  <div class="top">${logo ? `<img src="${logo}" alt="">` : ''}<b>${esc(name)}</b></div>
  <div class="grid">
    <header class="card hero span12"><div><h1>${esc(heading)}</h1><p>${clientName ? `Prepared for ${esc(clientName)} · ` : ''}${esc(report.project.root_url)} · ${esc(fmtDate(report.generated_at))}</p></div>${grade}</header>
    ${sectionOverview(report)}
    ${sectionA11y(report)}
    ${sectionConsistency(report)}
    ${sectionDrift(report)}
    ${sectionCleanup(report)}
    ${sectionPages(report)}
  </div>
  <p class="foot">${name ? `Prepared by <b>${esc(name)}</b>` : ''}${brand?.footer ? `${name ? ' · ' : ''}${esc(brand.footer)}` : ''}${expiresAt ? ` · Link valid until ${esc(fmtDate(expiresAt))}` : ''}${brand?.show_credit ? ' · Made with designlang' : ''}</p>
</div></body></html>`;
}

// The PDF footer: the agency's own line, never the product's.
export function pdfFooterHtml(brand) {
  const text = [brand?.name, brand?.footer].filter(Boolean).join(' · ') + (brand?.show_credit ? ' · Made with designlang' : '');
  return `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:9px;color:#888;width:100%;padding:0 18mm;display:flex;justify-content:space-between"><span>${esc(text)}</span><span><span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`;
}

// The page that asks for the password. Neutral on purpose: it shows nothing
// about the report or the agency until the password is right.
export function renderGateHtml({ error = '', locked = false } = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Protected report</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#ececee;color:#1c1f3b;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:20px}
form{background:#fff;border-radius:22px;padding:28px;max-width:380px;width:100%}h1{margin:0 0 6px;font-size:22px;letter-spacing:-.02em}p{margin:0 0 16px;color:#4a4e6a;font-size:14.5px}
input{width:100%;min-height:46px;border-radius:999px;border:1px solid rgba(28,31,59,.18);padding:0 18px;font:inherit;margin-bottom:12px}
button{width:100%;min-height:46px;border:0;border-radius:999px;background:#8a4fe0;color:#fff;font:inherit;font-weight:600;cursor:pointer}
.err{background:#fde8e6;color:#8a1c12;border-radius:12px;padding:10px 14px;font-size:14px;margin-bottom:12px}</style></head>
<body><form method="post" autocomplete="off"><h1>This report is protected</h1><p>Enter the password you were sent with the link.</p>
${error ? `<div class="err" role="alert">${esc(error)}</div>` : ''}
<input type="password" name="password" placeholder="Password" required maxlength="128" autofocus ${locked ? 'disabled' : ''}>
<button type="submit" ${locked ? 'disabled' : ''}>Open report</button></form></body></html>`;
}

export function renderGoneHtml() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Link unavailable</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#ececee;color:#1c1f3b;font:16px/1.5 -apple-system,sans-serif;padding:20px}div{background:#fff;border-radius:22px;padding:28px;max-width:380px}h1{margin:0 0 6px;font-size:22px}p{margin:0;color:#4a4e6a}</style></head>
<body><div><h1>This link is not available</h1><p>It may have expired or been withdrawn. Ask the person who sent it for a new one.</p></div></body></html>`;
}
