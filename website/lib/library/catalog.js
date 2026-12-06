// Everything the library shows: the Website pack's sections, the UI
// components and the effects, as one list. Pages, previews, the registry and the measuring
// all read this.

import { GROUPS, SECTIONS } from './sections.js';
import { UI_GROUPS, UI_ITEMS } from './ui.js';
import { FX_GROUPS, FX_ITEMS } from './effects.js';

export const KINDS = [
  { key: 'section', label: 'Website sections', lower: 'website sections', one: 'section' },
  { key: 'ui', label: 'UI components', lower: 'UI components', one: 'component' },
  { key: 'fx', label: 'Effects', lower: 'effects', one: 'effect' },
];

export const ALL_GROUPS = [
  ...GROUPS.map((g) => ({ kind: 'section', group: g.group, items: g.sections })),
  ...UI_GROUPS.map((g) => ({ kind: 'ui', group: g.group, items: g.items })),
  ...FX_GROUPS.map((g) => ({ kind: 'fx', group: g.group, items: g.items })),
];
export const ALL_ITEMS = [...SECTIONS.map((s) => ({ ...s, kind: 'section' })), ...UI_ITEMS, ...FX_ITEMS];
export const getItem = (slug) => ALL_ITEMS.find((s) => s.slug === slug) || null;
