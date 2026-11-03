// From a collection (src/assets/collect.js) to a finished pack: the manifest
// the project page shows and the ZIP the customer downloads.
//
// Nothing here touches the network; the collector already did all fetching
// through the guarded page. This turns what it found into files, enforcing the
// zip's file and size caps.

import JSZip from 'jszip';
import { ASSET_LIMITS } from '../../../src/assets/limits.js';
import { dedupeIcons, nameIcons, normalizeIcon, summarizeIconStyle } from '../../../src/assets/icon-set.js';
import { matchIcons, loadLibrary } from '../../../src/assets/icon-match.js';
import { LIBRARY_IDS } from '../../../src/assets/signatures/index.js';
import { buildSprite, slugify } from '../../../src/assets/svg-sprite.js';
import { summarizeImageTreatment } from '../../../src/assets/image-treatment.js';
import { pickBrandColor } from '../../../src/assets/brand-color.js';
import { sanitizeSvg } from '../../../src/assets/svg-sanitize.js';
import { svgTone } from '../../../src/assets/svg-tone.js';
import { buildLogoKit } from './kit.js';

const MANIFEST_ICON_BYTES = 3 * 1024 * 1024;

function extOf(file) {
  return file.ext || 'bin';
}

/**
 * options: { host, now, projectPrimary (hex), limits }
 * Returns { manifest, zip (Buffer), sheetHtml }.
 */
