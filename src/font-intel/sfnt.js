// A small, dependency-free reader for font files: TTF, OTF, TTC (first font),
// WOFF and WOFF2. It reads the tables designlang needs to identify a font and
// to compare it with others (name, head, hhea, hmtx, cmap, OS/2, post, fvar)
// and nothing else. It never decodes glyph outlines, never writes a font, and
// keeps everything in memory: the bytes you pass in are not stored anywhere.
//
// WOFF2 compresses all tables as one Brotli stream. Only glyf, loca and
// (optionally) hmtx are transformed, and the tables read here are stored as
// they are, except hmtx whose advance widths sit in a simple layout that is
// read below.
//
//   parseFont(buffer, { maxTableBytes }) -> {
//     format, flavor, tables: [tags], names, metrics, axes, widthAvg
//   }
//
// Throws FontParseError for anything that is not a font or is damaged.

import { brotliDecompressSync, inflateSync } from 'node:zlib';

export class FontParseError extends Error {
  constructor(message) { super(message); this.name = 'FontParseError'; }
}

const MAX_OUTPUT = 48 * 1024 * 1024; // decompression bomb cap
const MAX_TABLES = 256;

// The 63 tags a WOFF2 directory can name by index.
const WOFF2_TAGS = [
  'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ',
  'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS',
  'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc',
  'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop',
  'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill',
];

// Tables read below. Anything else is skipped when unpacking.
const WANTED = new Set(['name', 'head', 'hhea', 'hmtx', 'cmap', 'OS/2', 'post', 'fvar', 'maxp', 'HVAR', 'avar']);

const NAME_IDS = {
  0: 'copyright', 1: 'family', 2: 'subfamily', 3: 'uniqueId', 4: 'fullName', 5: 'version', 6: 'postscript',
  7: 'trademark', 8: 'manufacturer', 9: 'designer', 10: 'description', 11: 'vendorUrl', 12: 'designerUrl',
  13: 'licence', 14: 'licenceUrl', 16: 'typographicFamily', 17: 'typographicSubfamily',
};
const MAX_NAME_CHARS = 4000;

// Mac OS Roman, 0x80 to 0xFF.
const MAC_ROMAN_HIGH = 'ÄÅÇÉÑÖÜáàâäãåçéèêëíìîïñóòôöõúùûü†°¢£§•¶ß®©™´¨≠ÆØ∞±≤≥¥µ∂∑∏π∫ªºΩæø¿¡¬√ƒ≈∆«»… ÀÃÕŒœ–—“”‘’÷◊ÿŸ⁄€‹›ﬁﬂ‡·‚„‰ÂÊÁËÈÍÎÏÌÓÔÒÚÛÙıˆ˜¯˘˙˚¸˝˛ˇ';

// Letter frequencies of English text plus the space, the weighting Capsize uses
// for its "average character width". The widths of both sides of a comparison
// come from the same recipe, so small differences in the weights cancel out.
const LATIN_WEIGHTS = {
  a: 0.0668, b: 0.0122, c: 0.0228, d: 0.0348, e: 0.1037, f: 0.0182, g: 0.0165, h: 0.0495, i: 0.0577, j: 0.0008,
  k: 0.0063, l: 0.0328, m: 0.0200, n: 0.0561, o: 0.0614, p: 0.0159, q: 0.0007, r: 0.0510, s: 0.0525, t: 0.0743,
  u: 0.0227, v: 0.0080, w: 0.0192, x: 0.0011, y: 0.0158, z: 0.0005, ' ': 0.1818,
};

// Letters a Latin text face always has, to tell a page-cut Latin subset from a
// file for another script.
const LATIN_CHECK = ['a', 'e', 'o', 'n', 's', 't'];

function need(cond, message) {
  if (!cond) throw new FontParseError(message);
}

// ---- container unpacking ------------------------------------------------------

function view(buf) {
  return new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
}

const tagAt = (dv, o) => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));

