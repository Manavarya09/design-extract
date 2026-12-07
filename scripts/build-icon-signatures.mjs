#!/usr/bin/env node
// Builds the bundled icon-library signature sets in src/assets/signatures/.
//
//   node scripts/build-icon-signatures.mjs            all libraries
//   node scripts/build-icon-signatures.mjs lucide fa  only those
//
// For each library it downloads the pinned npm package with `npm pack` into a
// temporary folder (needs network, npm and tar), reads the SVG files, signs
// every icon with the same function the matcher uses at run time
// (src/assets/icon-signature.js) and writes src/assets/signatures/<id>.js.
// The temporary folder is removed at the end. The output is committed; run this
// only to add a library or move to newer versions (edit SOURCES below).
//
// Only a fingerprint is kept (40 points per icon, one byte per coordinate), not
// the artwork, so nothing here reproduces an icon set. Licences and attribution
// are written into each generated file.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sanitizeSvg } from '../src/assets/svg-sanitize.js';
import { SIGNATURE_POINTS, signatureOfTree, signatureToBase64 } from '../src/assets/icon-signature.js';

export const SOURCES = [
  {
    id: 'lucide', name: 'Lucide', url: 'https://lucide.dev', pkg: 'lucide-static', version: '1.67.0', license: 'ISC',
    defaults: { style: 'stroke', grid: 24, strokeWidth: 2, linecap: 'round', linejoin: 'round' },
    variants: [{ id: 'outline', dir: 'package/icons' }],
  },
  {
    id: 'heroicons', name: 'Heroicons', url: 'https://heroicons.com', pkg: 'heroicons', version: '2.2.0', license: 'MIT',
    defaults: { style: 'stroke', grid: 24, strokeWidth: 1.5, linecap: 'round', linejoin: 'round' },
    variants: [{ id: 'outline', dir: 'package/24/outline' }, { id: 'solid', dir: 'package/24/solid' }],
  },
  {
    id: 'tabler', name: 'Tabler Icons', url: 'https://tabler.io/icons', pkg: '@tabler/icons', version: '3.50.0', license: 'MIT',
    defaults: { style: 'stroke', grid: 24, strokeWidth: 2, linecap: 'round', linejoin: 'round' },
    variants: [{ id: 'outline', dir: 'package/icons/outline' }, { id: 'filled', dir: 'package/icons/filled' }],
  },
  {
    id: 'material', name: 'Material Symbols', url: 'https://fonts.google.com/icons', pkg: '@material-symbols/svg-400', version: '0.48.2', license: 'Apache-2.0',
    defaults: { style: 'fill', grid: 24 },
    variants: [{ id: 'outlined', dir: 'package/outlined', skip: /-fill$/ }, { id: 'filled', dir: 'package/outlined', only: /-fill$/, strip: /-fill$/ }],
  },
  {
    id: 'phosphor', name: 'Phosphor Icons', url: 'https://phosphoricons.com', pkg: '@phosphor-icons/core', version: '2.1.1', license: 'MIT',
    defaults: { style: 'fill', grid: 256 },
    variants: [
      { id: 'regular', dir: 'package/assets/regular' },
      { id: 'bold', dir: 'package/assets/bold', strip: /-bold$/ },
      { id: 'fill', dir: 'package/assets/fill', strip: /-fill$/ },
    ],
  },
  {
    id: 'fontawesome', name: 'Font Awesome Free', url: 'https://fontawesome.com', pkg: '@fortawesome/fontawesome-free', version: '7.3.1',
    license: 'CC-BY-4.0 (icons); attribution: Font Awesome Free by Fonticons, Inc., https://fontawesome.com/license/free',
    defaults: { style: 'fill', grid: 512 },
    variants: [{ id: 'solid', dir: 'package/svgs/solid' }, { id: 'regular', dir: 'package/svgs/regular' }, { id: 'brands', dir: 'package/svgs/brands' }],
  },
];

