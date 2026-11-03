// Which version of a site a visitor sees. Pure, so it can be tested alone.
//
// Every saved snapshot can become a version (n = 1, 2, ...). The owner may pin
// a version: visitors then see that one as "current", versions after it are
// hidden from them, and new snapshots keep arriving for the owner to review.
// Visitors may also pick an older visible version ("view as of") by number or
// by date.

// versions: [{ n, created_at }] in any order.
export function visibleVersions(versions, pinned) {
  const list = [...(versions || [])].sort((a, b) => b.n - a.n);
  if (pinned == null) return list;
  return list.filter((v) => v.n <= pinned);
}

// Latest version created at or before `iso`, or null.
export function versionAsOf(visible, iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return visible.find((v) => Date.parse(v.created_at) <= t) || null;
}

// { current, picked, version } where current is what the site serves by
// default, picked says whether the visitor chose another one, and version is
// the one to show. An unknown or hidden request falls back to current.
export function resolveVersion(versions, { pinned = null, n = null, asOf = null } = {}) {
  const visible = visibleVersions(versions, pinned);
  const current = visible[0] || null;
  let version = current;
  let picked = false;
  const want = Number(n);
  if (n != null && n !== '' && Number.isInteger(want)) {
    const hit = visible.find((v) => v.n === want);
    if (hit) { version = hit; picked = hit.n !== current?.n; }
  } else if (asOf) {
    const hit = versionAsOf(visible, asOf);
    if (hit) { version = hit; picked = hit.n !== current?.n; }
  }
  return { current, version, picked, visible };
}

// Should a freshly built document become a new version? Only when its content
// differs from the newest version (the database checks this again under a lock).
export function isNewContent(latestHash, hash) {
  return !!hash && latestHash !== hash;
}
