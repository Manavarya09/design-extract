// The motions: the part of the library about how ordinary interface moves
// between states. Enter and exit, press and hover feedback, overlays, sheets
// and toasts, layout change, lists, tabs and form controls, numbers and
// loading, drag and scroll, and the curves and springs themselves. Each one
// is a file in registry/motion with a demo in registry/motion/demos and a
// description in registry/motion/meta. The meta file names the group, lists
// the feel (durations, curves, springs, with where each number comes from),
// the controls that change it live, and the code templates behind "Copy as".
//
// The files have the same shape as the effects', so the same preview host
// idea, controls panel and build path serve both. A motion imports only
// React, cn() and the kit in registry/motion/lib/motion.ts: no animation
// library, so slow motion and the curve graph work the same way for all.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { checkControls, COLOUR_CHOICES } from './effects.js';
import { checkTemplates, resolveFeel } from './motion-code.js';
import { isEasing, EASINGS } from './motion-math.js';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');
const DIR = join(WEB, 'registry/motion');

export const MOTION_KIT = 'registry/motion/lib/motion.ts';
export const MOTION_GROUP_NAMES = ['Reveals', 'Scroll scenes', 'Hover', 'Page transitions', 'Curves and springs', 'Enter and exit', 'Press, hover and focus', 'Overlays', 'Sheets and toasts', 'Layout and shared elements', 'Lists', 'Tabs and form controls', 'Numbers and loading', 'Drag, gesture and scroll'];

// How a motion is set off, which is also how the check script sets it off.
export const MOTION_TRIGGERS = ['click', 'hover', 'press', 'drag', 'scroll', 'key', 'auto', 'load'];
export const MOTION_FREQUENCY = ['every time', 'sometimes', 'rare'];

// Libraries a motion may be adapted from (MIT or Apache-2.0; licence files
// read on 6 December 2026). An adapted motion names its source in its meta
// file and keeps the notice in its header. Nothing is adapted yet.
export const MOTION_SOURCES = {};

const resolve = (v, defaults) => (typeof v === 'string' && v.startsWith('$') ? defaults[v.slice(1)] : v);
export { resolveFeel };

// A curve control may say "options": "EASINGS" and gets the standard list.
export const expandControls = (controls) => (controls || []).map((c) => (c.options === 'EASINGS' ? { ...c, options: EASINGS.map(({ value, label }) => ({ value, label })) } : c.type === 'colour' ? { ...c, options: c.options || COLOUR_CHOICES } : c));