function readBase128(dv, pos) {
  let value = 0;
  for (let i = 0; i < 5; i++) {
    need(pos.o < dv.byteLength, 'WOFF2 table directory is cut short');
    const b = dv.getUint8(pos.o++);
    need(!(i === 0 && b === 0x80), 'WOFF2 table directory is malformed');
    need(value <= 0x1fffffff, 'WOFF2 table length overflows');
    value = (value << 7) | (b & 0x7f);
    if ((b & 0x80) === 0) return value >>> 0;
  }
  throw new FontParseError('WOFF2 table length is malformed');
}

// sfnt: a plain OpenType/TrueType directory.
function unpackSfnt(buf, base = 0) {
  const dv = view(buf);
  need(buf.length >= base + 12, 'File is too small to be a font');
  const flavor = dv.getUint32(base);
  const n = dv.getUint16(base + 4);
  need(n > 0 && n <= MAX_TABLES, 'Font has an unreasonable number of tables');
  need(buf.length >= base + 12 + n * 16, 'Font table directory is cut short');
  const tables = new Map();
  for (let i = 0; i < n; i++) {
    const rec = base + 12 + i * 16;
    const tag = tagAt(dv, rec);
    const offset = dv.getUint32(rec + 8);
    const length = dv.getUint32(rec + 12);
    if (!WANTED.has(tag)) { tables.set(tag, null); continue; }
    need(offset <= buf.length && length <= buf.length - offset, `Table ${tag} runs past the end of the file`);
    tables.set(tag, buf.subarray(offset, offset + length));
  }
  return { flavor, tables };
}

function unpackWoff(buf) {
  const dv = view(buf);
  need(buf.length >= 44, 'WOFF header is cut short');
  const flavor = dv.getUint32(4);
  const n = dv.getUint16(12);
  need(n > 0 && n <= MAX_TABLES, 'Font has an unreasonable number of tables');
  need(buf.length >= 44 + n * 20, 'WOFF table directory is cut short');
  const tables = new Map();
  let budget = MAX_OUTPUT;
  for (let i = 0; i < n; i++) {
    const rec = 44 + i * 20;
    const tag = tagAt(dv, rec);
    const offset = dv.getUint32(rec + 4);
    const comp = dv.getUint32(rec + 8);
    const orig = dv.getUint32(rec + 12);
    if (!WANTED.has(tag)) { tables.set(tag, null); continue; }
    need(offset <= buf.length && comp <= buf.length - offset, `Table ${tag} runs past the end of the file`);
    need(comp <= orig, `Table ${tag} claims to be larger once compressed`);
    need(orig <= budget, 'Font is larger than the size cap once unpacked');
    budget -= orig;
    const raw = buf.subarray(offset, offset + comp);
    let data;
    if (comp === orig) data = raw;
    else {
      try { data = inflateSync(raw, { maxOutputLength: orig }); } catch { throw new FontParseError(`Table ${tag} could not be unpacked`); }
      need(data.length === orig, `Table ${tag} unpacked to the wrong size`);
    }
    tables.set(tag, data);
  }
  return { flavor, tables };
}

