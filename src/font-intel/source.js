// Reading a font's @font-face `src` and working out who serves it.
//
//   parseSrc(src, baseUrl)      -> [{ kind: 'url'|'local'|'data', url?, name?, format? }]
//   describeFontUrl(url)        -> { host, provider, kind, file, slug, weightHint, styleHint, format }
//
// Everything here is string work: no network, no files.

// url(...) with optional format(...), or local(...).
const SRC_ITEM = /(url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)(?:\s*format\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\))?)|local\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/gi;

export function parseSrc(src, baseUrl) {
  const out = [];
  if (!src) return out;
  const re = new RegExp(SRC_ITEM.source, 'gi');
  let m;
  while ((m = re.exec(String(src))) !== null) {
    if (m[1]) {
      const raw = (m[2] ?? m[3] ?? m[4] ?? '').trim();
      if (!raw) continue;
      if (raw.startsWith('data:')) { out.push({ kind: 'data' }); continue; }
      let url;
      try { url = new URL(raw, baseUrl).href; } catch { continue; }
      out.push({ kind: 'url', url, format: (m[5] ?? m[6] ?? m[7] ?? '').toLowerCase() || undefined });
    } else {
      out.push({ kind: 'local', name: (m[8] ?? m[9] ?? m[10] ?? '').trim() });
    }
  }
  return out;
}

// Hosts that serve fonts, by what kind of licence usually goes with them.
//   open       Google Fonts and mirrors of its open fonts
//   adobe      Adobe Fonts (Typekit): licensed to the site's subscription, not transferable
//   commercial a foundry's own hosted-font service
//   cdn        a general font CDN whose catalogue mixes free and paid fonts
const PROVIDERS = [
  { test: (h) => h === 'fonts.gstatic.com' || h === 'fonts.googleapis.com', id: 'google-fonts', label: 'Google Fonts', kind: 'open' },
  { test: (h) => h === 'fonts.bunny.net', id: 'bunny-fonts', label: 'Bunny Fonts (Google Fonts mirror)', kind: 'open' },
  { test: (h) => h === 'use.typekit.net' || h === 'p.typekit.net' || h === 'use.typekit.com' || h.endsWith('.typekit.net'), id: 'adobe-fonts', label: 'Adobe Fonts', kind: 'adobe' },
  { test: (h) => h === 'use.edgefonts.net', id: 'adobe-edge', label: 'Adobe Edge Web Fonts', kind: 'open' },
  { test: (h) => h === 'cloud.typography.com' || h.endsWith('.typography.com'), id: 'typography-com', label: 'Cloud.typography (Hoefler&Co)', kind: 'commercial' },
  { test: (h) => h === 'fast.fonts.net' || h.endsWith('.fonts.net'), id: 'monotype', label: 'Fonts.com (Monotype)', kind: 'commercial' },
  { test: (h) => h === 'cloud.webtype.com' || h.endsWith('.webtype.com'), id: 'webtype', label: 'Webtype', kind: 'commercial' },
  { test: (h) => h === 'fnt.webink.com' || h.endsWith('.webink.com'), id: 'webink', label: 'Webink', kind: 'commercial' },
  { test: (h) => h === 'fonts.cdnfonts.com', id: 'cdnfonts', label: 'CDNFonts', kind: 'cdn' },
  { test: (h) => h === 'cdn.fontshare.com' || h === 'api.fontshare.com', id: 'fontshare', label: 'Fontshare (ITF free licence)', kind: 'cdn' },
  { test: (h) => h === 'cdn.jsdelivr.net' || h === 'unpkg.com', id: 'npm-cdn', label: 'npm CDN', kind: 'cdn' },
];

export function providerFor(host) {
  const h = String(host || '').toLowerCase();
  return PROVIDERS.find((p) => p.test(h)) || null;
}

const WEIGHT_WORDS = [
  [/thin|hairline/i, 100], [/extra-?light|ultra-?light/i, 200], [/light/i, 300], [/regular|normal|book/i, 400],
  [/medium/i, 500], [/semi-?bold|demi-?bold/i, 600], [/extra-?bold|ultra-?bold|heavy/i, 800], [/black/i, 900], [/bold/i, 700],
];

function titleCase(slug) {
  return slug.replace(/[-_+]+/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase()).trim();
}

/**
 * What a font URL says about itself: the host's provider, the file name, and
 * hints from the path (Google's /s/<family>/ folder, weight and style words).
 */
export function describeFontUrl(rawUrl, declaredFormat) {
  let u;
  try { u = new URL(rawUrl); } catch { return { url: rawUrl, host: '', provider: null, kind: 'unknown', file: '', format: 'unknown' }; }
  const host = u.hostname.toLowerCase();
  const provider = providerFor(host);
  let file = u.pathname.split('/').pop() || '';
  try { file = decodeURIComponent(file); } catch { /* keep the raw name */ }
  const ext = (/\.([a-z0-9]+)$/i.exec(file)?.[1] || '').toLowerCase();
  const declared = declaredFormat === 'truetype' ? 'ttf' : declaredFormat === 'opentype' ? 'otf' : declaredFormat;
  const format = ['woff2', 'woff', 'ttf', 'otf'].includes(ext) ? ext : declared || ext || 'unknown';
  let slug = null;
  if (provider?.id === 'google-fonts' || provider?.id === 'bunny-fonts') {
    const g = /^\/s\/([^/]+)\//.exec(u.pathname) || /^\/files\/([a-z0-9-]+?)-(?:latin|cyrillic|greek|vietnamese)/.exec(u.pathname);
    if (g) slug = g[1];
  } else if (/fontsource/.test(u.pathname)) {
    const f = /@fontsource(?:-variable)?\/([^/@]+)/.exec(u.pathname);
    if (f) slug = f[1];
  }
  const stem = file.replace(/\.[a-z0-9]+$/i, '');
  let weightHint = null;
  for (const [re, w] of WEIGHT_WORDS) if (re.test(stem)) { weightHint = w; break; }
  const num = /(?:^|[-_ ])([1-9]00)(?:[-_ .]|$)/.exec(stem);
  if (num) weightHint = Number(num[1]);
  return {
    url: u.href,
    host,
    provider: provider ? { id: provider.id, label: provider.label } : null,
    kind: provider ? provider.kind : 'self-hosted',
    file,
    format,
    slug,
    familyHint: slug ? titleCase(slug) : null,
    weightHint,
    styleHint: /italic|oblique/i.test(stem) ? 'italic' : null,
  };
}
