// Stack X-ray: the browser half. Gathers the signals detectStack() reads.
//
//   const capture = attachStackCapture(page);   // before page.goto
//   ...navigate...
//   signals = await collectStackSignals(page, capture, { cssCoverage });
//
// Everything goes through the page's own network, so a hosted run's request
// guard and egress proxy apply to it like any other request. Script bodies are
// reduced to a few snippets as they arrive (scanScript) and never kept.

import { scanScript, scanStylesheet } from './engine.js';

const MAX_SCRIPTS = 50;
const MAX_SCRIPT_BYTES = 2_500_000;
const MAX_HTML = 220_000;
const HTML_TAIL = 60_000;   // of MAX_HTML: router contexts and hydration data sit at the end of <body>

// Ad, tag and pixel hosts. Their bundles never carry the site's own stack, and
// on a marketing page they can fill the whole script budget before the app's
// chunks load, so they are not scanned or counted.
const TRACKER_HOST = /(?:^|\.)(?:facebook\.net|facebook\.com|googletagmanager\.com|google-analytics\.com|doubleclick\.net|googlesyndication\.com|googleadservices\.com|licdn\.com|linkedin\.com|bing\.com|clarity\.ms|hotjar\.com|tiktok\.com|twitter\.com|ads-twitter\.com|redditstatic\.com|snapchat\.com|pinimg\.com|quora\.com|criteo\.(?:com|net)|taboola\.com|outbrain\.com|adroll\.com|hubspot\.com|hs-scripts\.com|hs-analytics\.net|cookielaw\.org|onetrust\.com|cookiebot\.com|segment\.(?:com|io)|intercom(?:cdn)?\.(?:io|com)|demdex\.net|omtrdc\.net|6sc\.co|bizible\.com|marketo\.(?:net|com)|g2crowd\.com|qualified\.com|drift\.com|zdassets\.com)$/i;

function isTracker(url) {
  try { return TRACKER_HOST.test(new URL(url).hostname); } catch { return false; }
}
const MAX_CLASS_TOKENS = 8000;

// [global name, dotted path to its version or null]
const GLOBALS = [
  ['React', 'version'], ['Vue', 'version'], ['jQuery', 'fn.jquery'], ['gsap', 'version'], ['THREE', 'REVISION'],
  ['Alpine', 'version'], ['htmx', 'version'], ['bootstrap', 'Tooltip.VERSION'], ['anime', 'version'],
  ['next', 'version'], ['Sentry', 'SDK_VERSION'], ['posthog', 'LIB_VERSION'], ['DD_RUM', 'version'],
  ['angular', 'version.full'], ['__svelte', null], ['AOS', null], ['TweenMax', null], ['bodymovin', null],
  ['$nuxt', null], ['__NUXT__', null], ['___gatsby', null], ['_remixContext', null], ['Shopify', null],
  ['gtag', null], ['mixpanel', null], ['amplitude', null], ['hj', null], ['wixBiSession', null],
  ['_$HY', null], ['__PREACT_DEVTOOLS__', null], ['__VINEXT_HYDRATED_AT', null], ['__reactRouterContext', null],
  ['Turbo', null],
];

/** Start listening for the document headers and script bodies. Call before navigating. */
export function attachStackCapture(page) {
  const state = { headers: null, js: [], pending: [], scripts: 0 };
  page.on('response', (res) => {
    try {
      const req = res.request();
      const type = req.resourceType();
      if (type === 'document' && req.frame() === page.mainFrame()) {
        // A redirect hop (http -> https, apex -> www, a geo redirect) carries
        // the redirector's headers, not the page's. Keep the last real answer.
        const status = res.status();
        if (status < 300 || status >= 400) state.headers = res.headers();
      } else if (type === 'script' && state.scripts < MAX_SCRIPTS && !isTracker(res.url())) {
        state.scripts++;
        state.pending.push(
          res.body().then((buf) => {
            if (buf.length > MAX_SCRIPT_BYTES) return;
            for (const s of scanScript(buf.toString('utf8'))) state.js.push(s);
          }).catch(() => {}),
        );
      }
    } catch { /* detection is best effort */ }
  });
  return state;
}