function unpackWoff2(buf) {
  const dv = view(buf);
  need(buf.length >= 48, 'WOFF2 header is cut short');
  const flavor = dv.getUint32(4);
  const n = dv.getUint16(12);
  const compressedSize = dv.getUint32(20);
  need(n > 0 && n <= MAX_TABLES, 'Font has an unreasonable number of tables');
  const pos = { o: 48 };
  const entries = [];
  let total = 0;
  for (let i = 0; i < n; i++) {
    need(pos.o < buf.length, 'WOFF2 table directory is cut short');
    const flags = dv.getUint8(pos.o++);
    const index = flags & 0x3f;
    const version = flags >> 6;
    let tag;
    if (index === 63) {
      need(pos.o + 4 <= buf.length, 'WOFF2 table directory is cut short');
      tag = tagAt(dv, pos.o); pos.o += 4;
    } else tag = WOFF2_TAGS[index];
    const origLength = readBase128(dv, pos);
    // glyf and loca are transformed unless version 3; hmtx (and the rest) only when version is not 0.
    const transformed = tag === 'glyf' || tag === 'loca' ? version !== 3 : version !== 0;
    const length = transformed ? readBase128(dv, pos) : origLength;
    total += length;
    need(total <= MAX_OUTPUT, 'Font is larger than the size cap once unpacked');
    entries.push({ tag, version, transformed, length });
  }
  need(compressedSize > 0 && pos.o + compressedSize <= buf.length, 'WOFF2 compressed data is cut short');
  let data;
  try {
    data = brotliDecompressSync(buf.subarray(pos.o, pos.o + compressedSize), { maxOutputLength: total + 1 });
  } catch { throw new FontParseError('WOFF2 data could not be unpacked'); }
  need(data.length >= total, 'WOFF2 data unpacked to the wrong size');
  const tables = new Map();
  let at = 0;
  for (const e of entries) {
    if (WANTED.has(e.tag)) tables.set(e.tag, { data: data.subarray(at, at + e.length), transformed: e.transformed });
    else tables.set(e.tag, null);
    at += e.length;
  }
  return { flavor, tables, woff2: true };
}

// ---- table readers ------------------------------------------------------------

function decodeName(bytes, platform, encoding) {
  if (platform === 0 || platform === 3) {
    if (platform === 3 && encoding !== 0 && encoding !== 1 && encoding !== 10) return null;
    let s = '';
    for (let i = 0; i + 1 < bytes.length; i += 2) s += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    return s;
  }
  if (platform === 1 && encoding === 0) {
    let s = '';
    for (const b of bytes) s += b < 0x80 ? String.fromCharCode(b) : MAC_ROMAN_HIGH[b - 0x80];
    return s;
  }
  return null;
}

// Preference when a name exists in several languages: Windows English, Mac English, any Windows, anything.
function nameRank(platform, language) {
  if (platform === 3 && language === 0x409) return 0;
  if (platform === 1 && language === 0) return 1;
  if (platform === 3) return 2;
  if (platform === 0) return 3;
  return 4;
}

function readNames(table) {
  const names = {};
  if (!table || table.length < 6) return names;
  const dv = view(table);
  const count = dv.getUint16(2);
  const stringOffset = dv.getUint16(4);
  const best = new Map();
  for (let i = 0; i < count; i++) {
    const rec = 6 + i * 12;
    if (rec + 12 > table.length) break;
    const platform = dv.getUint16(rec);
    const encoding = dv.getUint16(rec + 2);
    const language = dv.getUint16(rec + 4);
    const id = dv.getUint16(rec + 6);
    const length = dv.getUint16(rec + 8);
    const offset = stringOffset + dv.getUint16(rec + 10);
    const key = NAME_IDS[id];
    if (!key || offset + length > table.length) continue;
    const rank = nameRank(platform, language);
    if (best.has(key) && best.get(key).rank <= rank) continue;
    const text = decodeName(table.subarray(offset, offset + length), platform, encoding);
    if (text == null) continue;
    best.set(key, { rank, text });
  }
  for (const [key, { text }] of best) {
    const clean = text.replace(/\u0000/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_CHARS);
    if (clean) names[key] = clean;
  }
  return names;
}

const fixed = (dv, o) => dv.getInt32(o) / 65536;

function readAxes(table) {
  if (!table || table.length < 16) return [];
  const dv = view(table);
  const offset = dv.getUint16(4);
  const count = Math.min(dv.getUint16(8), 64);
  const size = dv.getUint16(10);
  const axes = [];
  for (let i = 0; i < count; i++) {
    const o = offset + i * size;
    if (size < 20 || o + 20 > table.length) break;
    axes.push({ tag: tagAt(dv, o), min: fixed(dv, o + 4), default: fixed(dv, o + 8), max: fixed(dv, o + 12) });
  }
  return axes;
}

