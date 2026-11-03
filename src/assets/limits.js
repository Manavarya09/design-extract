// Caps for the asset pack. Everything the collector fetches goes through the
// guarded page network, and every fetch is counted against these.

export const ASSET_LIMITS = Object.freeze({
  // Raw inline <svg> elements read from the DOM, before de-duplication.
  rawIcons: 600,
  // Unique icons kept in a pack.
  icons: 300,
  // One icon's markup. Bigger vectors are illustrations, not icons.
  iconBytes: 24 * 1024,
  // Rendered size (px) above which an inline svg is not treated as an icon.
  iconMaxPx: 96,
  // Referenced svg files (img src, css url, sprite sheets) fetched in the page.
  svgFetches: 40,
  // Logo candidates considered.
  logoCandidates: 12,
  // Every fetch of any kind, and the bytes they may add up to.
  fetches: 60,
  fetchBytes: 4 * 1024 * 1024,
  totalBytes: 16 * 1024 * 1024,
  // Fetches that fall back to a guarded navigation when CORS blocks fetch().
  navFallbacks: 10,
  // Timeouts.
  fetchMs: 10_000,
  collectMs: 70_000,
  // Image treatment sample.
  images: 80,
  // Files in a finished zip and its size.
  zipFiles: 600,
  zipBytes: 24 * 1024 * 1024,
});
