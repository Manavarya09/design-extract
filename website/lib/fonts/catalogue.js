// The bundled Google Fonts metrics snapshot (see scripts/build-font-catalogue.mjs).
// Numbers and names only; no font files.

import snapshot from './data/google-fonts-metrics.json' with { type: 'json' };

export const catalogue = snapshot;
export const CATALOGUE_AS_OF = snapshot.asOf;

export const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

const byName = new Map(snapshot.families.map((f) => [normName(f.n), f]));

// The catalogue entry for a family name ("Inter", "inter", "Inter Tight"), or null.
// Self-hosted copies often carry a suffix the Google release does not
// ("Inter Variable", "Mona Sans VF", "Geist Mono Web"), so those are tried too.
export function findFamily(name) {
  const exact = byName.get(normName(name));
  if (exact) return exact;
  const trimmed = String(name || '').replace(/[\s_-]*(variable|var|vf|web|webfont|static)$/i, '');
  return trimmed !== String(name || '') ? byName.get(normName(trimmed)) || null : null;
}

// The Google Fonts specimen page for a family.
export function googleFontsUrl(family) {
  return `https://fonts.google.com/specimen/${encodeURIComponent(family).replace(/%20/g, '+')}`;
}

// css2 stylesheet URL that loads the upright styles of a family in a page.
// A static family (no wght axis) must be asked for by its exact weights: css2
// answers 400 to a range, so the specimen would silently fall back.
export function googleCssUrl(entry) {
  const [lo, hi] = entry.wt;
  const name = encodeURIComponent(entry.n).replace(/%20/g, '+');
  const weights = entry.ws?.length ? entry.ws.join(';') : lo === hi ? lo : `${lo}..${hi}`;
  return `https://fonts.googleapis.com/css2?family=${name}:wght@${weights}&display=swap`;
}
