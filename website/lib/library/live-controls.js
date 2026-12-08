// Controls for the sections, UI components and screens, read from their own
// types: a boolean prop is a switch, a union of literals a menu, a number a
// slider and a string with a default a text field. Props for content, icons,
// handlers, arrays and objects are left out: those stay as the demo sets them.
// Pure; the item page builds them on the server.

import { propsOf } from './prompt.js';

const SKIP = new Set(['className', 'children', 'style', 'id', 'asChild', 'ref', 'key', 'href', 'homeHref', 'src', 'alt', 'name', 'value', 'defaultValue', 'open', 'defaultOpen', 'loadingLabel']);

const words = (prop) => {
  const w = prop.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return w[0].toUpperCase() + w.slice(1);
};

const literal = (src) => {
  if (src == null) return undefined;
  const t = src.trim();
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  if (t === 'true' || t === 'false') return t === 'true';
  const q = /^"([^"]*)"$|^'([^']*)'$/.exec(t);
  return q ? (q[1] ?? q[2]) : undefined;
};

// "0 to 1", "from 0 to 1.5", "between 2 and 8"
const rangeIn = (doc) => {
  const m = /(?:from |between )?(-?\d+(?:\.\d+)?)\s*(?:to|and|-)\s*(-?\d+(?:\.\d+)?)/i.exec(doc || '');
  return m ? [Number(m[1]), Number(m[2])] : null;
};

/** The controls for an item's main component, at most `max` of them. */
export function liveControls(src, component, max = 10) {
  const api = propsOf(src);
  const group = api.find((g) => g.component === component) || api[0];
  if (!group) return [];
  const out = [];
  for (const r of group.rows) {
    if (out.length >= max) break;
    if (SKIP.has(r.prop) || /^on[A-Z]/.test(r.prop) || /^(initial|default)[A-Z]/.test(r.prop)) continue;
    const type = r.type.trim();
    const def = literal(r.def);
    const label = words(r.prop);
    if (type === 'boolean') {
      out.push({ prop: r.prop, label, type: 'toggle', default: def === true });
    } else if (/^(?:"[^"]*"\s*\|\s*)+"[^"]*"$/.test(type)) {
      const options = [...type.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
      out.push({ prop: r.prop, label, type: 'select', default: options.includes(def) ? def : options[0], options: options.map((o) => ({ value: o, label: o })) });
    } else if (/^(?:-?\d+\s*\|\s*)+-?\d+$/.test(type)) {
      const options = type.split('|').map((x) => Number(x.trim()));
      out.push({ prop: r.prop, label, type: 'select', default: options.includes(def) ? def : options[0], options: options.map((o) => ({ value: o, label: String(o) })) });
    } else if (type === 'number') {
      const range = rangeIn(r.doc);
      const d = typeof def === 'number' ? def : range ? range[0] : 0;
      const [min, maxV] = range || (d > 0 && d <= 1 ? [0, 1] : [0, Math.max(10, Math.ceil(d * 3))]);
      if (maxV <= min) continue;
      const step = maxV - min <= 2 ? 0.05 : maxV - min <= 20 ? 1 : Math.round((maxV - min) / 40);
      out.push({ prop: r.prop, label, type: 'range', default: Math.min(maxV, Math.max(min, d)), min, max: maxV, step });
    } else if (type === 'string' && typeof def === 'string' && def.length <= 120) {
      out.push({ prop: r.prop, label, type: 'text', default: def });
    }
  }
  return out;
}