// code point -> glyph id for the few characters needed (cmap format 4 and 12).
function cmapLookup(table, codePoints) {
  const out = new Map();
  if (!table || table.length < 4) return out;
  const dv = view(table);
  const n = dv.getUint16(2);
  let chosen = null;
  for (let i = 0; i < n; i++) {
    const rec = 4 + i * 8;
    if (rec + 8 > table.length) break;
    const platform = dv.getUint16(rec);
    const encoding = dv.getUint16(rec + 2);
    const offset = dv.getUint32(rec + 4);
    const unicode = (platform === 3 && (encoding === 1 || encoding === 10)) || platform === 0;
    if (!unicode || offset + 4 > table.length) continue;
    const format = dv.getUint16(offset);
    if (format !== 4 && format !== 12) continue;
    if (!chosen || (format === 12 && chosen.format !== 12)) chosen = { offset, format };
  }
  if (!chosen) return out;
  const o = chosen.offset;
  if (chosen.format === 4) {
    const segX2 = dv.getUint16(o + 6);
    const endCodes = o + 14;
    const startCodes = endCodes + segX2 + 2;
    const deltas = startCodes + segX2;
    const rangeOffsets = deltas + segX2;
    if (rangeOffsets + segX2 > table.length) return out;
    for (const cp of codePoints) {
      for (let s = 0; s < segX2; s += 2) {
        if (cp > dv.getUint16(endCodes + s)) continue;
        if (cp < dv.getUint16(startCodes + s)) break;
        const ro = dv.getUint16(rangeOffsets + s);
        let gid;
        if (ro === 0) gid = (cp + dv.getUint16(deltas + s)) & 0xffff;
        else {
          const at = rangeOffsets + s + ro + (cp - dv.getUint16(startCodes + s)) * 2;
          if (at + 2 > table.length) break;
          gid = dv.getUint16(at);
          if (gid) gid = (gid + dv.getUint16(deltas + s)) & 0xffff;
        }
        if (gid) out.set(cp, gid);
        break;
      }
    }
  } else {
    const groups = Math.min(dv.getUint32(o + 12), 100000);
    for (const cp of codePoints) {
      for (let g = 0; g < groups; g++) {
        const at = o + 16 + g * 12;
        if (at + 12 > table.length) break;
        const start = dv.getUint32(at);
        if (cp < start) break;
        if (cp <= dv.getUint32(at + 4)) { out.set(cp, dv.getUint32(at + 8) + (cp - start)); break; }
      }
    }
  }
  return out;
}

// Advance width of a glyph from hmtx. A WOFF2 transformed hmtx stores the
// advance widths right after one flags byte.
function advanceOf(hmtx, transformed, numHMetrics, gid) {
  if (!hmtx || !numHMetrics) return null;
  const dv = view(hmtx);
  const g = Math.min(gid, numHMetrics - 1);
  const at = transformed ? 1 + g * 2 : g * 4;
  return at + 2 <= hmtx.length ? dv.getUint16(at) : null;
}

// ---- variable fonts: advance widths at a chosen weight ---------------------------
//
// A variable font's hmtx holds the advances of its default instance, which is
// often not the regular weight (Söhne's default is wght 280, Inter's 400, some
// fonts default to their boldest). HVAR stores how each advance moves along the
// axes; reading it gives the widths at wght 400, which is what a comparison with
// a regular weight needs.

const f2dot14 = (dv, o) => dv.getInt16(o) / 16384;

function readAvar(table, axisCount) {
  if (!table || table.length < 8) return null;
  const dv = view(table);
  if (dv.getUint16(6) !== axisCount) return null;
  const maps = [];
  let o = 8;
  for (let a = 0; a < axisCount; a++) {
    if (o + 2 > table.length) return null;
    const n = dv.getUint16(o); o += 2;
    const pairs = [];
    for (let i = 0; i < n && o + 4 <= table.length; i++, o += 4) pairs.push([f2dot14(dv, o), f2dot14(dv, o + 2)]);
    maps.push(pairs);
  }
  return maps;
}