/**
 * Sign a list of { name, variant, svg } entries. Icons whose signature is
 * identical to an earlier one in the same variant are folded in as aliases.
 * Returns { lines, stats }, lines being "name|variantIndex|base64[|alias,alias]".
 */
export function signEntries(entries, variantIds) {
  const seen = new Map(); // variant + sig -> index in out
  const out = [];
  const stats = { signed: 0, skipped: 0, aliases: 0 };
  for (const e of entries) {
    const r = sanitizeSvg(e.svg, { maxBytes: 400 * 1024 });
    const sig = r.ok ? signatureOfTree(r.root) : null;
    if (!sig) { stats.skipped++; continue; }
    const b64 = signatureToBase64(sig);
    const vi = variantIds.indexOf(e.variant);
    const key = `${vi}|${b64}`;
    if (seen.has(key)) {
      out[seen.get(key)].aliases.push(e.name);
      stats.aliases++;
      continue;
    }
    seen.set(key, out.length);
    out.push({ name: e.name, vi, b64, aliases: [] });
    stats.signed++;
  }
  const lines = out.map((o) => [o.name, o.vi, o.b64, ...(o.aliases.length ? [o.aliases.join(',')] : [])].join('|'));
  return { lines, stats };
}

function render(spec, lines, stats) {
  const meta = {
    id: spec.id, name: spec.name, url: spec.url, package: spec.pkg, version: spec.version, license: spec.license,
    points: SIGNATURE_POINTS, defaults: spec.defaults, variants: spec.variants.map((v) => v.id), count: stats.signed,
  };
  return `// Generated by scripts/build-icon-signatures.mjs from ${spec.pkg}@${spec.version} (${spec.license}). Do not edit.\n`
    + `// A fingerprint of each icon (${SIGNATURE_POINTS} outline points), not the artwork. Format of icons[]: name|variant index|base64 points[|aliases].\n`
    + `export default ${JSON.stringify({ ...meta, icons: '@@ICONS@@' }, null, 2).replace('"@@ICONS@@"', `[\n${lines.map((l) => `    ${JSON.stringify(l)}`).join(',\n')}\n  ]`)};\n`;
}

function readEntries(root, spec) {
  const entries = [];
  for (const v of spec.variants) {
    const dir = join(root, v.dir);
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.svg')).sort()) {
      let name = f.replace(/\.svg$/, '');
      if (v.skip?.test(name)) continue;
      if (v.only && !v.only.test(name)) continue;
      if (v.strip) name = name.replace(v.strip, '');
      entries.push({ name, variant: v.id, svg: readFileSync(join(dir, f), 'utf8') });
    }
  }
  return entries;
}

async function main(argv) {
  const only = new Set(argv);
  const outDir = resolve(fileURLToPath(new URL('../src/assets/signatures/', import.meta.url)));
  mkdirSync(outDir, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), 'dl-icons-'));
  try {
    for (const spec of SOURCES) {
      if (only.size && !only.has(spec.id)) continue;
      const dest = join(tmp, spec.id);
      mkdirSync(dest, { recursive: true });
      process.stdout.write(`${spec.id}: fetching ${spec.pkg}@${spec.version} ... `);
      const tgz = execFileSync('npm', ['pack', `${spec.pkg}@${spec.version}`, '--silent', '--pack-destination', dest], { encoding: 'utf8' }).trim().split('\n').pop();
      execFileSync('tar', ['-xzf', join(dest, tgz), '-C', dest]);
      const { lines, stats } = signEntries(readEntries(dest, spec), spec.variants.map((v) => v.id));
      writeFileSync(join(outDir, `${spec.id}.js`), render(spec, lines, stats));
      console.log(`${stats.signed} signed, ${stats.aliases} aliases, ${stats.skipped} skipped`);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((err) => { console.error(err); process.exitCode = 1; });
}
