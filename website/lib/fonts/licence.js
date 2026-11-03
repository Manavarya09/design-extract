// Licence classification for a font a site loads.
//
// This reads what the font file says (name table licence text and URL, copyright,
// vendor, embedding flags) and who serves it (the host). It is evidence, not a
// legal opinion: every result carries `verify: true` and the text to show beside
// it. A font file saying "OFL" is trusted less than the same file coming from
// Google Fonts; a file that says nothing is "unknown", never "free".
//
//   classifyLicence(font) -> {
//     kind: 'open' | 'adobe' | 'commercial' | 'unknown',
//     label, licence, confidence: 'high'|'medium'|'low', evidence: [string],
//     embedding, foundryUrl, verify: true, note
//   }
//
// `open` covers OFL and the other licences the Google Fonts catalogue uses
// (Apache 2.0, Ubuntu Font Licence). `font` is an entry from identifyFonts()
// with detail 'full'.

import { findFamily } from './catalogue.js';

export const VERIFY_NOTE = 'Verify before use. This reads the font file and the host that serves it, not a contract.';

const OPEN_PATTERNS = [
  { re: /sil open font licen[sc]e|scripts\.sil\.org\/ofl|openfontlicense\.org|\bOFL\b/i, name: 'SIL Open Font License 1.1' },
  { re: /apache licen[sc]e|apache\.org\/licenses/i, name: 'Apache License 2.0' },
  { re: /ubuntu font licen[sc]e|ubuntu\.com\/legal\/font-licence/i, name: 'Ubuntu Font Licence' },
];

// Words in a licence field that mean paid or restricted use.
const COMMERCIAL_RE = /\b(eula|end[- ]user licen[sc]e|licen[sc]ed to|may not be (?:copied|redistributed|embedded)|all rights reserved|commercial licen[sc]e|webfont licen[sc]e|desktop licen[sc]e|proprietary)\b/i;
const FOUNDRY_RE = /\b(monotype|linotype|hoefler|frere-jones|type network|klim|commercial type|dalton maag|fontfont|\bitc\b|berthold|adobe systems|emigre|village|lineto|grilli|colophon|pangram|optimo|production type|sharp type|abc dinamo|typotheque|paratype|fontshop|h&co|h&amp;co)\b/i;
const COMMERCIAL_HOSTS = new Set(['typography-com', 'monotype', 'webtype', 'webink']);

// OS/2 fsType low bits: how the foundry lets the font be embedded.
export function embeddingOf(fsType) {
  if (fsType == null) return null;
  const mode = fsType & 0x0f;
  const flags = [];
  if (fsType & 0x0100) flags.push('no subsetting');
  if (fsType & 0x0200) flags.push('bitmap embedding only');
  const base = mode === 0 ? 'installable' : mode & 0x02 ? 'restricted' : mode & 0x04 ? 'preview and print' : mode & 0x08 ? 'editable' : 'installable';
  return { fsType, mode: base, flags, restricted: base === 'restricted' };
}

function openLicenceIn(text) {
  for (const p of OPEN_PATTERNS) if (p.re.test(text || '')) return p.name;
  return null;
}

export function classifyLicence(font) {
  const names = font.names || {};
  const evidence = [];
  const licenceText = [names.licence, names.licenceUrl].filter(Boolean).join(' ');
  const embedding = embeddingOf(font.metrics?.fsType);
  const foundryUrl = names.vendorUrl || names.licenceUrl || null;
  const inGoogle = findFamily(font.nameTable?.family || font.family);
  const providerId = font.provider?.id;
  const done = (kind, label, licence, confidence, note) => ({
    kind, label, licence: licence || null, confidence, evidence, embedding, foundryUrl, verify: true, note: note || VERIFY_NOTE,
  });

  if (providerId === 'adobe-fonts') {
    evidence.push('Served from Adobe Fonts (use.typekit.net)');
    return done('adobe', 'Adobe Fonts', 'Adobe Fonts licence', 'high',
      'Adobe Fonts are licensed to the site\'s Adobe subscription. They cannot be self-hosted or reused elsewhere without your own plan. Verify before use.');
  }

  const open = openLicenceIn(licenceText);
  if (open) evidence.push(`Font file names the ${open}`);
  const googleHost = providerId === 'google-fonts' || providerId === 'bunny-fonts';
  if (googleHost) evidence.push('Served from Google Fonts or its mirror');
  if (inGoogle) evidence.push(`${inGoogle.n} is in the Google Fonts catalogue`);

  if (open && (googleHost || inGoogle)) return done('open', 'Open source (Google Fonts)', open, 'high');
  if (googleHost) return done('open', 'Open source (Google Fonts)', open, 'high');
  if (open) return done('open', 'Open source', open, 'medium');

  const commercialHost = COMMERCIAL_HOSTS.has(providerId);
  if (commercialHost) evidence.push(`Served from ${font.provider.label}, a paid font service`);
  const commercialText = COMMERCIAL_RE.test(licenceText) || COMMERCIAL_RE.test(names.copyright || '');
  if (commercialText) evidence.push('Licence or copyright text points to a paid or restricted licence');
  const foundry = FOUNDRY_RE.exec([names.manufacturer, names.copyright, names.trademark, names.vendorUrl].filter(Boolean).join(' '));
  if (foundry) evidence.push(`Foundry in the file: ${foundry[0]}`);
  if (embedding?.restricted) evidence.push('The file marks embedding as restricted');

  if (commercialHost || (commercialText && foundry) || (foundry && !inGoogle)) {
    return done('commercial', 'Commercial foundry', names.licence ? 'Stated in the file' : null, commercialHost ? 'high' : 'medium');
  }
  if (commercialText) return done('commercial', 'Commercial or restricted', 'Stated in the file', 'low');

  if (inGoogle) {
    return done('unknown', 'Self-hosted, possibly a Google Fonts family', null, 'low',
      `${inGoogle.n} exists in Google Fonts, but this file does not state a licence. Check where the site got it. ${VERIFY_NOTE}`);
  }
  if (providerId === 'fontshare') evidence.push('Fontshare fonts use the ITF Free Font License, which is not the OFL');
  if (font.kind === 'self-hosted') evidence.push('Self-hosted, and the file does not state a licence');
  return done('unknown', 'Self-hosted, licence unknown', null, 'low');
}

export const LICENCE_KINDS = ['open', 'adobe', 'commercial', 'unknown'];
