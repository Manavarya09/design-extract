// The stylesheet of a docs site. Light and dark themes, the owner's accent, the
// designlang purple and lime as defaults. Calm surfaces, hairlines and soft
// shadows; no heavy outlines. Used by the hosted shell and written into the
// ZIP export as assets/site.css, so both look the same.

import { ensureContrast, onColor } from './color.js';
import { LIME, normalizeBrand } from './brand.js';

const LIGHT = { bg: '#f6f5fa', surface: '#ffffff', raised: '#efeef6', text: '#1c1f3b', muted: '#575b78', line: 'rgba(28,31,59,0.12)', shadow: '0 1px 2px rgba(28,31,59,0.05), 0 10px 28px -14px rgba(28,31,59,0.18)', passBg: '#e3f5c5', passFg: '#254a08', failBg: '#fde2e2', failFg: '#7a1212', hi: LIME };
const DARK = { bg: '#0f1020', surface: '#181a31', raised: '#20233f', text: '#ecedf8', muted: '#a6aac8', line: 'rgba(236,237,248,0.14)', shadow: '0 1px 2px rgba(0,0,0,0.4), 0 12px 30px -12px rgba(0,0,0,0.6)', passBg: '#1f3a13', passFg: '#cdf2a5', failBg: '#431818', failFg: '#fbc4c4', hi: '#3b4a12' };

function vars(t, accent) {
  const link = ensureContrast(accent, t.bg, 4.5);
  const linkOnSurface = ensureContrast(accent, t.surface, 4.5);
  const strongest = ensureContrast(link, t.surface, 4.5);
  return `--ds-bg:${t.bg};--ds-surface:${t.surface};--ds-raised:${t.raised};--ds-text:${t.text};--ds-muted:${t.muted};--ds-line:${t.line};--ds-shadow:${t.shadow};--ds-accent:${accent};--ds-on-accent:${onColor(accent)};--ds-link:${strongest === link ? link : linkOnSurface};--ds-pass-bg:${t.passBg};--ds-pass-fg:${t.passFg};--ds-fail-bg:${t.failBg};--ds-fail-fg:${t.failFg};--ds-hi:${t.hi};`;
}

