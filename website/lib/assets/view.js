// What the Assets tab shows, as plain functions: search over icons, the match
// badge, the headline sentences and the data: URL an icon previews from.

/** Case-insensitive search over an icon's name, library match and where it is used. */
export function filterIcons(icons, query = '', { onlyMatched = false } = {}) {
  const terms = String(query).toLowerCase().split(/\s+/).filter(Boolean);
  return (icons || []).filter((icon) => {
    if (onlyMatched && !(icon.match && icon.match.tier === 'exact')) return false;
    if (!terms.length) return true;
    const hay = [
      icon.name, icon.match?.name, icon.match?.libraryName, icon.match?.library, icon.match?.variant,
      icon.style?.mode, icon.style?.corner, ...(icon.contexts || []), ...(icon.sources || []),
    ].filter(Boolean).join(' ').toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
}

/** { text, tone } for the badge on an icon tile. tone: 'exact' | 'close' | 'none'. */
export function matchBadge(icon) {
  const m = icon?.match;
  if (!m || m.tier === 'none') return { text: 'Custom', tone: 'none' };
  const text = `${m.libraryName}${m.variant ? ` ${m.variant}` : ''}`;
  return m.tier === 'exact' ? { text, tone: 'exact' } : { text: `${text} (${m.similarity}%)`, tone: 'close' };
}

/** The sentence under the library verdict. */
export function libraryHeadline(manifest) {
  const v = manifest?.library?.verdict;
  const n = manifest?.counts?.icons || 0;
  if (!n) return 'No icons were found on this page.';
  if (!v) {
    const some = (manifest?.icons || []).filter((i) => i.match?.tier === 'exact').length;
    return some
      ? `${n} icon${n === 1 ? '' : 's'}, mostly drawn for this site: ${some} match a library exactly, too few (or too plain, like chevrons and crosses) to say the site uses it.`
      : `${n} icon${n === 1 ? '' : 's'}, none matched a known library: they look custom or come from one we do not carry.`;
  }
  return `${v.name}${v.variant ? ` (${v.variant})` : ''}: ${v.exact} of ${v.total} icons match its artwork exactly.`;
}

/** A data: URL an <img> can show for an svg string (the markup was sanitised when the pack was built). */
export function svgDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function packFileLabel(role) {
  return {
    favicon: 'Favicon', 'favicon-svg': 'SVG favicon', 'apple-touch-icon': 'Apple touch icon', 'mask-icon': 'Safari mask icon',
    'app-icon': 'App icon (manifest)', 'maskable-icon': 'Maskable app icon', 'og-image': 'Open Graph image', 'twitter-image': 'Twitter image',
  }[role] || role;
}

export function bytesLabel(n) {
  if (!Number.isFinite(n)) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