function applyAvar(v, pairs) {
  if (!pairs || pairs.length < 3) return v;
  for (let i = 1; i < pairs.length; i++) {
    const [f0, t0] = pairs[i - 1];
    const [f1, t1] = pairs[i];
    if (v <= f1) return f1 === f0 ? t1 : t0 + ((v - f0) * (t1 - t0)) / (f1 - f0);
  }
  return v;
}

/** Normalised coordinates (-1..1, after avar) for user values { tag: value }. */
export function normaliseCoords(axes, values, avarTable) {
  const avar = readAvar(avarTable, axes.length);
  return axes.map((a, i) => {
    const v = values[a.tag] ?? a.default;
    let n = 0;
    if (v < a.default && a.default > a.min) n = Math.max(-1, (v - a.default) / (a.default - a.min));
    else if (v > a.default && a.max > a.default) n = Math.min(1, (v - a.default) / (a.max - a.default));
    return avar ? applyAvar(n, avar[i]) : n;
  });
}

// A reader for HVAR's advance deltas. Returns (gid) -> delta, or null.
function hvarReader(table, coords) {
  if (!table || table.length < 20) return null;
  const dv = view(table);
  const storeAt = dv.getUint32(4);
  const mapAt = dv.getUint32(8);
  if (!storeAt || storeAt + 8 > table.length) return null;
  const regionsAt = storeAt + dv.getUint32(storeAt + 2);
  const dataCount = dv.getUint16(storeAt + 6);
  if (regionsAt + 4 > table.length) return null;
  const axisCount = dv.getUint16(regionsAt);
  const regionCount = dv.getUint16(regionsAt + 2);
  if (axisCount !== coords.length || regionsAt + 4 + regionCount * axisCount * 6 > table.length) return null;
  const scalars = [];
  for (let r = 0; r < regionCount; r++) {
    let s = 1;
    for (let a = 0; a < axisCount; a++) {
      const o = regionsAt + 4 + (r * axisCount + a) * 6;
      const start = f2dot14(dv, o); const peak = f2dot14(dv, o + 2); const end = f2dot14(dv, o + 4);
      const c = coords[a];
      if (peak === 0 || start > peak || peak > end || (start < 0 && end > 0)) continue;
      if (c < start || c > end) { s = 0; break; }
      if (c === peak) continue;
      s *= c < peak ? (c - start) / (peak - start) : (end - c) / (end - peak);
    }
    scalars.push(s);
  }
  const dataAt = [];
  for (let i = 0; i < dataCount; i++) {
    const o = storeAt + 8 + i * 4;
    if (o + 4 > table.length) return null;
    dataAt.push(storeAt + dv.getUint32(o));
  }
  let map = null;
  if (mapAt) {
    if (mapAt + 4 > table.length) return null;
    const format = dv.getUint8(mapAt);
    const entryFormat = dv.getUint8(mapAt + 1);
    const count = format === 1 ? dv.getUint32(mapAt + 2) : dv.getUint16(mapAt + 2);
    const at = mapAt + (format === 1 ? 6 : 4);
    const size = ((entryFormat & 0x30) >> 4) + 1;
    const innerBits = (entryFormat & 0x0f) + 1;
    map = { count, at, size, innerBits };
  }
  return (gid) => {
    let outer = 0;
    let inner = gid;
    if (map) {
      const i = Math.min(gid, map.count - 1);
      const o = map.at + i * map.size;
      if (i < 0 || o + map.size > table.length) return 0;
      let e = 0;
      for (let b = 0; b < map.size; b++) e = (e << 8) | dv.getUint8(o + b);
      outer = e >>> map.innerBits;
      inner = e & ((1 << map.innerBits) - 1);
    }
    const d = dataAt[outer];
    if (d === undefined || d + 6 > table.length) return 0;
    const itemCount = dv.getUint16(d);
    const wordField = dv.getUint16(d + 2);
    const regionIdxCount = dv.getUint16(d + 4);
    if (inner >= itemCount) return 0;
    const longWords = !!(wordField & 0x8000);
    const words = wordField & 0x7fff;
    const rowSize = longWords ? words * 4 + (regionIdxCount - words) * 2 : words * 2 + (regionIdxCount - words);
    const rowAt = d + 6 + regionIdxCount * 2 + inner * rowSize;
    if (rowAt + rowSize > table.length) return 0;
    let delta = 0;
    let o = rowAt;
    for (let k = 0; k < regionIdxCount; k++) {
      let v;
      if (k < words) { v = longWords ? dv.getInt32(o) : dv.getInt16(o); o += longWords ? 4 : 2; } else { v = longWords ? dv.getInt16(o) : dv.getInt8(o); o += longWords ? 2 : 1; }
      const region = dv.getUint16(d + 6 + k * 2);
      delta += v * (scalars[region] ?? 0);
    }
    return delta;
  };
}