export async function buildPack(collection, options = {}) {
  const limits = { ...ASSET_LIMITS, ...(options.limits || {}) };
  const host = options.host || collection.page?.host || 'site';
  const generatedAt = new Date(options.now || Date.now()).toISOString();
  const entries = []; // { path, data, type, note }
  const used = new Set();
  const addFile = (dir, name, data, type, note) => {
    const m = /^(.*?)(\.[a-z0-9]+)?$/i.exec(name);
    let path = `${dir}/${name}`;
    for (let i = 2; used.has(path); i++) path = `${dir}/${m[1]}-${i}${m[2] || ''}`;
    used.add(path);
    entries.push({ path, data, type, note });
    return path;
  };

  // ----- icons -----
  // The site's own logo, drawn again as a small inline mark, belongs with the logos.
  const logoKeys = new Set();
  for (const c of [collection.logos?.primary, collection.logos?.dark, ...(collection.logos?.alternates || [])]) {
    if (!c?.svg) continue;
    const n = normalizeIcon({ svg: c.svg }, { maxBytes: 400 * 1024 });
    if (n) logoKeys.add(n.key);
  }
  const deduped = dedupeIcons(collection.icons || [], { max: limits.icons, maxBytes: limits.iconBytes, exclude: logoKeys });
  const matching = await matchIcons(deduped.icons.map((i) => ({
    id: i.id, sig: i.signature,
    style: { mode: i.style.mode, strokeWidth: i.style.strokeWidth24, linecap: i.style.linecap, grid: i.style.grid },
  })));
  const names = nameIcons(deduped.icons, matching.perIcon);
  const libInfo = {};
  for (const id of LIBRARY_IDS) {
    const lib = await loadLibrary(id);
    libInfo[id] = { name: lib.name, url: lib.url, license: lib.license, version: lib.version };
  }

  let manifestBytes = 0;
  const icons = deduped.icons.map((icon, i) => {
    const m = matching.perIcon.get(icon.id);
    const rec = {
      id: icon.id, name: names[i], file: `icons/svg/${names[i]}.svg`, viewBox: icon.viewBox.join(' '), ...(icon.color && { color: icon.color }),
      style: icon.style, uses: icon.uses, sizes: icon.sizes, sources: icon.sources, contexts: icon.contexts,
      match: m ? { library: m.library, libraryName: m.libraryName, name: m.name, variant: m.variant, tier: m.tier, similarity: m.similarity, others: m.others } : null,
    };
    manifestBytes += icon.svg.length;
    rec.svg = manifestBytes <= MANIFEST_ICON_BYTES ? icon.svg : null;
    return rec;
  });
  deduped.icons.forEach((icon, i) => addFile('icons/svg', `${names[i]}.svg`, icon.svg, 'image/svg+xml'));
  const sprite = buildSprite(deduped.icons.map((icon, i) => ({ name: names[i], svg: icon.svg })));
  if (icons.length) addFile('icons', 'sprite.svg', sprite.sprite, 'image/svg+xml', 'All icons as <symbol>s');
  const style = summarizeIconStyle(deduped.icons);

  // Small svgs that are not interface icons: payment-method and customer logos,
  // pieces of product illustrations. Kept apart so the icon set stays clean.
  const graphicNames = new Set();
  const graphics = deduped.graphics.map((g) => {
    let name = slugify(g.hint, `graphic-${g.hash}`);
    for (let i = 2; graphicNames.has(name); i++) name = `${slugify(g.hint, `graphic-${g.hash}`)}-${i}`;
    graphicNames.add(name);
    const file = addFile('other-graphics', `${name}.svg`, g.svg, 'image/svg+xml', g.reason);
    return { id: g.id, name, file, reason: g.reason, uses: g.uses, viewBox: g.viewBox.join(' ') };
  });

  // ----- logos, favicons, social images -----
  const logos = collection.logos || {};
  const logoRecords = [];
  const addLogo = (c, role) => {
    if (!c) return;
    const base = `${role}-${slugify(c.zone || 'page')}`;
    let path = null;
    if (c.svg) path = addFile('logos', `${base}.svg`, c.svg, 'image/svg+xml');
    else if (c.bytes) path = addFile('logos', `${base}.${extOf(c)}`, Buffer.from(c.bytes), c.fileType || 'application/octet-stream');
    else return;
    logoRecords.push({
      role, file: path, kind: c.svg ? 'svg' : 'raster', tone: c.tone || null, zone: c.zone || null,
      size: c.rect ? { w: c.rect.w, h: c.rect.h } : null, pixels: c.pixels || null,
      how: c.how || null, adaptive: c.tone === 'adaptive',
    });
  };
  addLogo(logos.primary, 'primary');
  addLogo(logos.dark, 'dark');
  (logos.alternates || []).forEach((c, i) => addLogo(c, c.role || `alt${i + 1}`));

  const fileRecords = [];
  for (const f of collection.files || []) {
    const dir = /^(og|twitter)/.test(f.role) ? 'social' : 'favicons';
    const size = f.width && f.height ? `-${f.width}x${f.height}` : '';
    const path = addFile(dir, `${f.role}${size}.${f.ext}`, f.buffer, f.type);
    fileRecords.push({ role: f.role, file: path, type: f.type, width: f.width, height: f.height, bytes: f.size, source: f.url });
  }

  // ----- images -----
  const imageTreatment = summarizeImageTreatment(collection.images || []);

  // ----- logo kit -----
  let logoColors = [];
  if (logos.primary?.svg) {
    const r = sanitizeSvg(logos.primary.svg);
    if (r.ok) logoColors = svgTone(r.root).colors;
  }
  const brandColor = pickBrandColor({
    hints: collection.brand?.colorHints || [], logoColors, primary: options.projectPrimary,
    accents: collection.accents || [],
  });
  let kit = null;
  let sheetHtml = null;
  if (logos.primary) {
    try {
      const built = await buildLogoKit({ host, generatedAt, primary: logos.primary, dark: logos.dark, brand: brandColor });
      if (built.ok) {
        kit = built.kit;
        sheetHtml = built.sheetHtml;
        for (const f of built.files) { used.add(f.path); entries.push(f); }
      }
    } catch (err) {
      console.error('[assets] logo kit failed', err?.message);
    }
  }

  // ----- manifest -----
  const manifest = {
    version: 1,
    generatedAt,
    host,
    url: collection.url,
    page: { title: collection.page?.title || '', siteName: collection.page?.siteName || '' },
    counts: {
      icons: icons.length, iconsFound: deduped.total, iconsUnique: deduped.unique, iconsDropped: deduped.dropped,
      graphics: graphics.length, logoRepeats: deduped.excluded,
      logos: logoRecords.length, files: fileRecords.length, images: imageTreatment.count,
    },
    icons,
    iconStyle: style,
    graphics,
    library: {
      verdict: matching.verdict,
      libraries: matching.libraries.map((l) => ({ id: l.id, name: l.name, exact: l.exact, close: l.close, share: l.share })),
      sets: libInfo,
    },
    logos: { items: logoRecords, notes: logos.notes || [] },
    brand: {
      colorHints: (collection.brand?.colorHints || []).map((h) => ({ source: h.source, hex: h.hex })),
      manifest: collection.brand?.manifest || null,
    },
    files: fileRecords,
    imageTreatment,
    logoKit: kit,
    caps: collection.caps ? { fetches: collection.caps.fetches, bytes: collection.caps.bytes, navFallbacks: collection.caps.navFallbacks } : null,
    skipped: (collection.skipped || []).slice(0, 30),
    zip: null,
  };

  // ----- readme, zip -----
  const kitNote = kit
    ? `logo-kit/          start here: logo.svg, one-colour black and white, on ${kit.brand.hex}, PNGs, and logo-usage-sheet.html (clear space ${kit.clearSpace.unit}px, minimum ${kit.minimumSize.width}px wide)`
    : 'logo-kit/          (not made: no logo was found)';
  const libLine = matching.verdict
    ? `The icons match ${matching.verdict.name}${matching.verdict.variant ? ` (${matching.verdict.variant})` : ''}: ${matching.verdict.exact} of ${matching.verdict.total} are exact. Using the library itself is easier than these files.`
    : 'The icons do not match one public library closely: they look custom. Exact matches to a library, where any, are named after it.';
  const readme = [
    `Asset pack for ${host}`,
    `Made by designlang from ${collection.url || host} on ${generatedAt.slice(0, 10)}`,
    '',
    'WHAT IS IN HERE',
    kitNote,
    `icons/svg/         ${icons.length} interface icons, one SVG each, named after what they do where that was known`,
    '                   (single-colour icons use currentColor: they take the text colour wherever you put them)',
    `icons/sprite.svg   the same icons as <symbol>s: <svg><use href="sprite.svg#name"/></svg>`,
    `logos/             ${logoRecords.length} logo file${logoRecords.length === 1 ? '' : 's'} exactly as the site serves them${logos.dark ? ', including its dark-mode version' : ''}`,
    `favicons/          ${fileRecords.filter((f) => !/^(og|twitter)/.test(f.role)).length} favicon and app icon files (named by role and pixel size)`,
    `social/            ${fileRecords.filter((f) => /^(og|twitter)/.test(f.role)).length} Open Graph / Twitter share image${fileRecords.filter((f) => /^(og|twitter)/.test(f.role)).length === 1 ? '' : 's'}`,
    graphics.length ? `other-graphics/    ${graphics.length} small SVGs that are not interface icons (payment and customer logos, illustration parts), kept apart` : null,
    'manifest.json      everything above as data: sizes, colours, where each icon was used, library matches',
    '',
    'ICON STYLE',
    style.guidance,
    libLine,
    '',
    'NOTES',
    'Logos and icons belong to their owners. This pack records what the public site serves, for the owner\'s own use or as reference.',
    'Library matching compares shapes with Lucide, Heroicons, Tabler, Material Symbols, Phosphor and Font Awesome Free; their licences are in manifest.json.',
    '',
  ].filter((l) => l !== null).join('\n');

  const zip = new JSZip();
  let total = 0;
  let count = 0;
  const dropped = [];
  const put = (path, data, force = false) => {
    const size = Buffer.byteLength(data);
    if (!force && (count >= limits.zipFiles || total + size > limits.zipBytes)) { dropped.push(path); return; }
    zip.file(path, data);
    total += size;
    count++;
  };
  for (const e of entries) put(e.path, e.data);
  manifest.zip = { files: count, bytes: total, dropped: dropped.length };
  manifest.fileList = entries.filter((e) => !dropped.includes(e.path)).map((e) => ({ path: e.path, type: e.type, bytes: Buffer.byteLength(e.data), note: e.note || null }));
  put('README.txt', readme, true);
  put('manifest.json', JSON.stringify({ ...manifest, icons: icons.map(({ svg, ...rest }) => rest) }, null, 2), true);
  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  return { manifest, zip: buffer, sheetHtml };
}
