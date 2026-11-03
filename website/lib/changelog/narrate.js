// Turn a diff (Stream B's diffSnapshots output) into a public changelog entry.
//
// Pure and template-based: no LLM, no network, so it costs nothing and cannot
// invent a change. Input changes look like
//   { key, category, kind: 'added'|'removed'|'changed', severity, from, to, deltaE? }
// and the reader is tolerant about value shapes (hex string, { hex }, number,
// { family }, shadow layers, ...). Only confirmed changes should be passed in;
// suppressed or volatile ones never reach the page.

const SEV_RANK = { major: 3, minor: 2, patch: 1, none: 0 };
const GROUPS = ['color', 'type', 'spacing', 'shape', 'motion', 'components'];
const MAX_ROWS = 24;

const CATEGORY_GROUP = {
  color: 'color', colors: 'color', palette: 'color',
  type: 'type', font: 'type', fonts: 'type', typography: 'type',
  spacing: 'spacing', sizes: 'type',
  shape: 'shape', radii: 'shape', radius: 'shape', shadow: 'shape', shadows: 'shape',
  motion: 'motion',
  component: 'components', components: 'components',
};

export function groupOf(change) {
  const cat = String(change?.category || '').toLowerCase();
  if (CATEGORY_GROUP[cat]) return CATEGORY_GROUP[cat];
  const head = String(change?.key || '').split('.')[0].toLowerCase();
  return CATEGORY_GROUP[head] || 'components';
}

