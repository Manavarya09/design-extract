// Share links: the parts that are plain logic, safe to use in the browser and
// the API alike. Tokens are made in share-server.js.
//
// What a public viewer sees is decided here by whitelist: a field has to be
// named below to leave the building. Ids, user ids, labels, pins, the project
// name, screenshots and monitor internals are never in the list.

export const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;
export const isShareToken = (t) => typeof t === 'string' && TOKEN_RE.test(t);

export const SHARE_KINDS = ['snapshot', 'compare', 'project'];

export const EXPIRIES = [
  { id: '1d', label: '1 day', days: 1 },
  { id: '7d', label: '7 days', days: 7 },
  { id: '30d', label: '30 days', days: 30 },
  { id: 'never', label: 'No expiry', days: null },
];

// The ISO time an expiry choice ends, null for "never", undefined for a
// choice we do not offer.
export function expiryFor(id, now = new Date()) {
  const e = EXPIRIES.find((x) => x.id === id);
  if (!e) return undefined;
  return e.days == null ? null : new Date(now.getTime() + e.days * 86_400_000).toISOString();
}

// 'live' | 'revoked' | 'expired' for a shares row.
export function shareState(row, now = new Date()) {
  if (!row) return 'revoked';
  if (row.revoked_at) return 'revoked';
  if (row.expires_at && new Date(row.expires_at) <= now) return 'expired';
  return 'live';
}

export function shareUrl(origin, token) {
  return `${String(origin || '').replace(/\/$/, '')}/s?t=${encodeURIComponent(token)}`;
}

const SNAPSHOT_KEYS = [
  'v', 'url', 'finalUrl', 'capturedAt', 'engine', 'roles', 'colors', 'fonts', 'sizes', 'spacing',
  'radii', 'shadows', 'motion', 'components', 'scores', 'tokens',
];

// Only the design data, from a snapshot's `data`.
export function sanitizeSnapshotData(data) {
  const out = {};
  if (!data || typeof data !== 'object') return out;
  for (const k of SNAPSHOT_KEYS) if (data[k] !== undefined) out[k] = data[k];
  return out;
}

const CHANGE_KEYS = ['key', 'category', 'kind', 'severity', 'from', 'to', 'deltaE'];

export function sanitizeDiff(diff) {
  if (!diff || typeof diff !== 'object') return null;
  return {
    score: diff.score ?? 0,
    severity: diff.severity ?? 'none',
    counts: diff.counts ?? null,
    changes: (diff.changes || []).map((c) => Object.fromEntries(CHANGE_KEYS.filter((k) => c[k] !== undefined).map((k) => [k, c[k]]))),
  };
}

// Where a snapshot's `snapshots` row is shown publicly: when it was read, the
// page, and the design data. Not its id, label or pin.
export function publicSnapshot(row) {
  return { url: row.url, capturedAt: row.created_at, data: sanitizeSnapshotData(row.data) };
}

// What GET /api/share/:token returns.
//   snapshot: { snapshot }
//   compare:  { a, b, diff }
//   project:  { snapshot (newest), history: [{ capturedAt, colors }] }
export function publicPayload(share, parts) {
  const base = { kind: share.kind, createdAt: share.created_at, expiresAt: share.expires_at || null };
  if (share.kind === 'snapshot') return { ...base, snapshot: publicSnapshot(parts.a) };
  if (share.kind === 'compare') {
    return { ...base, a: publicSnapshot(parts.a), b: publicSnapshot(parts.b), diff: sanitizeDiff(parts.diff) };
  }
  return {
    ...base,
    site: parts.site || null,
    snapshot: parts.latest ? publicSnapshot(parts.latest) : null,
    history: (parts.history || []).map((h) => ({ capturedAt: h.created_at, roles: h.roles || null })),
  };
}

// A row for the owner's list of links.
export function ownerShare(row, now = new Date()) {
  return {
    token: row.token,
    kind: row.kind,
    created_at: row.created_at,
    expires_at: row.expires_at || null,
    revoked_at: row.revoked_at || null,
    state: shareState(row, now),
    a: row.a || null,
    b: row.b || null,
    project_id: row.project_id || null,
  };
}
