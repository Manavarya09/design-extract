// Content hash of a document: keys sorted so equal data hashes the same, and
// capturedAt left out so re-reading an unchanged site does not make a version.
// (Kept apart from vault/core.js, which calls into this feature.)

import { createHash } from 'node:crypto';

function stable(v) {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}

export function docContentHash(doc) {
  const { capturedAt, ...rest } = doc;
  return createHash('sha256').update(stable(rest)).digest('hex');
}
