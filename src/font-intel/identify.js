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
//
// Real sites make this messier than one rule per family, so before sampling:
//   - script subsets declared as families of their own ("CircularSp-Arab",
//     "SpotifyMixUI-Cyrl") are folded into their Latin family;
//   - icon fonts ("Apple Icons 400", "slick") are set aside, so they do not use
//     up the family cap before the text faces;
//   - families the page really sets text in (opts.usedFamilies) come first;
//   - a file the page loaded that no readable rule pointed at (a stylesheet
//     without CORS, or a FontFace added by a script) is matched to a family by a
//     loose form of its name ("sohne-var" and "Söhne VF" are one family).

import { parseFont, FontParseError } from './sfnt.js';
import { fetchFontBytes, DEFAULT_MAX_BYTES } from './fetch.js';
import { describeFontUrl, parseSrc } from './source.js';

const VENDORS = {
  ADBE: 'Adobe', ADBO: 'Adobe', MONO: 'Monotype', LINO: 'Linotype', GOOG: 'Google', MSFT: 'Microsoft', APPL: 'Apple',
  'IBM ': 'IBM', IBM: 'IBM', 'URW ': 'URW++', 'ITC ': 'ITC', PYRS: 'Pyrus', RSMS: 'Rasmus Andersson', VRCL: 'Vercel',
  KLIM: 'Klim Type Foundry', CTDL: 'Commercial Type', GRIL: 'Grilli Type', LNTO: 'Lineto', HOEF: 'Hoefler&Co', TYPN: 'Type Network',
  DAMA: 'Dalton Maag', FBI: 'Font Bureau', NBCO: 'Neubau', PRTF: 'Production Type', OPTM: 'Optimo', CMTP: 'Commercial Type',
};

export const LIMITS = { families: 10, filesPerFamily: 2, totalFiles: 16, maxBytes: DEFAULT_MAX_BYTES };

const FORMAT_RANK = { woff2: 0, woff: 1, ttf: 2, otf: 3 };

// Script codes sites use to split a family into per-script files or families.
const SCRIPT_CODE = '(?:arab|arabic|cyrl|cyrillic|grek|greek|hebr|hebrew|deva|devanagari|thai|beng|taml|telu|knda|mlym|gujr|guru|jpan|japanese|kore|korean|hans|hant|sc|tc|jp|kr|viet|vietnamese|armn|geor|ethi|khmr|sinh|i18n|math|ext|latn-ext)';
// Only "-Arab"/"_Cyrl" style suffixes: "Noto Sans Arabic" is a family of its own.
const SCRIPT_SUFFIX = new RegExp(`[-_]${SCRIPT_CODE}$`, 'i');
const SCRIPT_IN_FILE = new RegExp(`[-_.]${SCRIPT_CODE}(?=[-_.]|$)`, 'i');

// Icon and symbol fonts: real web fonts, but not typography.
const ICON_FONT = /\b(icons?|glyphs?|symbols?|chevrons?|dashicons|fontawesome|font awesome|awesome|ionicons|material icons|material symbols|slick|swiper-icons|fontello|icomoon|bootstrap-icons|remixicon|eicons|genericons)\b|icons?$/i;

export function isIconFamily(name) {
  return ICON_FONT.test(String(name || '').replace(/[-_]+/g, ' '));
}

const deaccent = (s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '');
const norm = (s) => deaccent(s).toLowerCase().replace(/[^a-z0-9]+/g, '');

const STYLE_WORDS = /\b(thin|hairline|extra ?light|ultra ?light|light|book|buch|regular|normal|roman|medium|semi ?bold|demi ?bold|demi|bold|extra ?bold|ultra ?bold|heavy|black|italic|oblique)\b/gi;

/**
 * A loose key for matching names written differently: no accents, case, spacing,
 * style words, "variable"/"VF"/"web" suffixes, file hashes or script codes.
 *   "sohne-var", "Söhne VF", "Sohne.cb178166" -> "sohne"
 */
export function looseKey(name) {
  let s = deaccent(name)
    .replace(/\.[a-z0-9]{1,6}$/i, '')               // file extension
    .replace(/(?:-s)?\.p(?=\.|$)/i, '')              // Next.js font file markers ("-s.p")
    .replace(/[._-](?=[a-z0-9_-]*\d)[a-z0-9_-]{6,}$/i, '') // trailing build hash (".cb178166", "-s.p.2wz…")
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_.]+/g, ' ');
  s = s.replace(new RegExp(`\\b${SCRIPT_CODE}\\b`, 'gi'), ' ');
  s = s.replace(STYLE_WORDS, ' ').replace(/\b(variable|var|vf|web|webfont|wght|wdth|opsz|ital|[1-9]00|w)\b/gi, ' ');
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function sameFamily(a, b) {
  return norm(a) === norm(b) && norm(a) !== '';
}

