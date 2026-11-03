// Live preview of generated UI code. The code runs only inside an iframe with
// sandbox="allow-scripts" (no same-origin, no forms, no popups, no top
// navigation), loaded from srcdoc with a Content-Security-Policy that blocks
// every network connection and every script except pinned CDN libraries. The
// design tokens arrive as CSS variables and are re-validated here even though
// the server already validated them.

const NAME_RE = /^--[a-z0-9-]{1,40}$/;
const VALUE_RE = /^(#[0-9a-f]{6}|\d{1,4}(\.\d{1,2})?px|'[A-Za-z0-9 _-]{1,40}', [a-z, -]{1,80})$/;
const IDENT_RE = /^[A-Za-z_$][\w$]*$/;

export const PREVIEW_SANDBOX = 'allow-scripts';
export const CDN = {
  tailwind: 'https://cdn.tailwindcss.com/3.4.16',
  react: 'https://unpkg.com/react@18.3.1/umd/react.production.min.js',
  reactDom: 'https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js',
  babel: 'https://unpkg.com/@babel/standalone@7.26.4/babel.min.js',
};

const CSP = [
  "default-src 'none'",
  `script-src 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://unpkg.com`,
  "style-src 'unsafe-inline'",
  'img-src data:',
  'font-src data:',
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ');

export function cleanVars(vars) {
  if (!Array.isArray(vars)) return [];
  return vars
    .filter((v) => v && typeof v.name === 'string' && typeof v.value === 'string' && NAME_RE.test(v.name) && VALUE_RE.test(v.value))
    .slice(0, 60)
    .map((v) => ({ name: v.name, value: v.value }));
}

// Make component source runnable in the browser without a bundler: drop
// imports (React's hooks are provided), turn the default export into a name.
export function prepareComponent(code) {
  let src = String(code || '');
  src = src.replace(/^\s*import\s+(?:[^'"]*?\sfrom\s+)?['"][^'"]+['"];?[ \t]*$/gm, '');
  let name = null;
  src = src.replace(/^\s*export\s+default\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/m, (m, n) => { name = n; return `function ${n}`; });
  if (!name) {
    src = src.replace(/^\s*export\s+default\s+([A-Za-z_$][\w$]*)\s*;?[ \t]*$/m, (m, n) => { name = n; return ''; });
  }
  if (!name && /^\s*export\s+default\s/m.test(src)) {
    src = src.replace(/^\s*export\s+default\s/m, 'const __Preview = ');
    name = '__Preview';
  }
  src = src.replace(/^\s*export\s+(?=(?:async\s+)?(?:function|const|let|var|class|type|interface|enum)\b)/gm, '');
  if (!name) {
    const all = [...src.matchAll(/^\s*(?:function\s+|const\s+)([A-Z][\w$]*)/gm)];
    name = all.length ? all[all.length - 1][1] : null;
  }
  return { source: src.trim(), name: name && IDENT_RE.test(name) ? name : null };
}

const embed = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function tailwindConfig(vars) {
  const colors = {};
  const fontFamily = {};
  for (const v of vars) {
    const c = /^--color-([a-z0-9-]+)$/.exec(v.name);
    if (c) colors[c[1]] = `var(${v.name})`;
    if (v.name === '--font-heading') fontFamily.heading = ['var(--font-heading)'];
    if (v.name === '--font-body') fontFamily.body = ['var(--font-body)'];
  }
  return { theme: { extend: { colors, fontFamily } } };
}

// kind: 'react' for tsx/jsx/js/ts, 'html' for html. Returns the srcdoc string.
export function buildPreviewDoc({ code, kind = 'react', vars = [] }) {
  const safe = cleanVars(vars);
  const root = `:root{${safe.map((v) => `${v.name}:${v.value}`).join(';')}}`;
  const base = `${root}html,body{margin:0}body{font-family:var(--font-body,ui-sans-serif,system-ui,sans-serif);background:var(--color-background,#fff);color:var(--color-text,#111)}#err{margin:12px;padding:12px;border-radius:8px;background:#fde8e6;color:#8a1c12;font:13px/1.5 ui-monospace,monospace;white-space:pre-wrap}`;
  const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${attr(CSP)}"><style>${base}</style><script src="${CDN.tailwind}"></script><script>tailwind.config=${embed(tailwindConfig(safe))}</script>`;

  if (kind === 'html') {
    return `<!doctype html><html><head>${head}</head><body>${String(code || '')}</body></html>`;
  }
  const { source, name } = prepareComponent(code);
  const runner = `(function(){var err=document.getElementById('err');function show(m){err.hidden=false;err.textContent=String(m)}window.onerror=function(m){show(m)};try{var SRC=${embed(source)};var NAME=${embed(name)};if(!NAME)throw new Error('No component found. Export a default React component.');var out=Babel.transform(SRC,{presets:[['typescript',{isTSX:true,allExtensions:true}],'react'],filename:'preview.tsx'}).code;var hooks='const {useState,useEffect,useMemo,useRef,useCallback,useReducer,useId,Fragment}=React;';var C=new Function('React',hooks+out+'\\nreturn '+NAME+';')(React);ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(C))}catch(e){show(e&&e.message||e)}})();`;
  return `<!doctype html><html><head>${head}</head><body><div id="root"></div><pre id="err" role="alert" hidden></pre><script src="${CDN.react}"></script><script src="${CDN.reactDom}"></script><script src="${CDN.babel}"></script><script>${runner}</script></body></html>`;
}

// Can this fenced block be previewed, and how?
export function previewKind(lang) {
  const l = String(lang || '').toLowerCase();
  if (['tsx', 'jsx', 'js', 'ts', 'javascript', 'typescript', 'react'].includes(l)) return 'react';
  if (l === 'html') return 'html';
  return null;
}
