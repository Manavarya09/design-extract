// Source map v3 reader, enough to turn a position in a served stylesheet into
// the file and line it was written in. Pure: no network, no files. The caller
// fetches the map (through the guarded browser) and hands the text here.
//
// Not supported: index maps with `sections`. They are rare for CSS and return
// null instead of a wrong answer.

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_INDEX = Object.fromEntries([...B64].map((c, i) => [c, i]));

/** Decode one VLQ segment ("AAgBC") into its signed integers. */
export function decodeVlq(segment) {
  const out = [];
  let shift = 0;
  let value = 0;
  for (const ch of segment) {
    const digit = B64_INDEX[ch];
    if (digit === undefined) throw new Error(`bad base64 VLQ character "${ch}"`);
    value += (digit & 31) << shift;
    if (digit & 32) {
      shift += 5;
    } else {
      out.push(value & 1 ? -(value >> 1) : value >> 1);
      value = 0;
      shift = 0;
    }
  }
  return out;
}

/**
 * Parse map text (or an already parsed object) into a lookup structure.
 * Returns null when it is not a usable v3 map.
 */
export function parseSourceMap(input) {
  let raw = input;
  if (typeof input === 'string') {
    try { raw = JSON.parse(input.replace(/^\)\]\}'/, '')); } catch { return null; }
  }
  if (!raw || raw.version !== 3 || typeof raw.mappings !== 'string' || !Array.isArray(raw.sources) || raw.sections) return null;

  const root = raw.sourceRoot ? String(raw.sourceRoot).replace(/\/?$/, '/') : '';
  const sources = raw.sources.map((s) => (s && /^[a-z][a-z0-9+.-]*:|^\//i.test(s) ? s : root + s));
  const lines = [];
  let sourceIdx = 0;
  let origLine = 0;
  let origCol = 0;
  let nameIdx = 0;
  for (const lineText of raw.mappings.split(';')) {
    let genCol = 0;
    const segs = [];
    if (lineText) {
      for (const seg of lineText.split(',')) {
        if (!seg) continue;
        const f = decodeVlq(seg);
        genCol += f[0];
        if (f.length >= 4) {
          sourceIdx += f[1];
          origLine += f[2];
          origCol += f[3];
          if (f.length >= 5) nameIdx += f[4];
          segs.push({ col: genCol, source: sourceIdx, line: origLine, column: origCol });
        } else {
          segs.push({ col: genCol, source: -1 });
        }
      }
    }
    lines.push(segs);
  }
  void nameIdx;
  return { sources, lines, hasContent: Array.isArray(raw.sourcesContent) };
}

/**
 * The original position for a generated position. `line` and `column` are
 * zero-based, as CDP reports them. Returns { source, line, column } with a
 * one-based line, or null when nothing maps there.
 */
export function originalPositionFor(map, line, column) {
  if (!map || line < 0 || line >= map.lines.length) return null;
  const segs = map.lines[line];
  if (!segs.length) return null;
  // Last segment that starts at or before the column.
  let lo = 0;
  let hi = segs.length - 1;
  let best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (segs[mid].col <= column) { best = mid; lo = mid + 1; } else hi = mid - 1;
  }
  if (best < 0) return null;
  const s = segs[best];
  if (s.source < 0 || !map.sources[s.source]) return null;
  return { source: map.sources[s.source], line: s.line + 1, column: s.column };
}

/** Resolve a map's own location from the `sourceMappingURL` of a stylesheet. */
export function resolveMapUrl(mapUrl, sheetUrl, pageUrl) {
  if (!mapUrl) return null;
  if (/^data:/i.test(mapUrl)) return mapUrl;
  try { return new URL(mapUrl, sheetUrl || pageUrl).href; } catch { return null; }
}

/** Text inside a `data:application/json;base64,...` URL, or null. */
export function readDataUrlMap(url) {
  const m = /^data:[^,]*?(;base64)?,(.*)$/is.exec(url || '');
  if (!m) return null;
  try {
    return m[1] ? Buffer.from(m[2], 'base64').toString('utf8') : decodeURIComponent(m[2]);
  } catch { return null; }
}