function looseSame(a, b) {
  const x = looseKey(a);
  const y = looseKey(b);
  if (x.length < 3 || y.length < 3) return false;
  if (x === y) return true;
  // "GeistSans" and "Geist": a trailing "sans" is often added to the CSS name.
  const bare = (k) => k.replace(/sans$/, '');
  return bare(x).length >= 4 && bare(x) === bare(y);
}

// "Inter Medium" (a legacy name-table family without a typographic family) -> "Inter".
function stripStyle(name) {
  const out = String(name || '').replace(STYLE_WORDS, ' ').replace(/\s+/g, ' ').trim();
  return out.length >= 2 ? out : name;
}

// A name-table family is usable when it reads as a name: subsetting tools
// sometimes leave "." or an empty string behind.
const usableName = (s) => typeof s === 'string' && /[a-z]{2}/i.test(s);

// Candidate files for one family, best first: Latin before script subsets,
// woff2 before others, regular weight first.
function candidates(files, loaded = new Set()) {
  const scriptRank = (f) => (SCRIPT_IN_FILE.test(f.file || '') ? 1 : 0);
  // A file the page really downloaded is known to exist and to be what it draws with.
  const loadedRank = (f) => (loaded.has(f.url) ? 0 : 1);
  return [...files].sort((a, b) =>
    loadedRank(a) - loadedRank(b)
    || scriptRank(a) - scriptRank(b)
    || (FORMAT_RANK[a.format] ?? 9) - (FORMAT_RANK[b.format] ?? 9)
    || Math.abs((a.weightHint || 400) - 400) - Math.abs((b.weightHint || 400) - 400)
    || (a.styleHint ? 1 : 0) - (b.styleHint ? 1 : 0));
}

// A family name from the file name when the name table has none: "SourceCodePro-Medium.f5ba3e6a.woff2" -> "Source Code Pro".
function nameFromFile(file) {
  const stem = String(file || '').replace(/\.[a-z0-9]+$/i, '').replace(/[._-](?=[a-z0-9_-]*\d)[a-z0-9_-]{6,}$/i, '').replace(/\.[a-z0-9]+$/i, '');
  const spaced = stem.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ');
  const out = stripStyle(spaced.replace(/\b(variable|vf|web|webfont|wght|wdth|opsz|ital|slnt|w)\b/gi, ' ')).replace(/\s+/g, ' ').trim();
  return /[a-z]{3}/i.test(out) ? out : null;
}

export function nameTableSummary(parsed, file) {
  const n = parsed.names;
  const vendorId = parsed.metrics.vendorId || null;
  let family = n.typographicFamily || n.family || null;
  let subfamily = n.typographicSubfamily || n.subfamily || null;
  let stripped = false;
  if (!usableName(family)) {
    family = (usableName(n.fullName) && stripStyle(n.fullName)) || (usableName(n.postscript) && nameFromFile(n.postscript)) || null;
    stripped = true;
  } else if (!n.typographicFamily && family !== stripStyle(family)) {
    // A legacy family that carries its weight ("Inter Semi Bold"): the family is "Inter".
    subfamily = family.slice(stripStyle(family).length).trim() || subfamily;
    family = stripStyle(family);
  }
  return {
    family,
    subfamily: usableName(subfamily) ? subfamily : null,
    fullName: n.fullName || null,
    postscript: n.postscript || null,
    version: n.version || null,
    foundry: n.manufacturer || (vendorId && VENDORS[vendorId]) || null,
    designer: n.designer || null,
    vendorId,
    ...(stripped && { namesStripped: true, ...(file && !family && { fileName: nameFromFile(file) }) }),
  };
}