/* eslint-disable no-undef */
function readInPage({ globals, maxHtml, htmlTail, maxTokens }) {
  const attr = (el, n) => el.getAttribute(n) || '';
  const whole = document.documentElement.outerHTML;
  const out = {
    // Head and tail: the start has metas and links, the end has the scripts
    // that carry router and hydration context.
    html: whole.length <= maxHtml ? whole : `${whole.slice(0, maxHtml - htmlTail)}\n<!-- ... -->\n${whole.slice(-htmlTail)}`,
    scripts: Array.from(document.scripts).map((s) => s.src).filter(Boolean).slice(0, 300),
    styles: Array.from(document.querySelectorAll('link[rel~="stylesheet"]')).map((l) => l.href).filter(Boolean).slice(0, 150),
    links: [
      ...Array.from(document.querySelectorAll('link[href]:not([rel~="stylesheet"])')).map((l) => l.href),
      ...Array.from(document.querySelectorAll('img[src],iframe[src],source[src]')).map((e) => e.src),
    ].filter(Boolean).slice(0, 400),
    metas: Array.from(document.querySelectorAll('meta[name],meta[property]'))
      .map((m) => ({ name: m.getAttribute('name') || m.getAttribute('property'), content: m.getAttribute('content') || '' })).slice(0, 80),
    globals: {},
  };
  const tokens = new Set();
  for (const el of Array.from(document.querySelectorAll('[class]')).slice(0, 6000)) {
    for (const t of attr(el, 'class').split(/\s+/)) {
      if (t) tokens.add(t);
      if (tokens.size >= maxTokens) break;
    }
    if (tokens.size >= maxTokens) break;
  }
  out.classes = Array.from(tokens);

  for (const [name, path] of globals) {
    try {
      const v = window[name];
      if (v === undefined || v === null) continue;
      if (name === '__svelte') {
        const set = v.v;
        out.globals[name] = set && typeof set.values === 'function' ? String(set.values().next().value || true) : true;
        continue;
      }
      if (!path) { out.globals[name] = true; continue; }
      const ver = path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), v);
      out.globals[name] = typeof ver === 'string' || typeof ver === 'number' ? String(ver) : true;
    } catch { /* a getter that throws is not a detection */ }
  }
  // React keeps a marker on the root DOM node it mounted into.
  try {
    const roots = [document.getElementById('root'), document.getElementById('__next'), document.getElementById('app'), document.body.firstElementChild];
    if (roots.some((r) => r && Object.keys(r).some((k) => k.startsWith('__reactContainer$') || k === '_reactRootContainer'))) out.globals.__reactContainer = true;
  } catch { /* ignore */ }
  return out;
}
/* eslint-enable no-undef */

/** The signals object for detectStack(). Never throws. */
export async function collectStackSignals(page, capture, { cssCoverage = [] } = {}) {
  let page_ = null;
  try {
    page_ = await page.evaluate(readInPage, { globals: GLOBALS, maxHtml: MAX_HTML, htmlTail: HTML_TAIL, maxTokens: MAX_CLASS_TOKENS });
  } catch { return null; }
  if (capture?.pending?.length) await Promise.race([Promise.allSettled(capture.pending), new Promise((r) => setTimeout(r, 4000))]);
  const g = page_.globals || {};
  if (typeof g.THREE === 'string' && /^\d+$/.test(g.THREE)) g.THREE = `0.${g.THREE}.0`;
  const css = [];
  for (const sheet of cssCoverage) for (const s of scanStylesheet(sheet?.text || '')) css.push(s);
  return {
    url: page.url(),
    ...page_,
    globals: g,
    css: css.join('\n'),
    js: (capture?.js || []).join('\n'),
    headers: capture?.headers || {},
  };
}
