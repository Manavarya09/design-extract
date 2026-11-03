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
  { id: 'stack', label: 'Stack' },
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
  if (/stack/.test(c)) return 'stack';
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
    g.changes.sort((a, b) => severityRank(b.severity) - severityRank(a.severity)
      || rolePriority(a) - rolePriority(b) || String(a.key).localeCompare(String(b.key)));
  }
  return out;
}

// Three or more palette colours added (or removed) read as one row with a
// strip of swatches, not a dozen rows: { key, kind, hexes, palette: true }.
export function collapsePalette(changes = [], min = 3) {
  const out = [];
  const bucket = { added: [], removed: [] };
  for (const c of changes) {
    if (String(c.key).startsWith('colors.palette:') && (c.kind === 'added' || c.kind === 'removed')) bucket[c.kind].push(c);
    else out.push(c);
  }
  for (const kind of ['added', 'removed']) {
    const list = bucket[kind];
    if (list.length >= min) {
      out.push({
        key: `colors.palette.${kind}`, category: 'colors', kind, palette: true,
        severity: list.reduce((w, c) => (severityRank(c.severity) > severityRank(w) ? c.severity : w), 'none'),
        label: `${list.length} palette colours`,
        hexes: list.map((c) => c.to || c.from),
      });
    } else out.push(...list);
  }
  return out;
}

// Held-back items grouped by what and why: [{ label, why, count, keys }].
export function groupSuppressed(list = []) {
  const map = new Map();
  for (const s of list) {
    const label = s.label || s.key;
    const why = s.why || s.reason;
    const k = `${label}|${why}`;
    if (!map.has(k)) map.set(k, { label, why, count: 0, keys: [] });
    const g = map.get(k);
    g.count += 1;
    g.keys.push(s.key);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

// Roles (primary colour, body font, H1 size) read before palette entries;
// a reassigned role reads last, since nothing new was painted.
const LEAD = ['colors.role.primary', 'font.heading', 'font.body', 'colors.role.background', 'colors.role.text', 'type.size.h1', 'type.size.body', 'spacing.base'];
function rolePriority(c) {
  if (c.reassigned) return LEAD.length + 2;
  const i = LEAD.indexOf(String(c.key));
  if (i >= 0) return i;
  return /^(colors\.role\.|type\.size\.)/.test(String(c.key)) ? LEAD.length : LEAD.length + 1;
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
  if (change?.label) return change.label;   // the server names it (annotateDiff)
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
export function show(v, key = '') {
  if (v == null) return 'none';
  if (typeof v === 'number') return `${v}${unitFor(key)}`;
  if (typeof v === 'string') return v;
  if (typeof v === 'object' && Array.isArray(v.layers)) return shadowCss(v);
  if (typeof v === 'object') return v.hex || v.family || v.raw || v.name || JSON.stringify(v);
  return String(v);
}

// Numbers under these keys are lengths or durations.
export function unitFor(key) {
  const k = String(key || '');
  if (/^(type\.size\.|sizes\.value:|spacing\.|radii\.value:|components\.[a-z]+\.radius$)/i.test(k)) return 'px';
  if (/^motion\.duration:/.test(k)) return 'ms';
  return '';
}

// A snapshot shadow ({ layers: [{ x, y, blur, spread, color, a, inset }] }) as
// a CSS box-shadow value, for display and for drawing a preview.
export function shadowCss(shadow) {
  const hexA = (hex, a) => {
    if (a == null || a >= 1) return hex;
    const n = parseInt(String(hex).slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  };
  return (shadow?.layers || []).map((l) => [
    l.inset ? 'inset' : '', `${l.x || 0}px`, `${l.y || 0}px`, `${l.blur || 0}px`, `${l.spread || 0}px`, hexA(l.color || '#000000', l.a),
  ].filter(Boolean).join(' ')).join(', ') || 'none';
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
  if (diff.headline) return `${diff.headline}.`;
  const n = countBySeverity(diff.changes);
  const parts = [];
  if (n.major) parts.push(`${n.major} major`);
  if (n.minor) parts.push(`${n.minor} minor`);
  if (n.patch) parts.push(`${n.patch} patch`);
  return `${diff.changes.length} ${diff.changes.length === 1 ? 'change' : 'changes'}: ${parts.join(', ')}.`;
}