async function analyseFile(file, { fetchBytes, detail, checker, maxBytes, referer }) {
  let got = await fetchBytes(file.url, { checker, maxBytes, referer });
  // The page address may be the one asked for ("apple.com") rather than the one
  // that served the fonts ("www.apple.com"); hotlink checks then refuse it.
  // Once more as the font's own site.
  if (!got.ok && /^http_40[34]$/.test(got.reason || '') && file.host) {
    let own = null;
    try { own = new URL(file.url).origin; } catch { /* bad url */ }
    let page = null;
    try { page = referer ? new URL(referer).origin : null; } catch { /* bad referer */ }
    if (own && own !== page) {
      const again = await fetchBytes(file.url, { checker, maxBytes, referer: `${own}/` });
      if (again.ok) got = again;
    }
  }
  if (!got.ok) return { ...file, analysed: false, reason: got.reason };
  let parsed;
  try { parsed = parseFont(got.bytes); } catch (err) {
    return { ...file, analysed: false, reason: err instanceof FontParseError ? 'unreadable' : 'error', bytes: got.bytes.length };
  }
  const nameTable = nameTableSummary(parsed, file.file);
  if (!nameTable.family) nameTable.family = nameFromFile(file.file);
  const out = {
    ...file,
    analysed: true,
    bytes: got.bytes.length,
    container: parsed.format,
    variable: parsed.variable,
    axes: parsed.axes,
    latin: parsed.metrics.latin !== false,
    nameTable,
  };
  if (detail === 'full') {
    out.names = parsed.names;
    out.metrics = parsed.metrics;
  }
  return out;
}

