// Everything the library shows: the Website pack's sections, the UI
// components, the effects, the motions and the mobile app screens, as one list. Pages, previews, the registry and the measuring
// all read this.

import { GROUPS, SECTIONS } from './sections.js';
import { UI_GROUPS, UI_ITEMS } from './ui.js';
import { FX_GROUPS, FX_ITEMS } from './effects.js';
import { APP_GROUPS, APP_ITEMS } from './mobile.js';
import { MOTION_GROUPS, MOTION_ITEMS } from './motion.js';

export const KINDS = [
  { key: 'section', label: 'Website sections', lower: 'website sections', one: 'section' },
  { key: 'ui', label: 'UI components', lower: 'UI components', one: 'component' },
  { key: 'fx', label: 'Effects', lower: 'effects', one: 'effect' },
  { key: 'motion', label: 'Motion', lower: 'motions', one: 'motion' },
  { key: 'app', label: 'Mobile app screens', lower: 'mobile app screens', one: 'screen' },
];

export const ALL_GROUPS = [
  ...GROUPS.map((g) => ({ kind: 'section', group: g.group, items: g.sections })),
  ...UI_GROUPS.map((g) => ({ kind: 'ui', group: g.group, items: g.items })),
  ...FX_GROUPS.map((g) => ({ kind: 'fx', group: g.group, items: g.items })),
  ...MOTION_GROUPS.map((g) => ({ kind: 'motion', group: g.group, items: g.items })),
  ...APP_GROUPS.map((g) => ({ kind: 'app', group: g.group, items: g.items })),
];
export const ALL_ITEMS = [...SECTIONS.map((s) => ({ ...s, kind: 'section' })), ...UI_ITEMS, ...FX_ITEMS, ...MOTION_ITEMS, ...APP_ITEMS];
export const getItem = (slug) => ALL_ITEMS.find((s) => s.slug === slug) || null;
