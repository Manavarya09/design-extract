// Pure helpers for the Vault pages: group a diff by role, label and order
// changes, and turn snapshot data into what the specimens draw. No React, no
// network, so they can be tested on their own.

export const CATEGORIES = [
  { id: 'colors', label: 'Colour' },
  { id: 'type', label: 'Type' },
  { id: 'spacing', label: 'Spacing' },
  { id: 'shape', label: 'Radii and shadows' },
  { id: 'motion', label: 'Motion' },
  { id: 'components', label: 'Components' },
  { id: 'other', label: 'Other' },
];

const SEVERITY_RANK = { none: 0, patch: 1, minor: 2, major: 3 };
export const SEVERITY_LABEL = { none: 'No change', patch: 'Patch', minor: 'Minor', major: 'Major' };

// The engine names categories itself; fold whatever it says into our six.
export function categoryOf(change) {
  const c = String(change?.category || change?.key || '').toLowerCase();
  if (/colou?r|palette/.test(c)) return 'colors';
  if (/font|type|typo|size/.test(c)) return 'type';
  if (/spac|length/.test(c)) return 'spacing';
  if (/radi|shadow|shape|border/.test(c)) return 'shape';
  if (/motion|duration|easing/.test(c)) return 'motion';
  if (/component/.test(c)) return 'components';
  return 'other';
}

export function severityRank(s) {
  return SEVERITY_RANK[s] ?? 0;
}

// [{ id, label, changes, worst }] for the categories that changed, in the
// order above, with the heaviest changes first inside each.
export function groupChanges(changes = []) {
  const groups = new Map(CATEGORIES.map((c) => [c.id, { ...c, changes: [], worst: 'none' }]));
  for (const change of changes) {
    const g = groups.get(categoryOf(change));
    g.changes.push(change);
    if (severityRank(change.severity) > severityRank(g.worst)) g.worst = change.severity;
  }
  const out = [...groups.values()].filter((g) => g.changes.length);
  for (const g of out) {
    g.changes.sort((a, b) => severityRank(b.severity) - severityRank(a.severity) || String(a.key).localeCompare(String(b.key)));
  }
  return out;
}

export function countBySeverity(changes = []) {
  const n = { major: 0, minor: 0, patch: 0 };
  for (const c of changes) if (c.severity in n) n[c.severity] += 1;
  return n;
}

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (v) => typeof v === 'string' && HEX.test(v);

// A short human label for the key: "colors.role.primary" -> "Primary colour".
export function labelFor(change) {
  const key = String(change?.key || '');
  const parts = key.split('.');
  const [group, kind, name] = parts;
  const nice = (s) => String(s || '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  if (group === 'colors' && kind === 'role') return `${cap(nice(name))} colour`;
  if (group === 'colors') return 'Palette colour';
  if (group === 'font') return `${cap(nice(kind))} font`;
  if (group === 'spacing' && kind === 'base') return 'Spacing base unit';
  if (group === 'spacing') return 'Spacing step';
  if (group === 'type' && kind === 'weight') return `${cap(nice(name))} weight`.trim();
  if (group === 'type' && kind === 'size') return 'Type size';
  if (group === 'type') return cap(nice(parts.slice(1).join(' '))) || 'Type';
  if (group === 'tokens') return `Token ${parts.slice(2).join('.') || parts[1] || ''}`.trim();
  if (group === 'radii') return 'Corner radius';
  if (group === 'shadows') return 'Shadow';
  if (group === 'motion') return 'Motion duration';
  if (group === 'components') return `${cap(nice(kind))} count`;
  return cap(nice(key.replace(/\./g, ' ')));
}

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function describeKind(kind) {
  return { added: 'Added', removed: 'Removed', changed: 'Changed' }[kind] || 'Changed';
}

// A value as text for a table cell or title.
export function show(v) {
  if (v == null) return 'none';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v;
  if (typeof v === 'object' && Array.isArray(v.layers)) return shadowText(v.layers);
  if (typeof v === 'object') return v.hex || v.family || v.raw || v.name || JSON.stringify(v);
  return String(v);
}

// A snapshot shadow ({ layers: [{ x, y, blur, spread, color, a, inset }] }) as
// CSS box-shadow text. Fully transparent layers are left out.
function shadowText(layers) {
  const rgba = (hex, a) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m || a == null || a >= 1) return hex || '#000000';
    const n = parseInt(m[1], 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${+Number(a).toFixed(2)})`;
  };
  const px = (n) => (Number(n) ? `${+Number(n).toFixed(2)}px` : '0');
  const parts = layers
    .filter((l) => l && !(l.a === 0))
    .map((l) => `${l.inset ? 'inset ' : ''}${px(l.x)} ${px(l.y)} ${px(l.blur)} ${px(l.spread)} ${rgba(l.color, l.a)}`);
  return parts.length ? parts.join(', ') : 'none';
}

// The font families a snapshot uses, heading and body first.
export function fontsOf(data) {
  const out = [];
  const add = (family, role) => {
    if (family && !out.some((f) => f.family === family)) out.push({ family, role });
  };
  add(data?.roles?.fontHeading, 'Heading');
  add(data?.roles?.fontBody, 'Body');
  for (const f of data?.fonts || []) add(f.family, null);
  return out.slice(0, 4);
}

// The colours a snapshot paints with: its roles first, then the palette.
export function paletteOf(data, limit = 12) {
  const out = [];
  const add = (hex, role) => {
    if (isHex(hex) && !out.some((c) => c.hex === hex.toLowerCase())) out.push({ hex: hex.toLowerCase(), role });
  };
  for (const role of ['primary', 'secondary', 'accent', 'text', 'background', 'surface']) add(data?.roles?.[role], role);
  for (const c of data?.colors || []) add(c.hex, null);
  return out.slice(0, limit);
}

// Spacing steps for two snapshots as bars on one scale:
// [{ value, a: boolean, b: boolean }] sorted, where a/b say who has the step.
export function spacingRows(a, b) {
  const sa = a?.spacing?.scale || [];
  const sb = b?.spacing?.scale || [];
  const values = [...new Set([...sa, ...sb])].sort((x, y) => x - y);
  return values.map((value) => ({ value, a: sa.includes(value), b: sb.includes(value) }));
}

// Readable text colour on a swatch.
export function inkOn(hex) {
  if (!isHex(hex)) return '#1c1f3b';
  const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  return lum > 0.55 ? '#1c1f3b' : '#ffffff';
}

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return String(url || '');
  }
}

export function formatWhen(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
    + ', ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

// The headline for a diff in plain words.
export function verdict(diff) {
  if (!diff?.changes?.length) return 'Nothing meaningful changed between these two.';
  const n = countBySeverity(diff.changes);
  const parts = [];
  if (n.major) parts.push(`${n.major} major`);
  if (n.minor) parts.push(`${n.minor} minor`);
  if (n.patch) parts.push(`${n.patch} patch`);
  return `${diff.changes.length} ${diff.changes.length === 1 ? 'change' : 'changes'}: ${parts.join(', ')}.`;
}
