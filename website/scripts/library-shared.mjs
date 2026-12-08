// Parts shared by build-library.mjs and check-ui.mjs: the preview stylesheet
// (fonts, stock and fitted themes, pack tokens) and the small boot script each
// preview page runs.

import { resolve, dirname } from 'node:path';
import { fittedThemes } from '../lib/library/registry.js';
import { themeCss, PACK_TOKENS, keyframesCss } from '../lib/packs/theme.js';

export const FONT_FILES = [
  ['@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'inter.woff2', "'Inter Variable'", '100 900'],
  ...[400, 500, 600, 700].map((w) => [`@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-${w}-normal.woff2`, `plex-${w}.woff2`, "'IBM Plex Sans'", String(w)]),
];
const COLOURS = ['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'border', 'input', 'ring'];

// sources: folders Tailwind scans for class names. fonts: where the font
// files are, as the stylesheet should address them.
export function previewCss({ web, sources, fonts = 'fonts' }) {
  const fontFaces = FONT_FILES.map(([, file, family, weight]) => `@font-face { font-family: ${family}; font-style: normal; font-display: swap; font-weight: ${weight}; src: url("${fonts}/${file}") format("woff2"); }`).join('\n');
  return `@import "tailwindcss" source(none);
${sources.map((dir) => `@source "${resolve(web, dir)}";`).join('\n')}
${fontFaces}
:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0); --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0); --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0); --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0); --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0); --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0); --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0); --accent-foreground: oklch(0.205 0 0);
  --border: oklch(0.922 0 0); --input: oklch(0.922 0 0); --ring: oklch(0.708 0 0);
}
${fittedThemes().map((t) => themeCss(t, `[data-theme="${t.key}"]`)).join('\n')}
/* The dark stage the effects are shown on by default: black, with one red.
   --ring carries a warm white, as the second accent. */
[data-theme="dl"] {
  --background: #000000; --foreground: #f5f5f4;
  --card: #111113; --card-foreground: #f5f5f4;
  --popover: #111113; --popover-foreground: #f5f5f4;
  --primary: #e02424; --primary-foreground: #ffffff;
  --secondary: #111113; --secondary-foreground: #f5f5f4;
  --muted: #111113; --muted-foreground: #a8a8b3;
  --accent: #2a0d0d; --accent-foreground: #f5f5f4;
  --border: #26262b; --input: #6b6b78; --ring: #f5efe6;
  --radius: 0.75rem; --button-radius: 10px; --card-radius: 14px;
  --heading-size: 3.5rem; --heading-weight: 800; --heading-tracking: -0.035em;
  --subheading-weight: 700; --body-size: 1.0625rem;
  --font-sans: 'Inter Variable', 'Inter', ui-sans-serif, system-ui, sans-serif;
}
@theme inline {
${COLOURS.map((c) => `  --color-${c}: var(--${c});`).join('\n')}
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
${Object.entries(PACK_TOKENS).map(([k, v]) => `  --${k}: ${v};`).join('\n')}
}
${keyframesCss()}
@layer base {
  * { border-color: var(--border); }
  html { scrollbar-gutter: stable; }
  body { background: var(--background); color: var(--foreground); }
  /* In a card on /library a short section sits in the middle of the picture. */
  html[data-thumb] { scrollbar-gutter: auto; overflow: hidden; }
  html[data-thumb] body { min-height: 100vh; display: grid; align-content: center; }
  /* An effect's card is drawn by its script; the server's markup is not shown first. */
  html[data-thumb][data-script="preview-fx.js"] #root:not([data-live]) { visibility: hidden; }
  /* React Native's layout rules, for the mobile screens' previews (see
     registry/preview/shims): a View is a column flex box that does not
     shrink; text is 14px and takes no colour from the View around it. */
  .rn-view { display: flex; flex-direction: column; align-items: stretch; position: relative; box-sizing: border-box; min-width: 0; min-height: 0; flex-shrink: 0; border-width: 0; border-style: solid; }
  .rn-row { flex-direction: row; }
  .rn-press { appearance: none; background: transparent; padding: 0; margin: 0; font: inherit; color: inherit; text-align: inherit; cursor: pointer; }
  .rn-press:disabled { cursor: default; }
  .rn-press:focus-visible, .rn-input:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
  .rn-text { display: block; position: relative; min-width: 0; font-size: 14px; color: #000; white-space: pre-wrap; overflow-wrap: break-word; }
  .rn-text .rn-text { display: inline; font-size: inherit; color: inherit; }
  .rn-image { display: block; position: relative; box-sizing: border-box; flex-shrink: 0; min-width: 0; border: 0 solid var(--border); }
  .rn-scroll { overflow: hidden; scrollbar-width: none; flex-shrink: 1; }
  .rn-scroll-y { overflow-y: auto; }
  .rn-scroll-x { overflow-x: auto; flex-direction: row; }
  .rn-input { appearance: none; box-sizing: border-box; min-width: 0; margin: 0; padding: 0; border: 0 solid var(--border); background: transparent; font: inherit; font-size: 14px; color: #000; outline: none; resize: none; }
}
`;
}

// The entry files for the effects' preview pages, written out from the list
// of effects so that adding one needs no hand-kept import list.
// The motions use the same entries with their own host (hostFile, hostName)
// and their own demos folder.
export function fxEntries({ web, items, split = false, hostFile = 'registry/preview/fx-host.tsx', hostName = 'FxHost', demoOf = (e) => `registry/effects/demos/${e.slug}.tsx` }) {
  const abs = (rel) => JSON.stringify(resolve(web, rel));
  const demo = (e) => abs(demoOf(e));
  const imports = items.map((e, i) => `import D${i} from ${demo(e)};`).join('\n');
  const controls = `const controls = ${JSON.stringify(Object.fromEntries(items.map((e) => [e.slug, e.controls])))};`;
  const table = `${controls}\nconst demos = { ${items.map((e, i) => `${JSON.stringify(e.slug)}: D${i}`).join(', ')} };`;
  const host = `import * as React from "react";\nimport { ${hostName} as FxHost } from ${abs(hostFile)};\n`;
  const page = 'const page = (slug, Demo, thumb = false) => <FxHost slug={slug} controls={controls[slug]} Demo={Demo} thumb={thumb} />;\n';
  // On a card the effect is drawn fresh (it shows only the effect, not the
  // whole demo) and at a lower pixel ratio: the frame is shown at half size.
  const start = `const slug = document.documentElement.dataset.slug || "";\nconst root = document.getElementById("root");\nconst thumb = "thumb" in document.documentElement.dataset;\nconst start = (Demo) => {\n  if (thumb) {\n    Object.defineProperty(window, "devicePixelRatio", { get: () => 0.75, configurable: true });\n    root.textContent = "";\n    createRoot(root).render(page(slug, Demo, true));\n    root.dataset.live = "";\n  } else hydrateRoot(root, page(slug, Demo));\n};\n`;
  return {
    server: `import { renderToString } from "react-dom/server";\n${host}${imports}\n${table}\n${page}export const fxSlugs = Object.keys(demos);\nexport const renderFx = (slug) => renderToString(page(slug, demos[slug]));\n`,
    // split: each demo is its own chunk, fetched by the page that shows it,
    // so a card loads the shared code once and then only its own effect.
    client: split
      ? `import { hydrateRoot, createRoot } from "react-dom/client";\n${host}${controls}\nconst demos = { ${items.map((e) => `${JSON.stringify(e.slug)}: () => import(${demo(e)})`).join(', ')} };\n${page}${start}if (root && demos[slug]) demos[slug]().then((m) => start(m.default));\n`
      : `import { hydrateRoot, createRoot } from "react-dom/client";\n${host}${imports}\n${table}\n${page}${start}if (root && demos[slug]) start(demos[slug]);\n`,
  };
}

// The entry files for the mobile screens' preview pages: every demo inside
// the phone frame. One script for all of them; the cards on /library show the
// server's markup and load no script.
// An esbuild plugin for the preview bundles: where a demo imports an item's
// own file, it gets the file with the item's main component wrapped by
// live() (registry/preview/live.tsx), so the library page can change its
// props. \`items\` is every section, UI component and screen.
export function livePlugin({ web, items }) {
  const main = new Map(items.map((s) => [resolve(web, s.file), s.component]));
  const liveFile = resolve(web, 'registry/preview/live.tsx');
  return {
    name: 'dl-live',
    setup(b) {
      b.onResolve({ filter: /^\.\.?\// }, (args) => {
        if (args.namespace !== 'file' || !/(?:\/demos\/[^/]+|\/preview\/demos)\.tsx$/.test(args.importer)) return undefined;
        const base = resolve(dirname(args.importer), args.path);
        const file = [base, `${base}.tsx`, `${base}.ts`].find((f) => main.has(f));
        return file ? { path: file, namespace: 'dl-live' } : undefined;
      });
      b.onLoad({ filter: /.*/, namespace: 'dl-live' }, (args) => {
        const name = main.get(args.path);
        const real = JSON.stringify(args.path);
        return { contents: `import * as Real from ${real};\nimport { live } from ${JSON.stringify(liveFile)};\nexport * from ${real};\nexport const ${name} = live(Real.${name}, ${JSON.stringify(name)});\n`, loader: 'tsx', resolveDir: dirname(args.path) };
      });
    },
  };
}

export function appEntries({ web, items }) {
  const abs = (rel) => JSON.stringify(resolve(web, rel));
  const head = `import * as React from "react";\nimport { Phone } from ${abs('registry/preview/phone.tsx')};\n${items.map((s, i) => `import D${i} from ${abs(s.demo)};`).join('\n')}\nconst demos = { ${items.map((s, i) => `${JSON.stringify(s.slug)}: D${i}`).join(', ')} };\nconst page = (slug) => { const Demo = demos[slug]; return <Phone><Demo /></Phone>; };\n`;
  return {
    server: `import { renderToString } from "react-dom/server";\n${head}export const appSlugs = Object.keys(demos);\nexport const renderApp = (slug) => renderToString(page(slug));\n`,
    client: `import { hydrateRoot } from "react-dom/client";\nimport { LiveRoot } from ${abs('registry/preview/live.tsx')};\n${head}const names = { ${items.map((s) => `${JSON.stringify(s.slug)}: ${JSON.stringify(s.component)}`).join(', ')} };\nconst slug = document.documentElement.dataset.slug || "";\nconst root = document.getElementById("root");\nif (root && demos[slug]) hydrateRoot(root, <LiveRoot slug={slug} component={names[slug]}>{page(slug)}</LiveRoot>);\n`,
  };
}

export const bootScript = `(function(){var d=document.documentElement;function set(t){if(/^[a-z]+$/.test(t||''))d.dataset.theme=t}set(location.hash.slice(1));addEventListener('hashchange',function(){set(location.hash.slice(1))});function vars(v){var st=d.style,i=st.length;while(i--){if(st[i].indexOf('--')===0)st.removeProperty(st[i])}if(v)for(var k in v){if(/^--[a-z-]+$/.test(k)&&/^[#\\w\\s.,()%'-]+$/.test(v[k]))st.setProperty(k,v[k])}}addEventListener('message',function(e){if(e.origin===location.origin&&e.data&&e.data.dlTheme){if('dlVars' in e.data)vars(e.data.dlVars);set(e.data.dlTheme);tell()}});function tell(){if(parent!==window)parent.postMessage({dlPreview:d.dataset.slug,height:Math.ceil(document.body.getBoundingClientRect().height)},location.origin)}addEventListener('load',function(){tell();if(window.ResizeObserver)new ResizeObserver(tell).observe(document.body)});var q=location.search;if(q.indexOf('static')>=0||q.indexOf('thumb')>=0){d.dataset.thumb=''}if(q.indexOf('static')<0){var s=document.createElement('script');s.src=d.dataset.script||'preview.js';if(/\\.mjs(\\?|$)/.test(s.src))s.type='module';s.defer=true;document.head.appendChild(s)}})();`;
