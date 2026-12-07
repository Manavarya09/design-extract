// Stack X-ray for the project page: what the API sends, built from snapshot
// rows. Pure, so the free/Pro line is unit-tested (view.test.js).
//
// Free: names and groups of the latest snapshot's stack, nothing else.
// Pro: versions and how far to trust them, confidence, evidence, extras, and
// the history of changes across the project's snapshots.

import { diffStack, getSignatures } from '../../../src/stack-xray/index.js';

const BY_ID = new Map(getSignatures().signatures.map((s) => [s.id, s]));
const GROUP_LABEL = new Map(getSignatures().groups.map((g) => [g.id, g.label]));
const GROUP_ORDER = getSignatures().groups.map((g) => g.id);

export const KIND_NOTE = {
  exact: 'Read directly from the page, a banner or a versioned URL.',
  floor: 'At least this version: the page uses features that only exist from it.',
  major: 'Major version only: the page does not say which release.',
  build: 'A build identifier, not a release number.',
};

function describe(entry, evidence, pro) {
  const def = BY_ID.get(entry.id);
  const base = { id: entry.id, name: def?.name || entry.id, group: entry.group, logo: def?.logo || null, site: def?.site || null };
  if (!pro) return base;
  const ev = evidence?.items?.[entry.id];
  return {
    ...base,
    version: entry.v || null,
    versionKind: entry.k || null,
    versionNote: entry.k ? KIND_NOTE[entry.k] || null : null,
    confidence: ev?.c ?? null,
    implied: !!ev?.i,
    evidence: (ev?.e || []).map(([type, detail]) => ({ type, detail })),
    extras: ev?.x || null,
  };
}

function groupsOf(items) {
  const by = new Map();
  for (const it of items) {
    if (!by.has(it.group)) by.set(it.group, []);
    by.get(it.group).push(it);
  }
  return GROUP_ORDER.filter((g) => by.has(g)).map((g) => ({ id: g, label: GROUP_LABEL.get(g) || g, items: by.get(g) }));
}

/**
 * rows: [{ id, created_at, label, source, stack }] oldest first (stack may be null).
 * current: { id, stack, stackEvidence } for the snapshot being shown, or null.
 */
export function buildStackView({ rows = [], current = null, pro = false }) {
  const stack = Array.isArray(current?.stack) ? current.stack : null;
  const out = {
    pro,
    locked: !pro,
    signaturesVersion: getSignatures().version,
    snapshotId: current?.id || null,
    detected: stack !== null,
    groups: stack ? groupsOf(stack.map((e) => describe(e, current.stackEvidence, pro))) : [],
    history: [],
  };
  if (!pro) return out;

  const withStack = rows.filter((r) => Array.isArray(r.stack));
  const events = [];
  for (let i = 1; i < withStack.length; i++) {
    const changes = diffStack(withStack[i - 1].stack, withStack[i].stack);
    if (!changes.length) continue;
    events.push({
      snapshotId: withStack[i].id,
      at: withStack[i].created_at,
      source: withStack[i].source || null,
      changes: changes.map((c) => ({
        id: c.key.replace(/^stack\./, ''),
        name: BY_ID.get(c.key.replace(/^stack\./, ''))?.name || c.key,
        kind: c.kind, severity: c.severity, from: c.from, to: c.to,
      })),
    });
  }
  out.history = events.reverse();   // newest first
  out.firstSeen = withStack[0]?.created_at || null;
  out.snapshotsWithStack = withStack.length;
  return out;
}

/**
 * A copy of a snapshot with the Pro part of the stack removed: versions, how
 * they were read, and the evidence. Names and groups stay. Other routes that
 * hand out whole snapshots use this for plans without Pro capture.
 */
export function stripStackForFree(snapshot) {
  const data = snapshot?.data;
  if (!data || typeof data !== 'object') return snapshot;
  if (!('stack' in data) && !('stackEvidence' in data)) return snapshot;
  const { stackEvidence, stack, ...rest } = data;
  const out = { ...rest };
  if (Array.isArray(stack)) out.stack = stack.map((e) => ({ id: e.id, group: e.group }));
  else if (stack !== undefined) out.stack = stack;
  return { ...snapshot, data: out };
}
