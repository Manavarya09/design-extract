// Pure helpers for the deep-capture panels on the project page: no React, no
// network, so they can be tested on their own.

const RGB = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+%?))?\s*\)$/i;

/** "rgb(108, 71, 255)" -> "#6c47ff"; null for anything else or fully transparent. */
export function cssColorToHex(value) {
  const m = RGB.exec(String(value || '').trim());
  if (!m) return null;
  const alpha = m[4] === undefined ? 1 : (String(m[4]).endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
  if (alpha === 0) return null;
  return `#${[m[1], m[2], m[3]].map((n) => Math.min(255, Number(n)).toString(16).padStart(2, '0')).join('')}`;
}

const PROP_LABEL = {
  color: 'Text colour',
  backgroundColor: 'Background',
  borderColor: 'Border colour',
  borderRadius: 'Radius',
  boxShadow: 'Shadow',
  outlineStyle: 'Outline style',
  outlineWidth: 'Outline width',
  outlineColor: 'Outline colour',
  outlineOffset: 'Outline offset',
  textDecorationLine: 'Underline',
  transform: 'Transform',
  opacity: 'Opacity',
  cursor: 'Cursor',
  filter: 'Filter',
};

export const STATE_ORDER = ['hover', 'focus', 'active', 'disabled'];

/** Rows for a state's changed properties: [{ prop, label, from, to, fromHex, toHex }]. */
export function stateRows(state) {
  return Object.entries(state?.changes || {}).map(([prop, { from, to }]) => ({
    prop, label: PROP_LABEL[prop] || prop, from, to, fromHex: cssColorToHex(from), toHex: cssColorToHex(to),
  }));
}

/** The chips for a component type: every state, marked present or not. */
export function chipsFor(group) {
  const have = new Set(group?.chips || []);
  return STATE_ORDER.map((name) => ({ name, present: have.has(name) }));
}

/** One short line about an opened panel: "menu, 6 items, 14px radius". */
export function panelFacts(opened) {
  const p = opened?.panel;
  if (!p) return opened?.opened === false ? 'Nothing visible opened.' : '';
  const bits = [p.role];
  if (p.items) bits.push(`${p.items} ${p.items === 1 ? 'item' : 'items'}`);
  const r = p.styles?.borderRadius;
  if (r && r !== '0px') bits.push(`${r} radius`);
  if (p.styles?.boxShadow && p.styles.boxShadow !== 'none') bits.push('shadow');
  if (p.backdrop) bits.push('backdrop');
  return bits.join(', ');
}

/** Human size: "1.4 MB". */
export function formatBytes(n) {
  const v = Number(n) || 0;
  if (v >= 1024 * 1024) return `${(v / 1024 / 1024).toFixed(1)} MB`;
  if (v >= 1024) return `${Math.round(v / 1024)} KB`;
  return `${v} B`;
}

/** "Kept until 17 Nov" from an ISO string, or '' when unknown. */
export function keptUntil(iso, locale) {
  const t = Date.parse(iso || '');
  if (!Number.isFinite(t)) return '';
  return `Kept until ${new Date(t).toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })}`;
}

/** Deltas that apply when looking at one width: what changed on the way down to it. */
export function deltasFor(deltas = [], mode) {
  if (!mode || mode === 'all') return deltas;
  return deltas.filter((d) => d.mode === mode);
}

/** The headline numbers for one width. */
export function metricsFor(measure) {
  if (!measure) return [];
  const rows = [
    ['h1', measure.type?.h1?.px, 'px'],
    ['h2', measure.type?.h2?.px, 'px'],
    ['Body', measure.type?.body?.px, 'px'],
    ['Columns', measure.layout?.columns, ''],
    ['Container', measure.layout?.containerWidth, 'px'],
    ['Gutter', measure.layout?.gutter, 'px'],
    ['Section padding', measure.spacing?.sectionPaddingY, 'px'],
    ['Nav', measure.nav?.state, ''],
  ];
  return rows.filter(([, v]) => v !== null && v !== undefined).map(([label, v, unit]) => ({ label, value: `${v}${unit}` }));
}
