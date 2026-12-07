// The sounds: the part of the library you hear. Taps and clicks, toggles and
// controls, feedback, notifications, transitions and the bigger moments. Each
// one is a recipe in registry/sounds (a few oscillators and some filtered
// noise, made live with the Web Audio API; no audio file) with a description
// in registry/sounds/meta. All of them share the kit in
// registry/sounds/lib/sound.ts, which holds the room, the ceiling and the
// person's on and off switch.
//
// The site cannot import the TypeScript recipes, so scripts/build-sounds.mjs
// bundles them, with the kit, into public/library-sound/sounds.js; the pages
// load that file when someone first goes to play a sound.
//
// Sounds are not in ALL_ITEMS: that list is for things you look at (each has
// a picture, a preview frame and measured contrast). They have their own tab,
// their own pages under /library/sounds/<id>, and their own registry items.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');
const DIR = join(WEB, 'registry/sounds');

export const SOUND_KIT = 'registry/sounds/lib/sound.ts';
export const SOUND_GROUP_NAMES = ['Taps and clicks', 'Toggles and controls', 'Feedback', 'Notifications', 'Transitions', 'Moments'];
export const SOUND_FREQUENCY = ['every time', 'sometimes', 'rare'];
export const SOUND_DEMOS = ['button', 'toggle', 'slider', 'keyboard', 'list', 'check', 'toast', 'sheet'];

// What each sound is made of, in a few words: the thing you would strike or
// move to make it. Shown on its card and its page.
export const SOUND_MADE = {
  tap: 'Wooden button', click: 'Ceramic', press: 'Felt on wood', key: 'Stone keycap', tick: 'Ceramic', select: 'Rosewood bar',
  'toggle-on': 'Switch and glass', 'toggle-off': 'Switch', clack: 'Switch in a hollow case', latch: 'Steel latch', slider: 'Steel detent', check: 'Wood and glass',
  success: 'Vibraphone', error: 'Wood block', warning: 'Marimba', complete: 'Singing bowl and tine', info: 'Marimba',
  notification: 'Kalimba', message: 'Two tones on felt', sent: 'Air and felt', mention: 'Glass and tine', reminder: 'Singing bowl',
  whoosh: 'Air', swipe: 'Air', open: 'Air and felt', close: 'Air and wood', pop: 'A tone on felt', drop: 'Felt',
  unlock: 'Steel and tines', coin: 'Two coins', celebrate: 'Kalimba and vibraphone', shutter: 'Camera steel', copy: 'Ceramic', trash: 'Paper and a steel bin',
};

// What every sound takes, whatever it is. The defaults here are the kit's;
// a sound may start some of them elsewhere (its meta "defaults").
export const BASE_CONTROLS = [
  { prop: 'volume', label: 'Volume', type: 'range', min: 0, max: 1, step: 0.01, default: 0.7, note: 'How loud, before the device’s own volume.' },
  { prop: 'pitch', label: 'Pitch, semitones', type: 'range', min: -12, max: 12, step: 1, default: 0, note: 'Up or down in semitones; 12 is an octave.' },
  { prop: 'depth', label: 'Depth', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5, note: '0 is thin, 0.5 as designed, 1 a deep, heavy body.' },
  { prop: 'tone', label: 'Tone', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5, note: '0 is dark and soft, 0.5 as designed, 1 bright.' },
  { prop: 'space', label: 'Room', type: 'range', min: 0, max: 1, step: 0.01, default: 0.15, note: 'How much of the small room you hear; 0 is dry.' },
];

/** Where the bundled sounds are served from, with a version made from their
 * contents. Read on each call, so a rebuilt bundle reaches the page at once. */
export function soundBundle() {
  try { return `/library-sound/sounds.js?v=${JSON.parse(readFileSync(join(WEB, 'lib/library/sounds-bundle.json'), 'utf8')).v}`; } catch { return '/library-sound/sounds.js'; }
}