export function hexOf(v) {
  if (v && typeof v === 'object') v = v.hex ?? v.value;
  if (typeof v !== 'string') return null;
  const m = v.trim().match(/^#?([0-9a-f]{6})$/i);
  return m ? `#${m[1].toLowerCase()}` : null;
}

function px(n) {
  return Number.isInteger(n) ? `${n}px` : `${Math.round(n * 10) / 10}px`;
}

// A short human text for any value.
export function valueText(v) {
  if (v === null || v === undefined || v === '') return null;
  const hex = hexOf(v);
  if (hex) return hex;
  if (typeof v === 'number') return Number.isFinite(v) ? px(v) : null;
  if (typeof v === 'string') return v.length > 80 ? `${v.slice(0, 77)}...` : v;
  if (Array.isArray(v)) return v.map(valueText).filter(Boolean).join(', ') || null;
  if (typeof v === 'object') {
    if (v.family) return String(v.family);
    if (Array.isArray(v.layers)) {
      return v.layers
        .map((l) => [l.x, l.y, l.blur, l.spread].map((n) => (typeof n === 'number' ? px(n) : '0')).join(' '))
        .join(', ');
    }
    if (v.value !== undefined) return valueText(v.value);
  }
  return null;
}

const ROLE_NAMES = {
  primary: 'Primary', secondary: 'Secondary', accent: 'Accent', text: 'Text color',
  background: 'Background', surface: 'Surface',
};

function titleCase(s) {
  return s.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

// 'colors.role.primary' -> { label: 'Primary', role: true }
function labelFor(change, group) {
  const parts = String(change.key || '').split('.').filter(Boolean);
  const last = parts[parts.length - 1] || '';
  const isRole = parts.includes('role') || (group === 'color' && ROLE_NAMES[last] !== undefined);
  if (group === 'color') {
    if (isRole && ROLE_NAMES[last]) return { label: ROLE_NAMES[last], role: true };
    return { label: 'Palette color', role: false };
  }
  if (group === 'type') {
    if (/heading|display/.test(parts.join('.'))) return { label: 'Heading font', role: true };
    if (/body|text/.test(parts.join('.'))) return { label: 'Body font', role: true };
    if (parts[0] === 'sizes') return { label: 'Type size', role: false };
    return { label: titleCase(last || 'Type'), role: false };
  }
  if (group === 'spacing') {
    if (last === 'base') return { label: 'Base spacing unit', role: true };
    return { label: 'Spacing value', role: false };
  }
  if (group === 'shape') {
    if (/shadow/.test(parts[0])) return { label: 'Shadow', role: false };
    return { label: 'Corner radius', role: false };
  }
  if (group === 'motion') {
    return { label: /easing/.test(parts.join('.')) ? 'Easing' : 'Motion timing', role: false };
  }
  return { label: titleCase(last || 'Component'), role: false };
}

function sentence(row, group) {
  const { label, kind, from, to } = row;
  if (kind === 'added') {
    if (group === 'color') return row.role ? `${label} gained ${to}` : `Added color ${to}`;
    if (group === 'components') return `New component type: ${label.toLowerCase()}`;
    return `Added ${label.toLowerCase()}${to ? ` ${to}` : ''}`;
  }
  if (kind === 'removed') {
    if (group === 'color') return row.role ? `${label} was removed` : `Removed color ${from}`;
    if (group === 'components') return `Component type gone: ${label.toLowerCase()}`;
    return `Removed ${label.toLowerCase()}${from ? ` ${from}` : ''}`;
  }
  if (from && to) {
    if (group === 'color' && row.role) return `${label} moved from ${from} to ${to}`;
    if (group === 'color') return `A palette color moved from ${from} to ${to}`;
    if (group === 'components') return `${label} count went from ${from} to ${to}`;
    return `${label} changed from ${from} to ${to}`;
  }
  return `${label} changed`;
}

function rowFor(change) {
  const group = groupOf(change);
  const { label, role } = labelFor(change, group);
  const row = {
    label,
    kind: change.kind === 'added' || change.kind === 'removed' ? change.kind : 'changed',
    from: valueText(change.from),
    to: valueText(change.to),
    severity: SEV_RANK[change.severity] ? change.severity : 'patch',
    role,
  };
  if (group === 'color') {
    row.from = hexOf(change.from);
    row.to = hexOf(change.to);
    if (typeof change.deltaE === 'number' && Number.isFinite(change.deltaE)) {
      row.deltaE = Math.round(change.deltaE * 10) / 10;
    }
  }
  row.text = sentence(row, group);
  return { group, row };
}

const topSeverity = (changes) =>
  changes.reduce((m, c) => (SEV_RANK[c.severity] > SEV_RANK[m] ? c.severity : m), 'patch');

/**
 * narrateDiff(diff) -> entry payload, or null when nothing publishable.
 * diff: { score, severity, changes[] }.
 */
export function narrateDiff(diff) {
  const changes = (diff?.changes || []).filter((c) => c && c.key && c.severity !== 'none');
  if (!changes.length) return null;

  const rows = changes.map(rowFor);
  rows.sort((a, b) =>
    SEV_RANK[b.row.severity] - SEV_RANK[a.row.severity]
    || GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group)
    || (b.row.deltaE || 0) - (a.row.deltaE || 0));

  const groups = Object.fromEntries(GROUPS.map((g) => [g, []]));
  for (const { group, row } of rows) {
    if (groups[group].length < MAX_ROWS) groups[group].push(row);
  }

  const counts = { major: 0, minor: 0, patch: 0 };
  for (const c of changes) counts[SEV_RANK[c.severity] ? c.severity : 'patch'] += 1;

  const lead = rows[0].row.text;
  const more = rows.length - 1;
  const headline = more > 0 ? `${lead}, and ${more} more change${more === 1 ? '' : 's'}` : lead;

  const severity = SEV_RANK[diff.severity] > 0 ? diff.severity : topSeverity(changes);
  const score = typeof diff.score === 'number' && Number.isFinite(diff.score)
    ? Math.round(Math.min(100, Math.max(0, diff.score)) * 10) / 10
    : null;

  return {
    v: 1,
    headline,
    severity,
    score,
    counts,
    sentences: rows.slice(0, MAX_ROWS).map((r) => r.row.text),
    color: groups.color,
    type: groups.type,
    spacing: groups.spacing,
    shape: groups.shape,
    motion: groups.motion,
    components: groups.components,
  };
}
