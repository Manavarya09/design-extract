// The logo kit: from the primary logo (and the dark one if the site has it) to
// a folder of files and the one-page usage sheet.
//
//   vector logo   -> tight viewBox, mono black, mono white, on the brand colour, PNG renders
//   raster logo   -> traced to a vector when it is a flat logo and the trace
//                    checks out, otherwise kept as a raster with PNG versions
//                    where the logo can be separated from its background
//
// Every step that can fail is caught and turned into a note; the kit never
// throws for a logo it cannot improve, it just says what it kept.

import sharp from 'sharp';
import { sanitizeSvg } from '../../../src/assets/svg-sanitize.js';
import { fitViewBox, monoSvg, onBackgroundSvg, viewBoxOf } from '../../../src/assets/svg-recolor.js';
import { computeClearSpace, judgeObserved, minimumSize } from '../../../src/assets/clear-space.js';
import { inkFor } from '../../../src/assets/brand-color.js';
import { buildUsageSheet } from '../../../src/assets/usage-sheet.js';
import { imageInfo } from '../../../src/assets/image-info.js';
import {
  decodeRgba, deriveAlpha, monoPng, plateOnColor, renderSvgPng, survivalCurve, traceRaster, trimToInk,
} from './raster.js';

const DIR = 'logo-kit';
const MAX_EMBED = 300 * 1024;

const dataUri = (buf, type) => `data:${type};base64,${Buffer.from(buf).toString('base64')}`;

async function embeddable(buffer, type) {
  if (buffer.length <= MAX_EMBED && type !== 'image/x-icon') return { src: dataUri(buffer, type) };
  try {
    const png = await sharp(buffer).resize({ width: 480, withoutEnlargement: true }).png().toBuffer();
    return png.length <= MAX_EMBED * 2 ? { src: dataUri(png, 'image/png') } : null;
  } catch { return null; }
}

/**
 * input: {
 *   host, generatedAt,
 *   primary: candidate { svg? | bytes?, ext?, fileType?, rect?, observed?, tone? },
 *   dark: candidate | null,
 *   brand: { hex, source },
 * }
 * Returns { ok, reason?, files: [{ path, data, type, note }], kit, sheetHtml }.
 */
