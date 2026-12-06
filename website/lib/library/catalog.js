// Everything the library shows: the Website pack's sections and the UI
// components, as one list. Pages, previews, the registry and the measuring
// all read this.

import { GROUPS, SECTIONS } from './sections.js';
import { UI_GROUPS, UI_ITEMS } from './ui.js';

export const KINDS = [
  { key: 'section', label: 'Website sections', lower: 'website sections', one: 'section' },
  { key: 'ui', label: 'UI components', lower: 'UI components', one: 'component' },
];

export const ALL_GROUPS = [
  ...GROUPS.map((g) => ({ kind: 'section', group: g.group, items: g.sections })),
  ...UI_GROUPS.map((g) => ({ kind: 'ui', group: g.group, items: g.items })),
];
export const ALL_ITEMS = [...SECTIONS.map((s) => ({ ...s, kind: 'section' })), ...UI_ITEMS];
export const getItem = (slug) => ALL_ITEMS.find((s) => s.slug === slug) || null;