// What is wrong with a motion's meta file, if anything. `src` is the component file.
export function checkMotionMeta(id, meta, src = '') {
  const problems = [];
  const at = (p) => problems.push(p);
  for (const key of ['name', 'component', 'group', 'summary', 'access', 'reduced', 'trigger', 'frequency']) if (!meta[key]) at(`needs ${key}`);
  if (meta.group && !MOTION_GROUP_NAMES.includes(meta.group)) at(`group must be one of: ${MOTION_GROUP_NAMES.join('; ')}`);
  if (meta.trigger && !MOTION_TRIGGERS.includes(meta.trigger)) at(`trigger must be one of ${MOTION_TRIGGERS.join(', ')}`);
  if (meta.frequency && !MOTION_FREQUENCY.includes(meta.frequency)) at(`frequency must be one of ${MOTION_FREQUENCY.join(', ')}`);
  if (typeof meta.no !== 'number') at('needs "no": its number in the catalogue, which sets its place in the group');
  if (meta.summary && meta.summary.length > 200) at('summary is over 200 characters');
  if (/[—\u{1F300}-\u{1FAFF}]/u.test(`${meta.name} ${meta.summary} ${meta.access} ${meta.reduced} ${JSON.stringify(meta.feel || [])}`)) at('copy has an em dash or an emoji');
  if (meta.source && !MOTION_SOURCES[meta.source.library]) at(`${meta.source.library} is not an allowed source`);
  const controls = expandControls(meta.controls);
  problems.push(...checkControls(id, controls).map((p) => p.replace(`${id}: `, '')));
  for (const c of controls) if (src && !new RegExp(`\\b${c.prop}\\b`).test(src)) at(`control ${c.prop} is not a prop of the component`);
  const defaults = Object.fromEntries(controls.map((c) => [c.prop, c.default]));
  if (!Array.isArray(meta.feel) || !meta.feel.length) at('needs "feel": at least one part with its numbers and the authority for them');
  const keys = new Set();
  let live = 0;
  for (const part of meta.feel || []) {
    const name = `feel ${part.key || '?'}`;
    if (!/^[a-z][a-zA-Z]*$/.test(part.key || '')) at(`${name}: key must be a short name`);
    if (keys.has(part.key)) at(`${name}: listed twice`);
    keys.add(part.key);
    if (!part.label) at(`${name}: needs a label`);
    if (!part.authority || part.authority.length < 8) at(`${name}: needs "authority", where its numbers come from`);
    for (const v of Object.values(part)) if (typeof v === 'string' && v.startsWith('$')) { if (!(v.slice(1) in defaults)) at(`${name}: ${v} is not a control`); else live += 1; }
    const p = Object.fromEntries(Object.entries(part).map(([k, v]) => [k, resolve(v, defaults)]));
    if (p.kind === 'curve') {
      if (typeof p.duration !== 'number' || p.duration <= 0) at(`${name}: a curve needs a duration in milliseconds`);
      if (!isEasing(p.easing)) at(`${name}: a curve needs an easing (cubic-bezier, linear() or a CSS keyword)`);
    } else if (p.kind === 'spring') {
      if (typeof p.stiffness !== 'number' || typeof p.damping !== 'number' || p.stiffness <= 0 || p.damping <= 0) at(`${name}: a spring needs stiffness and damping`);
    } else at(`${name}: kind must be curve or spring`);
  }
  if (meta.feel?.length && !live) at('no control changes the feel: at least one feel value must be "$<control>"');
  // Exit is not slower than enter.
  const feel = resolveFeel(meta.feel, defaults);
  const enter = feel.find((p) => p.key === 'enter');
  const exit = feel.find((p) => p.key === 'exit');
  if (enter && exit && enter.kind === 'curve' && exit.kind === 'curve' && exit.duration > enter.duration) at(`exit (${exit.duration}ms) is slower than enter (${enter.duration}ms)`);
  problems.push(...checkTemplates(id, meta.code, controls).map((p) => p.replace(`${id}: `, '')));
  return [...new Set(problems)].map((p) => `${id}: ${p}`);
}

const item = (id) => {
  const m = JSON.parse(readFileSync(join(DIR, 'meta', `${id}.json`), 'utf8'));
  const file = `registry/motion/${id}.tsx`;
  const src = readFileSync(join(WEB, file), 'utf8');
  const controls = expandControls(m.controls);
  // The address carries "motion-", so a motion can share a name with a component.
  return {
    slug: `motion-${id}`, id, name: m.name, component: m.component, client: true, summary: m.summary, access: m.access, group: m.group, kind: 'motion', file,
    demo: `registry/motion/demos/${id}.tsx`, no: m.no, kit: /from "\.\/lib\/motion"/.test(src), deps: [],
    source: m.source && MOTION_SOURCES[m.source.library] ? { ...MOTION_SOURCES[m.source.library], library: m.source.library, component: m.source.component } : null,
    controls, feel: m.feel || [], code: m.code || {}, reduced: m.reduced, trigger: m.trigger, frequency: m.frequency,
    key: m.key || null, overlay: m.overlay === true, reversible: m.reversible === true, layout: m.layout === true, keeps: m.keeps || [],
  };
};

// MOTION_ONLY=a,b limits the list while motions are being written (never set in a real build).
const only = process.env.MOTION_ONLY ? process.env.MOTION_ONLY.split(',') : null;
const ids = existsSync(join(DIR, 'meta')) ? readdirSync(join(DIR, 'meta')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).filter((id) => (!only || only.includes(id)) && existsSync(join(DIR, `${id}.tsx`)) && existsSync(join(DIR, 'demos', `${id}.tsx`))).sort() : [];
const all = ids.map(item).sort((a, b) => a.no - b.no || a.name.localeCompare(b.name));
export const MOTION_GROUPS = MOTION_GROUP_NAMES.map((group) => ({ group, items: all.filter((s) => s.group === group) }));
export const MOTION_ITEMS = MOTION_GROUPS.flatMap((g) => g.items);
export const MOTION_COUNT = MOTION_ITEMS.length;
