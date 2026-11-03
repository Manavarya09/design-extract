// Stack X-ray in Vault snapshots, and the "stack changed" monitor signal.
//
// A snapshot carries two fields:
//   stack          [{ id, group, v, k }]  what is detected and which version.
//                  Hashed with the snapshot, so a changed stack is a new
//                  snapshot, and it is what the monitor diff compares.
//   stackEvidence  { v, sig, items: { id: { c, e, x } } }  confidence, the best
//                  evidence and extras (build ids, config hints). Left out of
//                  the content hash: build ids change on every deploy and must
//                  not read as a change.

import { getSignatures, nameOf } from './engine.js';

export const SNAPSHOT_MIN_CONFIDENCE = 0.6;
const EVIDENCE_PER_ITEM = 3;

/** Fields to merge into a snapshot, or {} when stack detection did not run. */
export function stackSnapshotFields(result) {
  if (!result || !Array.isArray(result.detections)) return {};
  const keep = result.detections.filter((d) => d.confidence >= SNAPSHOT_MIN_CONFIDENCE);
  const stack = keep
    .map((d) => ({ id: d.id, group: d.group, v: d.version || null, k: d.versionKind || null }))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const items = {};
  for (const d of keep) {
    items[d.id] = {
      c: d.confidence,
      e: d.evidence.slice(0, EVIDENCE_PER_ITEM).map((e) => [e.type, e.detail]),
      ...(d.extras ? { x: d.extras } : {}),
      ...(d.implied ? { i: 1 } : {}),
    };
  }
  return { stack, stackEvidence: { v: 1, sig: result.signaturesVersion, items } };
}

// ------------------------------------------------------------------ diffing

const SEVERITY_BY_GROUP = {
  // [added or removed, major version change, minor version change]
  framework: ['major', 'major', 'minor'],
  css: ['major', 'major', 'minor'],
  component: ['major', 'minor', 'patch'],
  library: ['minor', 'minor', 'patch'],
  icons: ['minor', 'patch', 'patch'],
  animation: ['minor', 'patch', 'patch'],
  fonts: ['minor', 'patch', 'patch'],
  analytics: ['patch', 'patch', 'patch'],
  hosting: ['patch', 'patch', 'patch'],
};

function parts(v) {
  const m = /^(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(String(v || ''));
  return m ? [Number(m[1]), m[2] === undefined ? null : Number(m[2]), m[3] === undefined ? null : Number(m[3])] : null;
}

/**
 * How a version moved: 'major', 'minor', 'patch' or null for no change worth
 * reporting. Only two exact versions are compared in full. When either side is
 * a floor ("3.4+") or a "3.x" guess, only a change of major version counts, so
 * a bundle that stops exposing a feature does not read as a downgrade.
 */
export function versionMove(from, to) {
  if (!from?.v || !to?.v) return null;
  const a = parts(from.v), b = parts(to.v);
  if (!a || !b) return from.v === to.v ? null : 'patch';
  if (a[0] !== b[0]) return 'major';
  if (from.k !== 'exact' || to.k !== 'exact') return null;
  if ((a[1] ?? 0) !== (b[1] ?? 0)) return 'minor';
  if ((a[2] ?? 0) !== (b[2] ?? 0)) return 'patch';
  return from.v === to.v ? null : 'patch';
}

function change(key, kind, severity, from, to) {
  return { key, category: 'stack', kind, severity, from: from ?? null, to: to ?? null };
}

/**
 * Compare two snapshots' stack lists. Returns diff-engine style changes, or []
 * when either side has no stack list (a snapshot saved before X-ray existed, so
 * the first one with a stack never reads as "everything was added").
 */
export function diffStack(a, b) {
  const changes = [];
  if (!Array.isArray(a) || !Array.isArray(b)) return changes;
  const before = new Map(a.map((d) => [d.id, d]));
  const after = new Map(b.map((d) => [d.id, d]));
  const sev = (group) => SEVERITY_BY_GROUP[group] || SEVERITY_BY_GROUP.analytics;
  for (const [id, d] of before) {
    if (!after.has(id)) changes.push(change(`stack.${id}`, 'removed', sev(d.group)[0], d.v, null));
  }
  for (const [id, d] of after) {
    const prev = before.get(id);
    if (!prev) { changes.push(change(`stack.${id}`, 'added', sev(d.group)[0], null, d.v)); continue; }
    const move = versionMove(prev, d);
    if (!move) continue;
    const [, major, minor] = sev(d.group);
    changes.push(change(`stack.${id}`, 'changed', move === 'major' ? major : move === 'minor' ? minor : 'patch', prev.v, d.v));
  }
  return changes.sort((x, y) => (x.key < y.key ? -1 : 1));
}

/** One readable line for a stack change, for summaries and emails. */
export function stackLine(c) {
  const id = String(c.key || '').replace(/^stack\./, '');
  const name = nameOf(id, getSignatures());
  if (c.kind === 'changed') return `${name} ${c.from || 'unversioned'} → ${c.to || 'unversioned'}`;
  const v = c.from || c.to;
  return `${name} ${c.kind === 'added' ? 'appeared' : 'vanished'}${v ? ` (${v})` : ''}`;
}
