// Parts shared by build-library.mjs and check-ui.mjs: the preview stylesheet
// (fonts, stock and fitted themes, pack tokens) and the small boot script each
// preview page runs.

import { resolve } from 'node:path';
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
}
`;
}

export const bootScript = `(function(){var d=document.documentElement;function set(t){if(/^[a-z]+$/.test(t||''))d.dataset.theme=t}set(location.hash.slice(1));addEventListener('hashchange',function(){set(location.hash.slice(1))});addEventListener('message',function(e){if(e.origin===location.origin&&e.data&&e.data.dlTheme){set(e.data.dlTheme);tell()}});function tell(){if(parent!==window)parent.postMessage({dlPreview:d.dataset.slug,height:Math.ceil(document.body.getBoundingClientRect().height)},location.origin)}addEventListener('load',function(){tell();if(window.ResizeObserver)new ResizeObserver(tell).observe(document.body)});if(location.search.indexOf('static')>=0){d.dataset.thumb=''}else{var s=document.createElement('script');s.src=d.dataset.script||'preview.js';s.defer=true;document.head.appendChild(s)}})();`;