export function buildCss(brandInput) {
  const { accent } = normalizeBrand(brandInput);
  const light = vars(LIGHT, accent);
  const dark = vars(DARK, accent);
  return `.ds-root{${light}color-scheme:light;}
.ds-root[data-theme="dark"]{${dark}color-scheme:dark;}
@media (prefers-color-scheme: dark){.ds-root:not([data-theme="light"]):not([data-theme="dark"]){${dark}color-scheme:dark;}}
.ds-root{background:var(--ds-bg);color:var(--ds-text);font-family:"Plus Jakarta Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased;min-height:100vh;}
.ds-overlay{position:fixed;inset:0;z-index:500;overflow:auto;}
.ds-root *,.ds-root *::before,.ds-root *::after{box-sizing:border-box;}
.ds-root a{color:var(--ds-link);text-underline-offset:3px;}
.ds-root code{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-size:.86em;}
.ds-root :focus-visible{outline:2px solid var(--ds-link);outline-offset:2px;border-radius:6px;}
.ds-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}
.ds-skip{position:absolute;left:12px;top:-60px;background:var(--ds-accent);color:var(--ds-on-accent)!important;padding:8px 14px;border-radius:999px;z-index:20;text-decoration:none;font-weight:600;}
.ds-skip:focus{top:12px;}
.ds-muted{color:var(--ds-muted);font-size:.9rem;}
.ds-top{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--ds-bg) 88%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--ds-line);}
.ds-top-in{max-width:1480px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;gap:16px;justify-content:space-between;flex-wrap:wrap;}
.ds-brand{display:flex;align-items:center;gap:10px;color:var(--ds-text)!important;text-decoration:none;}
.ds-brand strong{display:block;font-size:1.05rem;line-height:1.2;letter-spacing:-.01em;}
.ds-brand small{display:block;color:var(--ds-muted);font-size:.8rem;line-height:1.2;}
.ds-mark{width:28px;height:28px;border-radius:9px;background:var(--ds-accent);box-shadow:inset -8px -8px 0 -2px var(--ds-hi);flex:none;}
.ds-tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.ds-search{position:relative;}
.ds-search input,.ds-picker select{height:40px;border-radius:999px;border:1px solid var(--ds-line);background:var(--ds-surface);color:var(--ds-text);padding:0 16px;font:inherit;font-size:.9rem;min-width:0;}
.ds-search input{width:min(300px,60vw);}
.ds-results{position:absolute;right:0;top:46px;width:min(380px,90vw);max-height:60vh;overflow:auto;margin:0;padding:6px;list-style:none;background:var(--ds-surface);border:1px solid var(--ds-line);border-radius:16px;box-shadow:var(--ds-shadow);z-index:30;}
.ds-results a{display:block;padding:8px 12px;border-radius:10px;color:var(--ds-text);text-decoration:none;font-size:.92rem;}
.ds-results a:hover,.ds-results a[aria-selected="true"]{background:var(--ds-raised);}
.ds-results small{color:var(--ds-muted);display:block;}
.ds-icon-btn{width:40px;height:40px;border-radius:50%;border:1px solid var(--ds-line);background:var(--ds-surface);color:var(--ds-text);font-size:1.1rem;cursor:pointer;}
.ds-icon-btn:hover{background:var(--ds-raised);}
.ds-shell{max-width:1480px;margin:0 auto;padding:28px 20px 40px;display:grid;grid-template-columns:220px minmax(0,1fr);gap:36px;align-items:start;}
.ds-side{position:sticky;top:84px;}
.ds-nav{display:flex;flex-direction:column;gap:2px;}
.ds-nav a{padding:9px 14px;border-radius:12px;color:var(--ds-muted);text-decoration:none;font-weight:500;font-size:.95rem;}
.ds-nav a:hover{background:var(--ds-raised);color:var(--ds-text);}
.ds-nav a[aria-current="page"]{background:var(--ds-surface);color:var(--ds-text);font-weight:700;box-shadow:var(--ds-shadow);}
.ds-main{min-width:0;outline:none;}
.ds-main h1{font-size:clamp(2rem,4.2vw,3rem);line-height:1.08;letter-spacing:-.03em;margin:0 0 8px;font-weight:800;}
.ds-h1{margin-bottom:24px!important;}
.ds-main h2{font-size:1.4rem;letter-spacing:-.02em;margin:0 0 4px;}
.ds-main h3{font-size:1.02rem;margin:22px 0 10px;}
.ds-section{margin:0 0 44px;}
.ds-hero{padding:clamp(22px,4vw,40px);border-radius:28px;background:linear-gradient(135deg,color-mix(in srgb,var(--ds-accent) 16%,var(--ds-surface)),var(--ds-surface));box-shadow:var(--ds-shadow);}
.ds-eyebrow{margin:0 0 8px;font-size:.78rem;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--ds-link);}
.ds-lead{margin:4px 0 18px;color:var(--ds-muted);max-width:62ch;}
.ds-empty{padding:18px;border-radius:14px;background:var(--ds-raised);color:var(--ds-muted);margin:0;}
.ds-strip{display:flex;border-radius:18px;overflow:hidden;min-height:92px;margin-top:20px;}
.ds-strip-i{flex:1;padding:12px 14px;display:flex;flex-direction:column;justify-content:flex-end;font-size:.85rem;min-width:0;}
.ds-strip-i code{font-size:.8rem;opacity:.9;overflow-wrap:anywhere;}
.ds-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;}
.ds-stat{background:var(--ds-surface);border-radius:18px;padding:16px 18px;box-shadow:var(--ds-shadow);}
.ds-stat strong{display:block;font-size:1.7rem;letter-spacing:-.02em;line-height:1.1;}
.ds-stat span{color:var(--ds-muted);font-size:.85rem;}
.ds-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;}
.ds-card{background:var(--ds-surface);border-radius:20px;padding:18px;box-shadow:var(--ds-shadow);min-width:0;}
.ds-link-card{display:flex;flex-direction:column;gap:4px;text-decoration:none;color:var(--ds-text)!important;transition:transform .15s ease,box-shadow .15s ease;}
.ds-link-card span{color:var(--ds-muted);font-size:.9rem;}
.ds-link-card:hover{transform:translateY(-2px);}
.ds-table-wrap{overflow-x:auto;border-radius:18px;background:var(--ds-surface);box-shadow:var(--ds-shadow);}
.ds-table{width:100%;border-collapse:collapse;font-size:.95rem;}
.ds-table th,.ds-table td{text-align:left;padding:12px 16px;border-bottom:1px solid var(--ds-line);vertical-align:middle;}
.ds-table thead th{font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:var(--ds-muted);}
.ds-table tbody tr:last-child th,.ds-table tbody tr:last-child td{border-bottom:0;}
.ds-chip{display:inline-block;width:18px;height:18px;border-radius:6px;vertical-align:-3px;box-shadow:inset 0 0 0 1px var(--ds-line);}
.ds-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 10px;border-radius:999px;font-size:.78rem;font-weight:600;background:var(--ds-raised);color:var(--ds-text);}
.ds-pass{background:var(--ds-pass-bg);color:var(--ds-pass-fg);}
.ds-fail{background:var(--ds-fail-bg);color:var(--ds-fail-fg);}
.ds-sev-major{background:var(--ds-hi);color:var(--ds-text);}
.ds-ramps{display:grid;gap:18px;}
.ds-ramp-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;}
.ds-ramp{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));border-radius:14px;overflow:hidden;box-shadow:var(--ds-shadow);}
.ds-ramp-s{padding:22px 6px 8px;font-size:.7rem;display:flex;flex-direction:column;gap:2px;min-width:0;position:relative;}
.ds-ramp-s code{font-size:.64rem;opacity:.9;overflow:hidden;text-overflow:ellipsis;}
.ds-ramp-s.is-base::after{content:"";position:absolute;left:50%;top:8px;width:8px;height:8px;margin-left:-4px;border-radius:50%;background:currentColor;}
.ds-pair{border-radius:14px;padding:18px;display:flex;align-items:center;gap:14px;font-weight:600;box-shadow:inset 0 0 0 1px var(--ds-line);}
.ds-pair-aa{font-size:2rem;font-weight:800;letter-spacing:-.03em;}
.ds-pair-r{margin:12px 0 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.9rem;}
.ds-spec-aa{font-size:3.4rem;line-height:1;margin:6px 0;font-weight:700;}
.ds-spec h3{margin:6px 0;}
.ds-spec-line{margin:6px 0;color:var(--ds-muted);}
.ds-spec-w{margin:6px 0 0;display:flex;gap:12px;flex-wrap:wrap;}
.ds-type-list{background:var(--ds-surface);border-radius:20px;box-shadow:var(--ds-shadow);}
.ds-type-row{display:grid;grid-template-columns:150px minmax(0,1fr);gap:16px;padding:14px 20px;border-bottom:1px solid var(--ds-line);align-items:baseline;}
.ds-type-row:last-child{border-bottom:0;}
.ds-type-meta{display:flex;flex-direction:column;font-size:.85rem;color:var(--ds-muted);}
.ds-type-meta code{color:var(--ds-text);}
.ds-type-sample{line-height:1.15;overflow-wrap:anywhere;}
.ds-space-list{display:grid;gap:8px;background:var(--ds-surface);border-radius:20px;padding:18px;box-shadow:var(--ds-shadow);}
.ds-space-row{display:grid;grid-template-columns:90px minmax(0,1fr) auto;gap:14px;align-items:center;font-size:.9rem;}
.ds-space-bar{height:14px;border-radius:7px;background:var(--ds-accent);min-width:2px;}
.ds-grid-demo{--u:8px;display:grid;grid-template-columns:repeat(12,1fr);gap:var(--u);margin-top:14px;}
.ds-grid-demo i{height:calc(var(--u) * 3);background:color-mix(in srgb,var(--ds-accent) 22%,transparent);border-radius:4px;}
.ds-shapes{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px;}
.ds-shape{margin:0;}
.ds-shape-box{height:96px;background:var(--ds-surface);border:2px solid var(--ds-accent);}
.ds-shape-shadow{border:0;border-radius:16px;background:var(--ds-surface);}
.ds-root[data-theme="dark"] .ds-shape-shadow{background:var(--ds-raised);}
.ds-shape figcaption{margin-top:8px;font-size:.85rem;display:flex;flex-direction:column;gap:2px;}
.ds-code-line{display:block;color:var(--ds-muted);overflow-wrap:anywhere;font-size:.78rem;}
.ds-ease-h{display:flex;justify-content:space-between;align-items:baseline;}
.ds-curve{width:100%;max-width:150px;height:auto;display:block;margin:10px 0;overflow:visible;}
.ds-curve-ref{stroke:var(--ds-line);stroke-width:1.5;stroke-dasharray:4 4;fill:none;}
.ds-curve-p{stroke:var(--ds-accent);stroke-width:3.5;fill:none;stroke-linecap:round;}
.ds-track{position:relative;height:16px;border-radius:8px;background:var(--ds-raised);margin:6px 0 10px;}
.ds-dot{position:absolute;left:calc(50% - 7px);top:1px;width:14px;height:14px;border-radius:50%;background:var(--ds-accent);}
@media (prefers-reduced-motion: no-preference){.ds-dot{left:0;animation-name:ds-slide;animation-iteration-count:infinite;animation-fill-mode:both;}}
@keyframes ds-slide{0%{left:0}45%,55%{left:calc(100% - 14px)}100%{left:0}}
.ds-demo{background:var(--d-bg);color:var(--d-text);border-radius:22px;padding:8px 24px 24px;font-family:var(--d-font);box-shadow:var(--ds-shadow);}
.ds-demo h3{color:var(--d-text);margin-top:24px;}
.ds-states{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start;margin-bottom:8px;}
.ds-state{display:flex;flex-direction:column;gap:6px;}
.ds-demo .ds-muted{color:var(--d-text);opacity:.7;font-size:.78rem;}
.d-btn{font:inherit;font-size:.95rem;font-weight:600;padding:10px 18px;border-radius:var(--d-radius);border:1px solid transparent;cursor:default;line-height:1.2;transition:filter .15s,box-shadow .15s;}
.d-primary{background:var(--d-primary);color:var(--d-on);}
.d-primary:hover,.d-primary.is-hover{filter:brightness(.88);}
.d-secondary{background:transparent;color:var(--d-text);border-color:var(--d-border);}
.d-secondary:hover,.d-secondary.is-hover{background:color-mix(in srgb,var(--d-text) 8%,transparent);}
.d-ghost{background:transparent;color:var(--d-text);}
.d-ghost:hover,.d-ghost.is-hover{background:color-mix(in srgb,var(--d-text) 8%,transparent);}
.d-btn.is-focus,.d-input.is-focus{outline:3px solid color-mix(in srgb,var(--d-primary) 55%,transparent);outline-offset:2px;}
.d-btn.is-disabled,.d-btn:disabled{opacity:.45;}
.d-input{font:inherit;font-size:.95rem;padding:10px 14px;border-radius:var(--d-input-radius);border:1px solid var(--d-border);background:var(--d-surface);color:var(--d-text);min-width:170px;}
.d-input.is-hover{border-color:var(--d-primary);}
.d-input.is-focus{border-color:var(--d-primary);}
.d-input.is-error{border-color:#c62828;box-shadow:0 0 0 3px rgba(198,40,40,.2);}
.d-input:disabled{opacity:.5;}
.d-card{background:var(--d-surface);color:var(--d-text);border-radius:var(--d-card-radius);padding:18px;box-shadow:var(--d-shadow);border:1px solid color-mix(in srgb,var(--d-text) 12%,transparent);max-width:300px;}
.d-card p{margin:6px 0 14px;font-size:.92rem;opacity:.85;}
.d-raised{border-color:var(--d-border);}
.d-badge{display:inline-block;padding:3px 12px;border-radius:999px;font-size:.8rem;font-weight:600;border:1px solid var(--d-border);color:var(--d-text);}
.d-badge-solid{background:var(--d-primary);color:var(--d-on);border-color:transparent;}
.ds-icons{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:12px;}
.ds-icon{margin:0;background:var(--ds-surface);border-radius:16px;padding:16px 8px 8px;text-align:center;box-shadow:var(--ds-shadow);color:var(--ds-text);}
.ds-icon svg{width:32px;height:32px;display:block;margin:0 auto;}
.ds-icon figcaption{color:var(--ds-muted);font-size:.72rem;margin-top:8px;}
.ds-big{font-size:2rem;font-weight:800;letter-spacing:-.02em;margin:0;text-transform:capitalize;}
.ds-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none;}
.ds-chips li{background:var(--ds-surface);border-radius:999px;padding:6px 14px;box-shadow:var(--ds-shadow);font-size:.92rem;}
.ds-quotes{margin:0;padding:0;list-style:none;display:grid;gap:10px;}
.ds-quotes li{background:var(--ds-surface);border-left:4px solid var(--ds-accent);border-radius:6px 16px 16px 6px;padding:12px 18px;font-size:1.05rem;font-weight:600;}
.ds-logs{list-style:none;margin:0;padding:0;display:grid;gap:14px;}
.ds-log{background:var(--ds-surface);border-radius:20px;padding:18px 22px;box-shadow:var(--ds-shadow);}
.ds-log-h{display:flex;gap:10px;align-items:center;flex-wrap:wrap;}
.ds-log ul{margin:8px 0;padding-left:20px;color:var(--ds-muted);}
.ds-dls{list-style:none;margin:0;padding:0;display:grid;gap:10px;}
.ds-dl{display:flex;justify-content:space-between;align-items:center;gap:16px;background:var(--ds-surface);border-radius:18px;padding:14px 18px;box-shadow:var(--ds-shadow);flex-wrap:wrap;}
.ds-dl div{display:flex;flex-direction:column;gap:2px;min-width:0;}
.ds-btn{display:inline-flex;align-items:center;height:40px;padding:0 18px;border-radius:999px;background:var(--ds-accent);color:var(--ds-on-accent)!important;font-weight:600;text-decoration:none;font-size:.9rem;border:1px solid transparent;cursor:pointer;font-family:inherit;}
.ds-btn:hover{filter:brightness(.92);}
.ds-btn-quiet{background:var(--ds-surface);color:var(--ds-text)!important;border-color:var(--ds-line);}
.ds-banner{margin:0 0 20px;padding:12px 18px;border-radius:14px;background:var(--ds-hi);color:var(--ds-text);}
.ds-banner a{color:inherit;font-weight:700;}
.ds-foot{max-width:1480px;margin:0 auto;padding:24px 20px 48px;border-top:1px solid var(--ds-line);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:var(--ds-muted);font-size:.88rem;}
.ds-foot p{margin:0;}
.ds-gate{max-width:420px;margin:12vh auto;padding:28px;background:var(--ds-surface);border-radius:24px;box-shadow:var(--ds-shadow);}
.ds-gate h1{font-size:1.5rem;}
.ds-gate input{width:100%;height:44px;border-radius:12px;border:1px solid var(--ds-line);background:var(--ds-bg);color:var(--ds-text);padding:0 14px;font:inherit;margin:10px 0;}
.ds-error{color:var(--ds-fail-fg);background:var(--ds-fail-bg);padding:8px 12px;border-radius:10px;font-size:.9rem;}
.ds-note{max-width:560px;margin:16vh auto;text-align:center;padding:0 20px;}
@media (max-width:860px){
  .ds-shell{grid-template-columns:minmax(0,1fr);gap:16px;padding-top:16px;}
  .ds-side{position:static;overflow-x:auto;margin:0 -20px;padding:0 20px;}
  .ds-nav{flex-direction:row;gap:4px;width:max-content;}
  .ds-nav a{white-space:nowrap;}
  .ds-type-row{grid-template-columns:minmax(0,1fr);gap:4px;}
  .ds-space-row{grid-template-columns:70px minmax(0,1fr);}
  .ds-space-row>span{grid-column:1 / -1;}
  .ds-ramp{grid-template-columns:repeat(6,minmax(0,1fr));}
  .ds-search input{width:100%;}
  .ds-search{flex:1 1 180px;}
}
@media (max-width:540px){.ds-top-in,.ds-shell,.ds-foot{padding-left:14px;padding-right:14px;}}
@media print{.ds-top,.ds-side,.ds-foot{display:none;}.ds-shell{display:block;}}
`;
}
