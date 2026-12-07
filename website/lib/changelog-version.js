// The newest release in a CHANGELOG.md: the highest `## [x.y.z]` heading.
// Used by /changelog for its intro, so the page never names a stale version.
export function latestVersion(md) {
  const versions = [...String(md || '').matchAll(/^## \[(\d+)\.(\d+)\.(\d+)\]/gm)]
    .map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
  if (!versions.length) return null;
  versions.sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]);
  return versions[0].join('.');
}
