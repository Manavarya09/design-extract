// STUB: replaced by stream B (src/snapshot/). Drop this file at merge.
// Same frozen signatures as plan section 9, with a much cruder body so the
// monitor worker can run end to end before stream B lands:
//   toSnapshot(design, { url, viewport }) -> Snapshot
//   diffSnapshots(a, b, { volatileKeys }) -> { score, severity, changes[], suppressed[] }
//   changeKeys(diff) -> string[]

const ROLES = ['primary', 'secondary', 'accent', 'text', 'background', 'surface'];

export function toSnapshot(design, { url, viewport = { w: 1440, h: 900 } } = {}) {
  const roles = {};
  for (const r of ROLES) roles[r] = design?.colors?.[r]?.hex || design?.colors?.[r] || null;
  const families = (design?.typography?.families || []).map((f) => String(f.name || f.family || f).toLowerCase());
  return {
    v: 1,
    url,
    capturedAt: new Date().toISOString(),
    engine: 'stub',
    viewport,
    roles: { ...roles, fontHeading: families[0] || null, fontBody: families[1] || families[0] || null },
    tokens: {},
  };
}

export function diffSnapshots(a, b) {
  const changes = [];
  for (const k of Object.keys({ ...a.roles, ...b.roles })) {
    const from = a.roles?.[k] ?? null;
    const to = b.roles?.[k] ?? null;
    if (from === to) continue;
    changes.push({
      key: `roles.${k}`, category: k.startsWith('font') ? 'type' : 'colors',
      kind: from === null ? 'added' : to === null ? 'removed' : 'changed', severity: 'major', from, to,
    });
  }
  const score = Math.min(100, changes.length * 12);
  return { score, severity: changes.length ? 'major' : 'none', changes, suppressed: [] };
}

export function changeKeys(diff) {
  return diff.changes.map((c) => c.key);
}
