// The static export: the whole docs site as a ZIP the owner can host anywhere
// (any static host, an S3 bucket, a folder opened from disk). It uses the same
// renderer, stylesheet and script as the hosted site, so the pages match.
//
//   index.html, colors.html, ...   one file per page, links between them relative
//   assets/site.css, site.js       the theme and the search/theme behaviour
//   downloads/...                  the tokens in every format
//   data/design.json               the document the pages are drawn from
//   README.txt                     how to host it

import JSZip from 'jszip';
import { normalizeBrand } from './brand.js';
import { renderApp, esc } from './render.js';
import { boot } from './runtime.js';
import { buildCss } from './styles.js';
import { availablePages } from './refs.js';
import { cleanTokenMap } from './token-values.js';

export const pageFile = (id) => (id === 'overview' ? 'index.html' : `${id}.html`);

function htmlDocument({ title, brand, body, description }) {
  const theme = brand.mode === 'light' || brand.mode === 'dark' ? ` data-theme="${brand.mode}"` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="stylesheet" href="assets/site.css">
</head>
<body style="margin:0">
<div class="ds-root"${theme}>
${body}
</div>
<script src="assets/site.js"></script>
</body>
</html>
`;
}

const README = (title) => `${title} design system docs
${'='.repeat(String(title).length + 19)}

This folder is a static website. It needs no build step and no server code.

To host it, upload the whole folder to any static host (Netlify, Cloudflare
Pages, GitHub Pages, S3, nginx) and open index.html. You can also open
index.html straight from disk.

  assets/    stylesheet and script (theme toggle and search)
  downloads/ the design tokens in every format
  data/      the data the pages are drawn from

The pages are a snapshot of the hosted site at the time you exported them.
Export again from designlang.app to refresh them.
`;

/**
 * assembleSite({ title, doc, brand, version, changes, downloads }) -> { 'index.html': ..., ... }
 * A plain map of file name to string, so it can be tested without zipping.
 */
export function assembleSite({ title, doc, brand: brandInput, version = null, changes = [], downloads = {} }) {
  const brand = normalizeBrand(brandInput);
  const files = {};
  const pages = availablePages(doc, { changes: changes.filter((c) => c.change).length });
  const description = `Design system documentation for ${title}: colours, typography, spacing, motion and components.`;
  for (const p of pages) {
    const { html, title: pageTitle } = renderApp(doc, {
      site: { title }, brand, page: p.id, version, versions: [], picked: false, changes,
      href: (id) => pageFile(id),
      fileHref: (name) => `downloads/${name}`,
      files: Object.keys(downloads),
      mode: 'export',
    });
    files[pageFile(p.id)] = htmlDocument({ title: pageTitle, brand, body: html, description });
  }
  files['assets/site.css'] = buildCss(brand);
  files['assets/site.js'] = `(${boot.toString()})();\n`;
  for (const [name, content] of Object.entries(downloads)) files[`downloads/${name}`] = content;
  files['data/design.json'] = JSON.stringify({ ...doc, tokens: cleanTokenMap(doc.tokens) }, null, 2);
  files['README.txt'] = README(title);
  return files;
}

// The ZIP as a Buffer. Dates are fixed so the same site always zips to the same bytes.
export async function zipSite(input) {
  const files = assembleSite(input);
  const zip = new JSZip();
  const date = new Date('2026-01-01T00:00:00Z');
  for (const name of Object.keys(files).sort()) zip.file(name, files[name], { date });
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}
