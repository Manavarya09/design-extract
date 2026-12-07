// The crafts and the method version: constants only, so the browser can
// import them without the scoring code.

// Changes to weights, formulas or refusals bump this. Scores made under
// different versions are never compared (see mostImproved in rank.js).
export const METHOD_VERSION = '1.0';

export const CRAFTS = [
  { id: 'type', label: 'Type', award: 'Best type', weight: 20 },
  { id: 'colour', label: 'Colour system', award: 'Best colour system', weight: 20 },
  { id: 'system', label: 'Spacing and consistency', award: 'Most consistent system', weight: 20 },
  { id: 'accessibility', label: 'Accessibility', award: 'Most accessible', weight: 20 },
  { id: 'motion', label: 'Motion', award: 'Best motion', weight: 10 },
  { id: 'originality', label: 'Least generic', award: 'Least generic', weight: 10 },
];
export const CRAFT_IDS = CRAFTS.map((c) => c.id);
export const craftById = (id) => CRAFTS.find((c) => c.id === id) || null;