export async function buildLogoKit(input) {
  const { host, primary, dark, brand } = input;
  const notes = [];
  const files = [];
  const add = (name, data, type, note) => files.push({ path: `${DIR}/${name}`, data, type, note });
  const variants = [];

  if (!primary || (!primary.svg && !primary.bytes)) return { ok: false, reason: 'no_logo', files: [], kit: null, sheetHtml: null };
  const ink = inkFor(brand.hex);
  const brandFull = { ...brand, ink };

  let masterSvg = null; // vector master
  let traced = null;
  let alphaImg = null; // { alpha, width, height } for raster masters
  let rasterBuf = null;
  let rasterInfo = null;

  if (primary.svg) {
    const r = sanitizeSvg(primary.svg, { maxBytes: 400 * 1024 });
    if (!r.ok) return { ok: false, reason: 'unsafe_svg', files: [], kit: null, sheetHtml: null };
    const fit = fitViewBox(r.root);
    masterSvg = fit ? fit.svg : r.svg;
    if (!fit) notes.push('The SVG has no measurable drawing (text only?), so its original viewBox was kept.');
  } else {
    rasterBuf = Buffer.from(primary.bytes);
    rasterInfo = imageInfo(rasterBuf);
    add(`logo-source.${rasterInfo?.ext || 'png'}`, rasterBuf, rasterInfo?.type || 'image/png', 'The original raster file');
    const t = await traceRaster(rasterBuf).catch(() => ({ ok: false, reason: 'trace_failed' }));
    if (t.ok) {
      traced = t;
      masterSvg = t.svg;
      notes.push(`Vectorised from a raster (${t.colors.length} colour${t.colors.length === 1 ? '' : 's'}, ${Math.round(t.iou * 100)}% pixel overlap with the original). Check curves before print use.`);
    } else {
      const why = {
        too_small: 'it is too small to trace cleanly', busy_background: 'it sits on a photo or busy background',
        too_many_colours: 'it has too many colours (a gradient or photo)', trace_inaccurate: 'the trace did not match the original closely enough',
      }[t.reason] || 'it could not be traced';
      notes.push(`Kept as a raster: ${why}.`);
    }
  }

  // Size on the page (px) is what the clear space is expressed in.
  let nativeW; let nativeH;
  if (masterSvg) {
    const vb = viewBoxOf(sanitizeSvg(masterSvg).root);
    [nativeW, nativeH] = vb ? [vb[2], vb[3]] : [primary.rect?.w || 120, primary.rect?.h || 40];
  } else {
    [nativeW, nativeH] = [rasterInfo?.width || primary.pixels?.w || 200, rasterInfo?.height || primary.pixels?.h || 60];
  }
  const pageW = primary.rect?.w > 0 ? primary.rect.w : nativeW;
  // The width on the page is reliable; the height follows the drawing, since the
  // element's own box often carries padding the tight viewBox no longer has.
  const pageH = masterSvg || !(primary.rect?.h > 0) ? (pageW * nativeH) / nativeW : primary.rect.h;

  const clear = computeClearSpace({ width: pageW, height: pageH });
  const judged = primary.observed ? judgeObserved(clear, primary.observed) : null;

  const sheet = { mark: null, black: null, white: null, onBrand: null, dark: null };
  let survival = [];

  if (masterSvg) {
    const root = sanitizeSvg(masterSvg).root;
    const vb = viewBoxOf(root) || [0, 0, nativeW, nativeH];
    add('logo.svg', masterSvg, 'image/svg+xml', traced ? 'Traced vector master' : 'Master, viewBox fitted to the drawing');
    variants.push({ name: 'primary', file: `${DIR}/logo.svg`, kind: 'vector' });
    sheet.mark = { svg: masterSvg };

    const black = monoSvg(root, '#000000');
    const white = monoSvg(root, '#ffffff');
    add('logo-mono-black.svg', black, 'image/svg+xml', 'One colour, black');
    add('logo-mono-white.svg', white, 'image/svg+xml', 'One colour, white (reversed)');
    variants.push({ name: 'mono-black', file: `${DIR}/logo-mono-black.svg`, kind: 'vector' }, { name: 'reversed', file: `${DIR}/logo-mono-white.svg`, kind: 'vector' });
    sheet.black = { svg: black };
    sheet.white = { svg: white };

    const padVb = clear.unit * (vb[2] / pageW);
    const plateInk = ink === '#ffffff' ? white : black;
    const plate = onBackgroundSvg(plateInk, vb, { color: brand.hex, padding: padVb });
    add('logo-on-brand.svg', plate, 'image/svg+xml', `On ${brand.hex}, with clear space`);
    variants.push({ name: 'on-brand', file: `${DIR}/logo-on-brand.svg`, kind: 'vector' });
    sheet.onBrand = { svg: plate };

    try {
      add('logo-512.png', await renderSvgPng(masterSvg, 512), 'image/png', 'Transparent PNG, 512 px wide');
      add('logo-on-brand-1024.png', await renderSvgPng(plate, 1024), 'image/png', 'On the brand colour, 1024 px wide');
    } catch { notes.push('PNG renders could not be drawn from the SVG.'); }

    try { survival = await survivalCurve({ svg: masterSvg }); } catch { /* estimated below */ }
  } else {
    // Raster only.
    const img = await decodeRgba(rasterBuf, 1024);
    const der = img ? deriveAlpha(img) : null;
    sheet.mark = await embeddable(rasterBuf, rasterInfo?.type || 'image/png');
    variants.push({ name: 'primary', file: `${DIR}/logo-source.${rasterInfo?.ext || 'png'}`, kind: 'raster' });
    if (img && der) {
      const trimmed = await trimToInk({ alpha: der.alpha, width: img.width, height: img.height }, 2);
      const a = trimmed || { alpha: der.alpha, width: img.width, height: img.height };
      const blackPng = await monoPng(a, '#000000');
      const whitePng = await monoPng(a, '#ffffff');
      add('logo-mono-black.png', blackPng, 'image/png', 'One colour, black');
      add('logo-mono-white.png', whitePng, 'image/png', 'One colour, white (reversed)');
      variants.push({ name: 'mono-black', file: `${DIR}/logo-mono-black.png`, kind: 'raster' }, { name: 'reversed', file: `${DIR}/logo-mono-white.png`, kind: 'raster' });
      sheet.black = { src: dataUri(blackPng, 'image/png') };
      sheet.white = { src: dataUri(whitePng, 'image/png') };
      const pad = Math.round(clear.unit * (a.width / pageW));
      const plate = await plateOnColor(ink === '#ffffff' ? whitePng : blackPng, brand.hex, pad);
      add('logo-on-brand.png', plate, 'image/png', `On ${brand.hex}, with clear space`);
      variants.push({ name: 'on-brand', file: `${DIR}/logo-on-brand.png`, kind: 'raster' });
      sheet.onBrand = { src: dataUri(plate, 'image/png') };
      try { survival = await survivalCurve({ alpha: a }); } catch { /* estimated below */ }
    } else {
      notes.push('One-colour and on-brand versions were not made: the logo cannot be separated from its background. Ask the owner for the vector.');
    }
  }

  // The site's own dark logo, as found.
  if (dark && (dark.svg || dark.bytes)) {
    if (dark.svg) {
      const r = sanitizeSvg(dark.svg, { maxBytes: 400 * 1024 });
      if (r.ok) {
        const fit = fitViewBox(r.root);
        const svg = fit ? fit.svg : r.svg;
        add('logo-dark-site.svg', svg, 'image/svg+xml', `The site's own dark-mode logo (${dark.how || 'found on the page'})`);
        variants.push({ name: 'dark-site', file: `${DIR}/logo-dark-site.svg`, kind: 'vector' });
        sheet.dark = { svg };
      }
    } else {
      const info = imageInfo(dark.bytes);
      if (info) {
        add(`logo-dark-site.${info.ext}`, Buffer.from(dark.bytes), info.type, `The site's own dark-mode logo (${dark.how || 'found on the page'})`);
        variants.push({ name: 'dark-site', file: `${DIR}/logo-dark-site.${info.ext}`, kind: 'raster' });
        sheet.dark = await embeddable(Buffer.from(dark.bytes), info.type);
      }
    }
  }

  const minSize = minimumSize({ width: pageW, height: pageH, survival });
  const meta = {
    source: traced ? 'traced' : masterSvg ? 'svg' : 'raster',
    vectorised: !!traced,
    size: { width: Math.round(pageW * 10) / 10, height: Math.round(pageH * 10) / 10 },
    clearSpace: { ...clear, observed: judged?.observed || null, honoured: judged?.honoured ?? null, ratio: judged?.ratio ?? null },
    minimumSize: minSize,
    survival,
    brand: brandFull,
    variants,
    notes,
    dark: dark ? { how: dark.how || null } : null,
  };
  add('clear-space.json', JSON.stringify({ clearSpace: meta.clearSpace, minimumSize: meta.minimumSize, survival }, null, 2), 'application/json', 'Clear space and minimum size, as numbers');

  const listing = files.filter((f) => !f.path.endsWith('.json')).map((f) => ({ name: f.path.slice(DIR.length + 1), note: f.note }));
  const sheetHtml = buildUsageSheet({
    host, generatedAt: input.generatedAt, brand: brandFull,
    logo: { mark: sheet.mark, w: pageW, h: pageH },
    mono: { black: sheet.black, white: sheet.white },
    onBrand: sheet.onBrand, dark: sheet.dark,
    clear, judged, minSize,
    files: listing, notes, traced: !!traced,
  });
  add('logo-usage-sheet.html', sheetHtml, 'text/html', 'One-page usage sheet');

  return { ok: true, files, kit: meta, sheetHtml };
}
