// Identify the web fonts a page loads.
//
// Input is the `fonts` block designlang already extracts (design.fonts: one
// entry per family with the raw @font-face `src` strings) plus, when the crawler
// saw them, the font files the page really requested (`loadedFiles`). For each
// family this reads who serves it (from the URL) and what the file says about
// itself (its name table), by fetching a few files into memory.
//
// Basic detail (the free CLI) returns the family, the host, the file format and
// the name table's family, style, version, foundry and designer. Full detail also
// returns every name field (copyright, trademark, licence text and URL) and the
// metrics the Pro report compares fonts with. Font files are read in memory and
// dropped; none is stored or passed on.

import { parseFont, FontParseError } from './sfnt.js';
import { fetchFontBytes, DEFAULT_MAX_BYTES } from './fetch.js';
import { describeFontUrl, parseSrc } from './source.js';

const VENDORS = {
  ADBE: 'Adobe', MONO: 'Monotype', LINO: 'Linotype', GOOG: 'Google', MSFT: 'Microsoft', APPL: 'Apple',
  'IBM ': 'IBM', 'URW ': 'URW++', 'ITC ': 'ITC', PYRS: 'Pyrus', RSMS: 'Rasmus Andersson', VRCL: 'Vercel',
};

export const LIMITS = { families: 10, filesPerFamily: 2, totalFiles: 16, maxBytes: DEFAULT_MAX_BYTES };

const FORMAT_RANK = { woff2: 0, woff: 1, ttf: 2, otf: 3 };

function sameFamily(a, b) {
  const n = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  return n(a) === n(b) && n(a) !== '';
}

// Candidate files for one family, best first: woff2 before others, regular weight first.
function candidates(files) {
  return [...files].sort((a, b) =>
    (FORMAT_RANK[a.format] ?? 9) - (FORMAT_RANK[b.format] ?? 9)
    || Math.abs((a.weightHint || 400) - 400) - Math.abs((b.weightHint || 400) - 400)
    || (a.styleHint ? 1 : 0) - (b.styleHint ? 1 : 0));
}

function nameTableSummary(parsed) {
  const n = parsed.names;
  const vendorId = parsed.metrics.vendorId || null;
  return {
    family: n.typographicFamily || n.family || null,
    subfamily: n.typographicSubfamily || n.subfamily || null,
    fullName: n.fullName || null,
    postscript: n.postscript || null,
    version: n.version || null,
    foundry: n.manufacturer || (vendorId && VENDORS[vendorId]) || null,
    designer: n.designer || null,
    vendorId,
  };
}

async function analyseFile(file, { fetchBytes, detail, checker, maxBytes }) {
  const got = await fetchBytes(file.url, { checker, maxBytes });
  if (!got.ok) return { ...file, analysed: false, reason: got.reason };
  let parsed;
  try { parsed = parseFont(got.bytes); } catch (err) {
    return { ...file, analysed: false, reason: err instanceof FontParseError ? 'unreadable' : 'error', bytes: got.bytes.length };
  }
  const out = {
    ...file,
    analysed: true,
    bytes: got.bytes.length,
    container: parsed.format,
    variable: parsed.variable,
    axes: parsed.axes,
    nameTable: nameTableSummary(parsed),
  };
  if (detail === 'full') {
    out.names = parsed.names;
    out.metrics = parsed.metrics;
  }
  return out;
}

/**
 * Identify the families in `design.fonts`.
 *
 * @param {object} fontsBlock  { fonts: [{ family, source, weights, styles, urls }], loadedFiles?: string[] }
 * @param {object} [opts]
 * @param {string} [opts.baseUrl]    page URL, for relative src values
 * @param {'basic'|'full'} [opts.detail]
 * @param {object} [opts.checker]    host checker (net-guard's createHostChecker in hosted mode)
 * @param {Function} [opts.fetchBytes]  replaceable in tests
 */