// What is wrong with a sound's meta file, if anything. `src` is the recipe.
export function checkSoundMeta(id, meta, src = '') {
  const problems = [];
  const at = (p) => problems.push(`${id}: ${p}`);
  for (const key of ['name', 'sound', 'play', 'group', 'summary', 'use', 'avoid', 'frequency', 'demo']) if (!meta[key]) at(`needs ${key}`);
  if (typeof meta.no !== 'number') at('needs "no": its place in the catalogue');
  if (meta.group && !SOUND_GROUP_NAMES.includes(meta.group)) at(`group must be one of: ${SOUND_GROUP_NAMES.join('; ')}`);
  if (meta.frequency && !SOUND_FREQUENCY.includes(meta.frequency)) at(`frequency must be one of ${SOUND_FREQUENCY.join(', ')}`);
  if (meta.demo && !SOUND_DEMOS.includes(meta.demo)) at(`demo must be one of ${SOUND_DEMOS.join(', ')}`);
  if (meta.summary && meta.summary.length > 200) at('summary is over 200 characters');
  if (/[—\u{1F300}-\u{1FAFF}]/u.test(`${meta.name} ${meta.summary} ${meta.use} ${meta.avoid}`)) at('copy has an em dash or an emoji');
  if (src) {
    if (!new RegExp(`export const ${meta.sound}: Sound`).test(src)) at(`the recipe does not export ${meta.sound}`);
    if (!new RegExp(`export function ${meta.play}\\(`).test(src)) at(`the recipe does not export ${meta.play}()`);
    // The defaults the page shows are the defaults the recipe plays.
    const m = src.match(/defaults: \{([^}]*)\}/);
    const inSrc = m ? Object.fromEntries(m[1].split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const [k, v] = x.split(':').map((y) => y.trim()); return [k, Number(v)]; })) : {};
    if (JSON.stringify(inSrc) !== JSON.stringify(meta.defaults || {})) at(`defaults differ between the recipe ${JSON.stringify(inSrc)} and the meta file ${JSON.stringify(meta.defaults || {})}`);
    for (const c of meta.extra || []) if (!new RegExp(`v\\.p\\.${c.prop}\\b`).test(src)) at(`extra control ${c.prop} is not read by the recipe`);
  }
  return problems;
}

const item = (id) => {
  const m = JSON.parse(readFileSync(join(DIR, 'meta', `${id}.json`), 'utf8'));
  const file = `registry/sounds/${id}.ts`;
  const defaults = m.defaults || {};
  const controls = [...BASE_CONTROLS.map((c) => ({ ...c, default: defaults[c.prop] ?? c.default })), ...(m.extra || [])];
  const length = Number(readFileSync(join(WEB, file), 'utf8').match(/length: ([\d.]+)/)?.[1] || 0);
  return {
    slug: `sounds/${id}`, id, registryName: `sound-${id}`, kind: 'sound', client: true, file,
    name: m.name, component: m.play, sound: m.sound, play: m.play, group: m.group, no: m.no,
    summary: m.summary, use: m.use, avoid: m.avoid, frequency: m.frequency, demo: m.demo,
    made: SOUND_MADE[id] || '', defaults, controls, length,
  };
};

const ids = existsSync(join(DIR, 'meta')) ? readdirSync(join(DIR, 'meta')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).filter((id) => existsSync(join(DIR, `${id}.ts`))) : [];
const all = ids.map(item).sort((a, b) => a.no - b.no);
export const SOUND_GROUPS = SOUND_GROUP_NAMES.map((group) => ({ group, items: all.filter((s) => s.group === group) }));
export const SOUND_ITEMS = SOUND_GROUPS.flatMap((g) => g.items);

// The sound the gallery opens on: first in the Sound tab, whatever its group.
export const SOUND_FEATURED = 'clack';
export const SOUND_COUNT = SOUND_ITEMS.length;
export const getSound = (id) => SOUND_ITEMS.find((s) => s.id === id) || null;