// Fold "Base-Arab", "Base-Cyrl" into "Base" (creating it if only subsets exist).
function foldScriptSubsets(families) {
  const out = [];
  const byName = new Map();
  for (const f of families) {
    const m = SCRIPT_SUFFIX.exec(f.family);
    const base = m ? f.family.slice(0, m.index) : f.family;
    const key = norm(base);
    let home = byName.get(key);
    if (!home) {
      home = { ...f, family: base, files: [], locals: [], weights: [], styles: [], subsets: [] };
      byName.set(key, home);
      out.push(home);
    }
    if (m) home.subsets.push(f.family);
    else home.source = f.source;
    for (const file of f.files) if (!home.files.some((x) => x.url === file.url)) home.files.push(file);
    home.locals.push(...f.locals);
    home.weights = [...new Set([...home.weights, ...(f.weights || [])])];
    home.styles = [...new Set([...home.styles, ...(f.styles || [])])];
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
 * @param {Array<string|{name,count}>} [opts.usedFamilies]  families the page sets text in, most used first
 */
export async function identifyFonts(fontsBlock, opts = {}) {
  const {
    baseUrl, detail = 'basic', checker, fetchBytes = fetchFontBytes, usedFamilies = [],
    maxFamilies = LIMITS.families, filesPerFamily = LIMITS.filesPerFamily, totalFiles = LIMITS.totalFiles, maxBytes = LIMITS.maxBytes,
  } = opts;

  const raw = [];
  const claimed = new Set();
  for (const f of (fontsBlock?.fonts || []).slice(0, 200)) {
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
    raw.push({ family: f.family, source: f.source, weights: f.weights || [], styles: f.styles || [], files, locals });
  }

  const used = usedFamilies.map((u) => (typeof u === 'string' ? u : u?.name)).filter(Boolean);
  const useRank = (name) => {
    const i = used.findIndex((u) => sameFamily(u, name) || looseSame(u, name));
    return i === -1 ? Infinity : i;
  };
  const folded = foldScriptSubsets(raw);
  const icons = folded.filter((f) => isIconFamily(f.family) && useRank(f.family) === Infinity);
  // Faces that only alias an installed font (next/font's "Geist Fallback" with
  // local("Arial") and metric overrides) are the site's own fallbacks, not web fonts.
  const fallbacks = folded.filter((f) => !f.files.length && (f.locals.length || /fallback/i.test(f.family))
    && (/fallback|backtick|fix$/i.test(f.family) || useRank(f.family) === Infinity));
  const families = folded
    .filter((f) => !icons.includes(f) && !fallbacks.includes(f))
    .map((f, i) => ({ f, i, r: useRank(f.family) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.f);

  // Files the page requested that no readable @font-face rule pointed at.
  const orphans = (fontsBlock?.loadedFiles || []).filter((u) => !claimed.has(u)).map((u) => describeFontUrl(u));

  // An orphan whose file name loosely names a family that has no file of its own
  // ("Sohne.cb178166.woff2" for "sohne-var") belongs to that family.
  const kept = families.slice(0, maxFamilies);
  for (const file of [...orphans]) {
    const home = kept.find((fam) => !fam.files.length && looseSame(fam.family, file.file));
    if (home) { home.files.push(file); orphans.splice(orphans.indexOf(file), 1); }
  }

  const loaded = new Set(fontsBlock?.loadedFiles || []);
  let budget = totalFiles;
  const out = [];

  for (const fam of kept) {
    // Up to filesPerFamily readable files, trying one more when a file is missing.
    const picked = candidates(fam.files, loaded).slice(0, Math.min(filesPerFamily + 1, budget));
    const analysed = [];
    for (const file of picked) {
      if (budget <= 0) break;
      budget--;
      const a = await analyseFile(file, { fetchBytes, detail, checker, maxBytes, referer: baseUrl });
      analysed.push(a);
      // One readable Latin file says what the family is; save the budget.
      if (a.analysed && a.latin) break;
      if (analysed.filter((x) => x.analysed).length >= filesPerFamily) break;
    }
    const unfetched = fam.files.filter((f) => !analysed.some((a) => a.url === f.url)).map((f) => ({ ...f, analysed: false, reason: 'not_sampled' }));
    out.push(buildEntry(fam, [...analysed, ...unfetched]));
  }

  // Orphan files are matched to a family by what their own name table says.
  const analysedOrphans = [];
  for (const file of candidates(orphans, loaded).slice(0, Math.max(budget, 0))) {
    analysedOrphans.push(await analyseFile(file, { fetchBytes, detail, checker, maxBytes, referer: baseUrl }));
  }
  for (const file of analysedOrphans) {
    const name = file.nameTable?.family;
    const home = name && (
      out.find((e) => sameFamily(e.nameTable?.family, name))
      || out.find((e) => sameFamily(e.family, name))
      || out.find((e) => !e.nameTable && (looseSame(e.family, name) || looseSame(e.family, file.file)))
      || out.find((e) => looseSame(e.family, name)));
    if (home) {
      home.files.push(file);
      if (!home.nameTable && file.analysed) Object.assign(home, bestOf([file]));
    } else if (name && isIconFamily(name)) {
      icons.push({ family: name, files: [file] });
    } else if (name && out.length < maxFamilies) {
      out.push(buildEntry({ family: name, source: 'detected', weights: file.weightHint ? [String(file.weightHint)] : [], styles: [], files: [file], locals: [] }, [file]));
    }
  }

  return {
    fonts: mergeSameFile(out),
    iconFonts: icons.map((f) => f.family).slice(0, 20),
    fallbacks: fallbacks.map((f) => f.family).slice(0, 20),
    sampled: out.reduce((n, f) => n + f.files.filter((x) => x.analysed || x.reason !== 'not_sampled').length, 0),
  };
}

// CSS families that draw with the same font (one file under two names, as
// figma.com's "figmaSans" and "figmaMono", or five "GeistPixel…" families that
// are one Geist Pixel) are one font: keep the first, list the other names.
function mergeSameFile(entries) {
  const out = [];
  for (const e of entries) {
    const okUrls = new Set(e.files.filter((f) => f.analysed).map((f) => f.url));
    const nt = e.nameTable;
    const home = out.find((o) => o.files.some((f) => f.analysed && okUrls.has(f.url))
      || (nt?.family && o.nameTable?.family === nt.family && o.nameTable?.version === nt.version && o.source !== 'google-fonts' && e.source !== 'google-fonts'));
    if (!home) { out.push(e); continue; }
    home.cssFamilies = [...new Set([...(home.cssFamilies || [home.family]), e.family])];
    for (const f of e.files) if (!home.files.some((x) => x.url === f.url)) home.files.push(f);
    home.weights = [...new Set([...(home.weights || []), ...(e.weights || [])])];
    home.styles = [...new Set([...(home.styles || []), ...(e.styles || [])])];
  }
  return out;
}

function bestOf(files) {
  const ok = files.find((f) => f.analysed && f.latin !== false) || files.find((f) => f.analysed);
  if (!ok) return {};
  return { nameTable: ok.nameTable, variable: ok.variable, axes: ok.axes, latin: ok.latin !== false, ...(ok.metrics && { metrics: ok.metrics, names: ok.names }) };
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
    ...(fam.subsets?.length && { subsets: fam.subsets }),
    files: files.map(({ analysed, reason, ...rest }) => ({ ...rest, analysed, ...(reason && { reason }) })),
    ...bestOf(files),
  };
}