export async function identifyFonts(fontsBlock, opts = {}) {
  const {
    baseUrl, detail = 'basic', checker, fetchBytes = fetchFontBytes,
    maxFamilies = LIMITS.families, filesPerFamily = LIMITS.filesPerFamily, totalFiles = LIMITS.totalFiles, maxBytes = LIMITS.maxBytes,
  } = opts;

  const families = [];
  const claimed = new Set();
  for (const f of (fontsBlock?.fonts || []).slice(0, maxFamilies * 2)) {
    const files = [];
    const seen = new Set();
    const locals = [];
    for (const src of f.urls || []) {
      for (const item of parseSrc(src, baseUrl)) {
        if (item.kind === 'local') locals.push(item.name);
        if (item.kind !== 'url' || seen.has(item.url)) continue;
        seen.add(item.url);
        claimed.add(item.url);
        files.push(describeFontUrl(item.url, item.format));
      }
    }
    families.push({ family: f.family, source: f.source, weights: f.weights || [], styles: f.styles || [], files, locals });
  }

  // Files the page requested that no readable @font-face rule pointed at.
  const orphans = (fontsBlock?.loadedFiles || []).filter((u) => !claimed.has(u)).map((u) => describeFontUrl(u));

  let budget = totalFiles;
  const analysedOrphans = [];
  const out = [];

  for (const fam of families.slice(0, maxFamilies)) {
    const picked = candidates(fam.files).slice(0, Math.min(filesPerFamily, budget));
    budget -= picked.length;
    const analysed = [];
    for (const file of picked) analysed.push(await analyseFile(file, { fetchBytes, detail, checker, maxBytes }));
    const unfetched = fam.files.filter((f) => !picked.includes(f)).map((f) => ({ ...f, analysed: false, reason: 'not_sampled' }));
    out.push(buildEntry(fam, [...analysed, ...unfetched]));
  }

  // Orphan files are matched to a family by what their own name table says.
  for (const file of candidates(orphans).slice(0, Math.max(budget, 0))) {
    analysedOrphans.push(await analyseFile(file, { fetchBytes, detail, checker, maxBytes }));
  }
  for (const file of analysedOrphans) {
    const name = file.nameTable?.family;
    const home = name && out.find((e) => sameFamily(e.family, name));
    if (home) {
      home.files.push(file);
      if (!home.nameTable && file.analysed) Object.assign(home, bestOf([file]));
    } else if (name && out.length < maxFamilies) {
      out.push(buildEntry({ family: name, source: 'detected', weights: file.weightHint ? [String(file.weightHint)] : [], styles: [], files: [file], locals: [] }, [file]));
    }
  }

  return { fonts: out, sampled: out.reduce((n, f) => n + f.files.filter((x) => x.analysed || x.reason !== 'not_sampled').length, 0) };
}

function bestOf(files) {
  const ok = files.find((f) => f.analysed);
  if (!ok) return {};
  return { nameTable: ok.nameTable, variable: ok.variable, axes: ok.axes, ...(ok.metrics && { metrics: ok.metrics, names: ok.names }) };
}

function buildEntry(fam, files) {
  const first = files.find((f) => f.provider) || files[0] || null;
  const hostKind = files.length ? (files.find((f) => f.kind !== 'self-hosted')?.kind || files[0].kind) : null;
  let provider = first?.provider || null;
  let kind = hostKind;
  // A Google Fonts <link> with no readable @font-face rules still says where the font comes from.
  if (!files.length && fam.source === 'google-fonts') {
    provider = { id: 'google-fonts', label: 'Google Fonts' };
    kind = 'open';
  }
  return {
    family: fam.family,
    source: fam.source,
    weights: fam.weights,
    styles: fam.styles,
    provider,
    kind: kind || (fam.locals?.length && !files.length ? 'local' : 'unknown'),
    locals: fam.locals || [],
    files: files.map(({ analysed, reason, ...rest }) => ({ ...rest, analysed, ...(reason && { reason }) })),
    ...bestOf(files),
  };
}