// ---- main ---------------------------------------------------------------------

/**
 * Read a font file from memory. `buffer` is a Buffer or Uint8Array.
 */
export function parseFont(buffer, { instance: wanted } = {}) {
  need(buffer && buffer.length >= 12, 'File is too small to be a font');
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const sig = buf.toString('latin1', 0, 4);
  let format;
  let unpacked;
  if (sig === 'wOF2') { format = 'woff2'; unpacked = unpackWoff2(buf); }
  else if (sig === 'wOFF') { format = 'woff'; unpacked = unpackWoff(buf); }
  else if (sig === 'ttcf') {
    need(buf.length >= 16, 'Font collection is cut short');
    format = 'ttc';
    unpacked = unpackSfnt(buf, view(buf).getUint32(12));
  } else if (sig === 'OTTO') { format = 'otf'; unpacked = unpackSfnt(buf); }
  else if (sig === '\u0000\u0001\u0000\u0000' || sig === 'true') { format = 'ttf'; unpacked = unpackSfnt(buf); }
  else throw new FontParseError('Not a font file');

  const get = (tag) => {
    const t = unpacked.tables.get(tag);
    if (!t) return null;
    return Buffer.isBuffer(t) ? t : t.data;
  };
  const hmtxTransformed = !!unpacked.tables.get('hmtx')?.transformed;
  const nameTable = get('name');
  need(nameTable, 'Font has no name table');

  const names = readNames(nameTable);
  const metrics = { unitsPerEm: null };

  const head = get('head');
  if (head && head.length >= 46) {
    const dv = view(head);
    metrics.unitsPerEm = dv.getUint16(18);
    const mac = dv.getUint16(44);
    metrics.bold = !!(mac & 1);
    metrics.italic = !!(mac & 2);
  }
  const hhea = get('hhea');
  let numHMetrics = 0;
  if (hhea && hhea.length >= 36) {
    const dv = view(hhea);
    metrics.ascender = dv.getInt16(4);
    metrics.descender = dv.getInt16(6);
    metrics.lineGap = dv.getInt16(8);
    numHMetrics = dv.getUint16(34);
  }
  const os2 = get('OS/2');
  if (os2 && os2.length >= 78) {
    const dv = view(os2);
    const version = dv.getUint16(0);
    metrics.avgCharWidth = dv.getInt16(2);
    metrics.weightClass = dv.getUint16(4);
    metrics.widthClass = dv.getUint16(6);
    metrics.fsType = dv.getUint16(8);
    metrics.panose = Array.from(os2.subarray(32, 42));
    metrics.vendorId = os2.toString('latin1', 58, 62).replace(/[^\x20-\x7e]/g, '').trim() || null;
    const sel = dv.getUint16(62);
    metrics.italic = metrics.italic || !!(sel & 1);
    metrics.useTypoMetrics = !!(sel & (1 << 7));
    metrics.typoAscender = dv.getInt16(68);
    metrics.typoDescender = dv.getInt16(70);
    metrics.typoLineGap = dv.getInt16(72);
    metrics.winAscent = dv.getUint16(74);
    metrics.winDescent = dv.getUint16(76);
    if (version >= 2 && os2.length >= 90) {
      const x = dv.getInt16(86);
      const c = dv.getInt16(88);
      if (x > 0) metrics.xHeight = x;
      if (c > 0) metrics.capHeight = c;
    }
  }
  const post = get('post');
  if (post && post.length >= 16) {
    const dv = view(post);
    metrics.italicAngle = fixed(dv, 4);
    metrics.fixedPitch = dv.getUint32(12) !== 0;
  }

  const axes = readAxes(get('fvar'));

  // Average character width, weighted by English letter frequency.
  let widthAvg = null;
  // Whether the file draws the Latin alphabet (a script subset such as Arabic or
  // Devanagari does not, and its widths say nothing about the Latin design).
  let latin = null;
  const cmap = get('cmap');
  const hmtx = get('hmtx');
  // Widths are measured as body text renders: at the regular weight and, with
  // font-optical-sizing on (the CSS default), at a text size. For a variable font
  // whose default instance is lighter, bolder or a display size (figma.com's
  // Figma VF defaults to opsz 38, 5% narrower than its 16px text), HVAR moves
  // each advance to that instance.
  const clamp = (a, v) => Math.min(a.max, Math.max(a.min, v));
  const instance = {};
  for (const a of axes) {
    if (a.tag === 'wght') instance.wght = clamp(a, 400);
    if (a.tag === 'opsz') instance.opsz = clamp(a, 16);
    if (wanted && wanted[a.tag] !== undefined) instance[a.tag] = clamp(a, wanted[a.tag]);
  }
  let delta = null;
  if (axes.some((a) => instance[a.tag] !== undefined && Math.abs(instance[a.tag] - a.default) >= 0.5)) {
    delta = hvarReader(get('HVAR'), normaliseCoords(axes, instance, get('avar')));
  }
  if (cmap && hmtx && numHMetrics) {
    const chars = Object.keys(LATIN_WEIGHTS);
    const gids = cmapLookup(cmap, chars.map((c) => c.charCodeAt(0)));
    let sum = 0;
    let sumDefault = 0;
    let weight = 0;
    for (const c of chars) {
      const gid = gids.get(c.charCodeAt(0));
      if (gid == null) continue;
      const adv = advanceOf(hmtx, hmtxTransformed, numHMetrics, gid);
      if (adv == null) continue;
      sumDefault += adv * LATIN_WEIGHTS[c];
      sum += (adv + (delta ? delta(gid) : 0)) * LATIN_WEIGHTS[c];
      weight += LATIN_WEIGHTS[c];
    }
    // Needs most of the alphabet to be a fair average; a subset without it falls back to OS/2.
    if (weight > 0.8) {
      widthAvg = Math.round(sum / weight);
      if (delta) { metrics.widthAvgDefault = Math.round(sumDefault / weight); metrics.widthAt = instance; }
    } else if (weight > 0.35) {
      // A subset cut to the glyphs one page uses (Adobe Fonts serves these): the
      // letters it has still describe the design better than OS/2's average of
      // every glyph, which condensed and display faces get badly wrong.
      widthAvg = Math.round(sum / weight);
      metrics.widthBasis = 'partial';
    }
    latin = weight > 0.8 || (weight > 0.35 && LATIN_CHECK.every((c) => gids.has(c.charCodeAt(0))));
  }
  if (widthAvg == null && metrics.avgCharWidth > 0) widthAvg = metrics.avgCharWidth;
  metrics.widthAvg = widthAvg;
  metrics.latin = latin;

  return {
    format,
    sfntVersion: unpacked.flavor === 0x4f54544f ? 'cff' : 'truetype',
    tables: [...unpacked.tables.keys()],
    names,
    metrics,
    axes,
    variable: axes.length > 0,
  };
}
